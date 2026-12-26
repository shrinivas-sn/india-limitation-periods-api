# Progress

Newest at the bottom. One entry per finished step: what is done, the command and its real output, the exact next step.

## Step 1 — data (done)
`node ingest/build-data.mjs` -> `articles=137 entries=152`; `node --test test/data.test.js` -> 6 pass, 0 fail.
Next: step 2, `backend/src/service.js`, `backend/src/app.js`, `backend/test/api.test.js`.

## Step 2 — API (done)
Routes /v1/articles, /v1/articles/{n}, /v1/search, /v1/deadline, /v1/meta. `npm test` -> 14 pass, 0 fail.
Next: step 3, portal (frontend/src), guides, about.json, api.json, README.

## Step 3 — portal, guides, manifest (done)
`manifest.js validate` -> valid; `bash swarm/heavy.sh ... run verify` -> exit 0 (verify-seo 0 errors, 0 warnings).
Next: step 4 checks (ui-audit, pre-pr), step 5 proof.

## Step 4 — checks (done)
| Check | Result |
|---|---|
| real-data-gate | exit 0 |
| run verify | exit 0 |
| ui-audit | exit 0 |
| run-checks pre-pr | exit 3: row-urls-live, live-fields, routes-live FAIL only because the site is not deployed (404). Re-run after deploy |
| leftover-text grep | matches only the portfolio entry for the ports API in the generated `identity.json` |
| secrets grep | nothing |

## Step 5 — proof (done), server on port 4103
| Article | API answer (page) | Source `ingest/source/lim.txt` |
|---|---|---|
| 38 | p14, three years, "The date of the delivery to the payee." | line 639: "38. On a promissory note given by the maker to a third person to be delivered to the payee after a certain event should happen. Three years. The date of the delivery to the payee." |
| 77 | p18, one year, "When the loss occurs." | line 913: "77. For compensation for loss of service occasioned by the seduction of the plaintiff's servant or daughter. One year. When the loss occurs." |
| 119(a) | p22, thirty days, "The date of service of the notice of the making of the award;" | line 1211: "119. Under the Arbitration Act, 1940 (10 of 1940),-- (a) for the filing in court of an award; Thirty days. The date of service of the notice of the making of the award;" |

All three match. Next: lead publishes, then re-run pre-pr checks against the live URL.

- 26/12 21:46, lead: checker compared 232 values with page images, all matched. Fixed three small faults (article link in the deadline warning, Civil Procedure note on article 98, "How made" wording). `npm run verify` exit 0, real-data gate PASS. Next: publish.
