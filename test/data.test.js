'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'data', name), 'utf8'));
const articles = read('articles.json');
const meta = read('meta.json');
const entry = (ref) => articles.flatMap((a) => a.entries).find((e) => e.ref === ref);
const period = (ref) => `${entry(ref).period.value} ${entry(ref).period.unit}`;

test('exactly 137 articles, numbered 1 to 137, no duplicate references', () => {
  assert.equal(articles.length, 137);
  assert.deepEqual(articles.map((a) => a.article), Array.from({ length: 137 }, (_, i) => i + 1));
  const refs = articles.flatMap((a) => a.entries.map((e) => e.ref));
  assert.equal(new Set(refs).size, refs.length);
  assert.equal(meta.counts.articles, 137);
  assert.equal(meta.counts.entries, refs.length);
});

test('known periods', () => {
  const known = {
    54: '3 years', 64: '12 years', 112: '30 years', 113: '3 years', '116(a)': '90 days',
    '116(b)': '30 days', 136: '12 years', 137: '3 years', '44(a)': '3 years', '60(b)(ii)': '3 years',
    '61(a)': '30 years', '61(b)': '12 years', '61(c)': '3 years', '115(b)(i)': '60 days', 118: '10 days',
    127: '60 days', '133(c)': '90 days', 134: '1 years', 82: '2 years',
  };
  for (const [ref, want] of Object.entries(known)) assert.equal(period(ref), want, ref);
});

test('no required field is empty and no footnote, page number or table header leaked into the text', () => {
  for (const a of articles) {
    assert.ok(a.description && a.division && a.source.page >= 12 && a.source.page <= 24, `article ${a.article}`);
    for (const e of a.entries) {
      for (const field of ['description', 'time_begins', 'plain_note']) assert.ok(e[field]?.length > 3, `${e.ref} ${field}`);
      for (const text of [e.description, e.time_begins, e.proviso ?? '', a.description]) {
        assert.doesNotMatch(text, /Subs\. by|Description of suit|Period of limitation Time|\d\[|\]|--| \d{2} Description/, e.ref);
      }
    }
  }
});

test('amendment footnotes are attached to articles 98, 127 and 136 only', () => {
  const amended = articles.filter((a) => a.amendments.length).map((a) => a.article);
  assert.deepEqual(amended, [98, 127, 136]);
});

test('parts, sub-parts and proviso', () => {
  assert.equal(articles[53].part, 'Suits relating to contracts');
  assert.equal(articles[113].division, 'appeals');
  assert.equal(articles[136].part, 'Other application');
  assert.match(entry('136').proviso, /perpetual injunction/);
  assert.match(articles[64].explanation, /remainderman/);
  assert.equal(articles[59].entries.length, 3);
});

test('meta records the source file and its hash', () => {
  const s = meta.sources[0];
  assert.match(s.url, /^https:\/\/www\.thc\.nic\.in\//);
  assert.match(s.sha256, /^[0-9a-f]{64}$/);
  // ingest/source/ is git-ignored, so the file is compared only where it has been downloaded.
  const file = path.join(root, 'ingest', 'source', s.file);
  if (fs.existsSync(file)) assert.equal(s.sha256, crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
});

test('article 98 warns that the cited Civil Procedure rules may have changed', () => {
  assert.match(articles.find((a) => a.article === 98).law_notes[0], /Code of Civil Procedure, 1908/);
});
