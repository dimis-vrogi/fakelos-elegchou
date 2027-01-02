# HostFolder

Gets short-term rental hosts in Greece ready for an inspection: one folder per property with the 12 things the Ministry of Tourism asks for, and one PDF with everything in it. Live at https://fakelos-elegchou.onrender.com. The repository and the Render service keep the site's first name.

`README.md` explains the two editions and every part. The live one is the edition without accounts: plain files, no server, no database.

## Commands

- `npm ci --omit=optional`, once. Node 22 or newer.
- `npm run try`: the live edition at http://localhost:4000
- `npm run build`, then `npm test`: the rules, the file check, the backups and the plain-file edition. The 16 tests of the server edition are skipped unless `TEST_DATABASE_URL` is set. GitHub runs all of them on every push.

## Where things are

- `public/js/rules.js`: the 12 requirements and when each one counts as in place
- `public/js/text.js`: every word on the site, in Greek and English
- `public/js/check.js` and `ocr.js`: what an uploaded file proves, read on the visitor's own device
- `public/js/makepdf.js`: the PDF
- `scripts/static.js` writes the live edition to `dist/`. `src/` is only the server of the edition with accounts.

## Always

- Nothing gets a tick because somebody says so. Only what was read in a file counts, and a host's own word is shown as exactly that.
- Files and folders stay on the host's device. The live edition sends nothing anywhere.
- Keep apart what the law says (`law`), what the circular adds (`rule`, `more`) and our own advice (`tips`), each with its source.
- When a rule changes: edit `rules.js` and `text.js`, check the source itself, and set `RULES_CHECKED` to that day. If the way of checking files changes, raise `CHECK`.
- Folders live in the browser at this address. Don't change the address, and don't change how a folder is stored without reading the old form too.
- Every text in Greek and English. No Airbnb name or logo in ours.
- It shares no code, database or settings with any other project.

## Going live

A push to `main` goes live on Render by itself. Run the build and the tests first, then open the live site and make one PDF from the example.

For a change to documents only, put `[skip render]` in the commit message.
