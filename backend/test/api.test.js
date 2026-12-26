'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');

async function withServer(options, run) {
  const { app } = createApp({ quiet: true, rateLimit: false, ...options });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p) => {
    const res = await fetch(base + p, { headers: { Accept: 'application/json' } });
    return { status: res.status, headers: res.headers, body: await res.json() };
  };
  try {
    await run(get);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test('root and health answer 200, keyless, CORS open, never cached', () =>
  withServer({}, async (get) => {
    for (const p of ['/', '/health']) {
      const r = await get(p);
      assert.equal(r.status, 200);
      assert.equal(r.body.data.status, 'operational');
      assert.equal(r.headers.get('access-control-allow-origin'), '*');
      assert.equal(r.headers.get('cache-control'), 'no-store');
      assert.ok(r.body.meta.attribution && r.body.meta.license && r.body.meta.source_url);
    }
  }));

test('successful /v1 answers are cached for a day, errors are not', () =>
  withServer({}, async (get) => {
    assert.match((await get('/v1/articles/54')).headers.get('cache-control'), /s-maxage=86400/);
    for (const p of ['/v1/articles/999', '/v1/search', '/v1/nothing', '/nothing']) {
      assert.equal((await get(p)).headers.get('cache-control'), 'no-store', p);
    }
    const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'vercel.json'), 'utf8'));
    assert.ok(!vercel.headers.some((h) => h.source.startsWith('/v1')), 'vercel.json must not override the app cache headers');
  }));

test('articles list, filter and paging', () =>
  withServer({}, async (get) => {
    const all = await get('/v1/articles');
    assert.equal(all.body.meta.total, 137);
    assert.equal(all.body.data.length, 50);
    const appeals = await get('/v1/articles?division=%20APPEALS%20');
    assert.deepEqual(appeals.body.data.map((a) => a.article), [114, 115, 116, 117]);
    assert.equal((await get('/v1/articles?limit=200')).body.data.length, 137);
    assert.equal((await get('/v1/articles?offset=1000')).body.data.length, 0);
    for (const q of ['limit=201', 'limit=0', 'limit=-1', 'limit=abc', 'offset=-1', 'limit=1&limit=2']) {
      assert.equal((await get(`/v1/articles?${q}`)).status, 400, q);
    }
    const unknown = await get('/v1/articles?division=crimes');
    assert.equal(unknown.status, 404);
    assert.deepEqual(unknown.body.error.valid_values, ['suits', 'appeals', 'applications']);
  }));

test('one article, and bad article numbers', () =>
  withServer({}, async (get) => {
    const r = await get('/v1/articles/116');
    assert.equal(r.body.data.entries.length, 2);
    assert.equal(r.body.data.source.page, 22);
    assert.equal((await get('/v1/articles/%2054%20')).body.data.article, 54);
    for (const n of ['0', '-1', '138', '54.5', 'abc', '1'.repeat(300), '%E0%A4%85']) {
      const bad = await get(`/v1/articles/${n}`);
      assert.equal(bad.status, 404, n);
      assert.deepEqual(bad.body.error.valid_range, { from: 1, to: 137 });
    }
    assert.equal((await get('/v1/articles/%E0%A4')).status, 400);
  }));

test('search', () =>
  withServer({}, async (get) => {
    const r = await get('/v1/search?q=%20Specific%20PERFORMANCE%20');
    assert.deepEqual(r.body.data.map((e) => e.ref), ['54']);
    const none = await get(`/v1/search?q=${encodeURIComponent('किराया')}`);
    assert.equal(none.status, 200);
    assert.equal(none.body.data.length, 0);
    assert.match(none.body.meta.note, /does not mean that no limitation period applies/);
    assert.equal((await get('/v1/search?q=(.*')).status, 200);
    assert.equal((await get('/v1/search?q=the%20of')).body.data.length, 0);
    for (const q of ['', 'q=', 'q=a', `q=${'x'.repeat(101)}`, 'q=rent&q=wages', 'q=rent&limit=51', 'q=%20%20']) {
      assert.equal((await get(`/v1/search?${q}`)).status, 400, q);
    }
  }));

test('deadline excludes the start day and is labelled an estimate', () =>
  withServer({}, async (get) => {
    const end = async (q) => (await get(`/v1/deadline?${q}`)).body.data.last_day;
    assert.equal(await end('article=54&start=2025-03-10'), '2028-03-10');
    assert.equal(await end('article=116&sub=a&start=2025-01-01'), '2025-04-01');
    assert.equal(await end('article=116&sub=%20(B)%20&start=2025-01-01'), '2025-01-31');
    assert.equal(await end('article=115&sub=b(ii)&start=2025-01-01'), '2025-01-31');
    assert.equal(await end('article=137&start=2024-02-29'), '2027-02-28');
    const r = await get('/v1/deadline?article=54&start=2025-03-11');
    assert.equal(r.body.data.estimate, true);
    assert.match(r.body.data.warnings.join(' '), /not legal advice.*Sections 4 to 24.*special or local law/s);
    assert.match(r.body.data.warnings.join(' '), /is a Saturday/);
  }));

test('deadline refuses missing, unknown and impossible input', () =>
  withServer({}, async (get) => {
    const cases = {
      '': 400, 'article=54': 400, 'start=2025-01-01': 400, 'article=54&start=2025-02-30': 400,
      'article=54&start=10-03-2025': 400, 'article=54&start=1963-12-31': 400, 'article=54&start=3000-01-01': 400,
      'article=54&start=2025-01-01&start=2025-01-02': 400, 'article=999&start=2025-01-01': 404,
      'article=-1&start=2025-01-01': 404, 'article=116&start=2025-01-01': 400,
      'article=116&sub=z&start=2025-01-01': 404, 'article=54&sub=a&start=2025-01-01': 404,
    };
    for (const [q, status] of Object.entries(cases)) assert.equal((await get(`/v1/deadline?${q}`)).status, status, q);
    const needsSub = await get('/v1/deadline?article=116&start=2025-01-01');
    assert.deepEqual(needsSub.body.error.valid_values.map((v) => v.sub), ['a', 'b']);
  }));

test('the 101st request in 15 minutes is refused', () =>
  withServer({ rateLimit: true }, async (get) => {
    for (let i = 0; i < 100; i += 1) await get('/v1/meta');
    const r = await get('/v1/meta');
    assert.equal(r.status, 429);
    assert.equal(r.headers.get('cache-control'), 'no-store');
  }));
