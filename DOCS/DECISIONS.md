# Decisions

| Date | Decision | Reason |
|---|---|---|
| 26/12/2026 | One record per article, with `entries` for sub-parts (152 entries) | Each lettered or roman part has its own period or start |
| 26/12/2026 | Only spacing is repaired in the Act text (e.g. "oracquired"); source typos such as "residur" stay | Text must match the source |
| 26/12/2026 | Text is read from `pdftotext -raw`; every period checked on page renders | `-layout` can shuffle columns |
