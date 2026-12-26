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
