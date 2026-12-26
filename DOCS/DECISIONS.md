# Decisions

| Date | Decision | Reason |
|---|---|---|
| 26/12/2026 | One record per article, with `entries` for sub-parts (152 entries) | Each lettered or roman part has its own period or start |
| 26/12/2026 | Only spacing is repaired in the Act text (e.g. "oracquired"); source typos such as "residur" stay | Text must match the source |
| 26/12/2026 | Text is read from `pdftotext -raw`; every period checked on page renders | `-layout` can shuffle columns |
| 26/12/2026 | Deadline refuses start dates before 01/01/1964 | The Act was not in force; section 30 transitional cases need a lawyer |
| 26/12/2026 | 29 February + N years takes 28 February when there is no 29th | The earlier date is the safer estimate |
| 26/12/2026 | Court holidays are not checked; weekends get a section 4 warning | No official holiday data for every court |
| 26/12/2026 | Cache headers are set only in the app, not in vercel.json | A vercel.json rule would also cache errors |
| 26/12/2026 | Look: one flat main colour (#1d4f91, darker #163c6e on hover) for the header bar, active nav item, links, main button, table header text and rule, and focus ring. Text #1f2328, muted #57606a, lines #d8dce1, neutral fill #f4f5f7 behind code and results, white page, errors #b3261e. System sans everywhere, monospace only for code. One 64rem width and left edge. The layout is shared with the sister portals; only the main colour differs | The owner called the earlier paper theme AI slop: tinted page, serif and mono mix, eyebrow, big buttons, loose padding |
| 26/12/2026 | Guides: deadline calculation, money lent, civil appeal | Questions a developer would search |
| 26/12/2026 | Category "Government" for the catalogue row | Closest public-apis section |
