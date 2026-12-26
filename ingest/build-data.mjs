// Parses the Schedule of the Limitation Act, 1963 from the `pdftotext -raw` text of the
// Tripura High Court copy. Run: npm run ingest
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PDF = 'limitation-act-1963-tripura-high-court-copy.pdf';
const SOURCE_URL = 'https://www.thc.nic.in/Central%20Governmental%20Acts/Limitation%20Act,%202019.pdf';
const RETRIEVED = '2026-12-26';
const WORDS = { One: 1, Two: 2, Three: 3, Ten: 10, Twelve: 12, Thirty: 30, Sixty: 60, Ninety: 90 };
const PERIOD = /\b(One|Two|Three|Ten|Twelve|Thirty|Sixty|Ninety) (years?|days)\./g;
// Words the PDF itself runs together. Spacing only, no wording changes.
const SPACING = [['bynon-acceptance', 'by non-acceptance'], ['oracquired', 'or acquired'], ['legalrepresentative', 'legal representative'], ['thePresidency', 'the Presidency']];
const SPLIT = new Set([44, 60, 61, 63, 91, 114, 115, 116, 119, 130, 133]);
const notes = JSON.parse(readFileSync(path.join(root, 'ingest', 'notes.json'), 'utf8'));

const pages = readFileSync(path.join(root, 'ingest', 'source', 'lim.txt'), 'utf8').replaceAll('\r', '').split('\f');
const sentence = (s) => s.charAt(0) + s.slice(1).toLowerCase();
const join = (lines) => {
  let text = lines.reduce((acc, l) => (acc.endsWith('-') && !acc.endsWith('--') ? acc + l : `${acc} ${l}`), '').trim();
  for (const [bad, good] of SPACING) text = text.replaceAll(bad, good);
  return text.replaceAll('--', '—').replace(/(\((?:a|b|c)\))(?=[a-z])/g, '$1 ').replace(/\s+/g, ' ');
};

const blocks = [];
let started = false, division, part = null, current = null;
pages.forEach((pageText, index) => {
  const page = index + 1;
  const footnotes = [];
  for (const raw of pageText.split('\n')) {
    const line = raw.trim();
    if (line === '(PERIODS OF LIMITATION)') { started = true; continue; }
    if (!started || !line) continue;
    if (/^\d+\. (Subs|Ins)\. by /.test(line)) { footnotes.push(line.replace(/^\d+\. /, '')); continue; }
    if (/^\d+$/.test(line) || /^\[See sections/.test(line)) continue;
    if (/^Description of suit|^Time from which period begins to run$/.test(line) || (line === 'limitation')) continue;
    const div = line.match(/^(?:FIRST|SECOND|THIRD) DIVISION--(SUITS|APPEALS|APPLICATIONS)$/);
    if (div) { division = div[1].toLowerCase(); part = null; current = null; continue; }
    const head = line.match(/^PART [IVX]+\.?--(.+)$/);
    if (head) { part = sentence(head[1]); current = null; continue; }
    const start = line.match(/^(\d+)\.\s*(.*)$/);
    if (start && Number(start[1]) === blocks.length + 1) {
      current = { article: blocks.length + 1, division, part, page, lines: [start[2]], footnotes: [] };
      blocks.push(current);
      continue;
    }
    if (current) current.lines.push(line);
  }
  // A footnote belongs to the article on the same page that carries its marker, e.g. "1[".
  for (const note of footnotes) {
    const owner = blocks.find((b) => b.page === page && b.lines.some((l) => /\d\[/.test(l)));
    if (!owner) throw new Error(`Footnote without an article on page ${page}: ${note}`);
    owner.footnotes.push(note);
  }
});

function parseLeaf(lines, ref) {
  const text = join(lines).replace(/\d\[([^\]]*)\]/g, '$1');
  const found = [...text.matchAll(PERIOD)];
  if (found.length !== 1) throw new Error(`${ref}: expected one period, found ${found.length}: ${text}`);
  const [whole, word, unit] = found[0];
  let description = text.slice(0, found[0].index).trim();
  let time = text.slice(found[0].index + whole.length).trim();
  let explanation = null, proviso = null;
  const e = description.indexOf('Explanation.');
  if (e > 0) { explanation = description.slice(e).replace(/^Explanation\.—/, ''); description = description.slice(0, e).trim(); }
  const p = time.indexOf('Provided that');
  if (p > 0) { proviso = time.slice(p); time = time.slice(0, p).trim().replace(/:$/, '.'); }
  return { description, explanation, proviso, period: { value: WORDS[word], unit: unit === 'days' ? 'days' : 'years', text: `${word} ${unit}` }, time_begins: time };
}

function lawNotes(text) {
  const out = [];
  if (/Criminal Procedure, 1898|that Code/.test(text)) out.push('This article names the Code of Criminal Procedure, 1898. That Code was replaced by the Code of 1973 and then by the Bharatiya Nagarik Suraksha Sanhita, 2023. Check how the reference applies before relying on it.');
  if (/Arbitration Act, 1940/.test(text)) out.push('The Arbitration Act, 1940 was repealed by the Arbitration and Conciliation Act, 1996. This article concerns the 1940 Act only.');
  if (/rule \d+ .*Code of Civil Procedure, 1908/.test(text)) out.push('This article cites rules of the Code of Civil Procedure, 1908 as the Act prints them. That Code has been amended since 1963. Check what the cited rules say now.');
  return out;
}

const articles = blocks.map((block) => {
  const groups = [{ label: null, lines: [] }];
  for (const line of block.lines) {
    const m = SPLIT.has(block.article) && line.match(/^\((a|b|c|i|ii)\)/);
    if (m) groups.push({ label: m[1], lines: [line.slice(m[0].length).trim()] });
    else groups.at(-1).lines.push(line);
  }
  const entries = [];
  let lead = '', explanation = null, parent = '';
  if (groups.length === 1) {
    const leaf = parseLeaf(groups[0].lines, `${block.article}`);
    ({ explanation } = leaf);
    lead = leaf.description;
    entries.push({ ref: `${block.article}`, sub: null, ...leaf });
  } else {
    lead = join(groups[0].lines);
    let letter = '', parentText = '';
    for (const g of groups.slice(1)) {
      const roman = g.label === 'i' || g.label === 'ii';
      if (!roman) letter = g.label;
      const sub = roman ? `${letter})(${g.label}` : g.label;
      const ref = `${block.article}(${sub})`;
      // A lettered part with no period of its own is the stem of the roman parts below it.
      if (!join(g.lines).replace(/\d\[([^\]]*)\]/g, '$1').match(PERIOD)) { parentText = join(g.lines); continue; }
      parent = roman ? parentText : '';
      const leaf = parseLeaf(g.lines, ref);
      entries.push({ ref, sub: sub.replace(')(', '.'), ...leaf, description: parent ? `${parent} ${leaf.description}` : leaf.description });
    }
  }
  return {
    article: block.article,
    division: block.division,
    part: block.part,
    // Article 44 has no stem of its own: its text is the two lettered parts.
    description: lead || entries.map((e) => `(${e.sub}) ${e.description}`).join(' '),
    explanation,
    entries: entries.map(({ explanation: _e, ...e }) => {
      if (!notes[e.ref]) throw new Error(`No plain note for ${e.ref}`);
      return { ...e, plain_note: notes[e.ref] };
    }),
    amendments: block.footnotes,
    law_notes: lawNotes(`${lead} ${entries.map((e) => e.description).join(' ')}`),
    source: { document: 'The Limitation Act, 1963 (Act 36 of 1963), Schedule; Tripura High Court copy', page: block.page },
  };
});

const unused = Object.keys(notes).filter((ref) => !articles.some((a) => a.entries.some((e) => e.ref === ref)));
if (unused.length) throw new Error(`Notes without an entry: ${unused}`);

const sha = (file) => createHash('sha256').update(readFileSync(path.join(root, 'ingest', 'source', file))).digest('hex');
const meta = {
  attribution: 'The Limitation Act, 1963 (Act 36 of 1963), from the copy published by the High Court of Tripura. Plain-language notes are original to this project.',
  source_name: 'The Limitation Act, 1963, Schedule (High Court of Tripura copy)',
  source_url: SOURCE_URL,
  license: 'Act of Parliament, reproduced with original commentary under section 52(1)(q)(ii) of the Copyright Act, 1957.',
  latest_fetched_at: RETRIEVED,
  caveats: [
    'Only the Schedule is served, not the sections of the Act.',
    'State amendments are not included.',
    'Special and local laws often set their own periods (section 29(2)).',
    'No central amendment to the Schedule after 2019 was found in web searches; this was not checked against an official consolidated text.',
    'Deadlines are estimates and are not legal advice.',
  ],
  counts: { articles: articles.length, entries: articles.reduce((n, a) => n + a.entries.length, 0) },
  sources: [
    { file: PDF, url: SOURCE_URL, date: RETRIEVED, sha256: sha(PDF) },
    { file: 'lim.txt', url: SOURCE_URL, date: RETRIEVED, sha256: sha('lim.txt'), note: 'pdftotext -raw of the PDF above' },
  ],
};
mkdirSync(path.join(root, 'data'), { recursive: true });
writeFileSync(path.join(root, 'data', 'articles.json'), `${JSON.stringify(articles, null, 1)}\n`);
writeFileSync(path.join(root, 'data', 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
console.log(`articles=${meta.counts.articles} entries=${meta.counts.entries}`);
