import { execFileSync } from 'node:child_process';
import { existsSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(FRONTEND, 'public', 'og-image.png');
const TMP_HTML = join(FRONTEND, '.og-image-render.html');

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body {
        margin: 0;
        width: 1200px;
        height: 630px;
        background: #eef3ea;
        color: #17241b;
        font-family: Georgia, system-ui, -apple-system, sans-serif;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 58px 66px;
        box-sizing: border-box;
        border-top: 10px solid #8c1f28;
      }
      .tag {
        display: inline-block;
        padding: 8px 16px;
        border-radius: 4px;
        background: #8c1f28;
        color: #f2f5f7;
        font-family: ui-monospace, monospace;
        font-size: 21px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      h1 {
        font-size: 62px;
        line-height: 1.08;
        margin: 26px 0 18px;
      }
      p {
        font-size: 28px;
        color: #2c3d31;
        margin: 0;
        max-width: 960px;
        line-height: 1.35;
      }
      .stats {
        display: flex;
        gap: 44px;
        margin-top: 28px;
        font-family: ui-monospace, monospace;
      }
      .stat strong { display: block; font-size: 36px; color: #8c1f28; }
      .stat span { font-size: 18px; color: #4c5b50; }
      .footer {
        display: flex;
        justify-content: space-between;
        font-family: ui-monospace, monospace;
        font-size: 21px;
        color: #4c5b50;
        border-top: 1px solid #bccab4;
        padding-top: 22px;
      }
    </style>
  </head>
  <body>
    <div>
      <span class="tag">FREE · NO KEY</span>
      <h1>India Limitation Periods API</h1>
      <p>The Schedule to the Limitation Act, 1963 as JSON: what each article covers, the period, and when time starts.</p>
      <div class="stats">
        <div class="stat"><strong>137</strong><span>Articles</span></div>
        <div class="stat"><strong>Search</strong><span>by plain words</span></div>
        <div class="stat"><strong>Deadline</strong><span>estimate, not advice</span></div>
      </div>
    </div>
    <div class="footer">
      <span>GET /v1/articles · /v1/search · /v1/deadline</span>
      <span>india-limitation-periods-api.vercel.app</span>
    </div>
  </body>
</html>`;

const browser = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browser) throw new Error('No headless browser found. Set CHROME_PATH.');

writeFileSync(TMP_HTML, html, 'utf8');
try {
  execFileSync(
    browser,
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1200,630', `--screenshot=${OUT}`, `file://${TMP_HTML.replace(/\\/g, '/')}`],
    { stdio: 'pipe' },
  );
  console.log(`Saved ${OUT} (${statSync(OUT).size} bytes)`);
} finally {
  if (existsSync(TMP_HTML)) unlinkSync(TMP_HTML);
}
