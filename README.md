# Ντοσιέ (Dosie)

A website that gets short-term rental hosts in Greece ready for an inspection. Each property has a folder with the 12 things the Ministry of Tourism asks for. The host adds documents, photos and expiry dates, sees what is missing, and saves one PDF with everything inside plus a ready reply to the notice. In Greek and English.

It is a project of its own. It shares no code, database or settings with any other site.

## Two editions from the same code

| | Without accounts | With accounts |
|---|---|---|
| What it is | Plain files on any web host | A Node server with PostgreSQL |
| Where a folder lives | Only in the host's own browser | Encrypted in the database |
| On another device | The host saves a backup file and opens it there | The host logs in |
| Reminders | In the host's calendar | Calendar and email |
| Cost on Render | Free | A paid database; the server can stay on the free plan |
| Settings | `render.yaml` | `render-accounts.yaml` |

Start with the first one. You can move to the second later at the same address: the folders on people's devices stay, and each host can carry theirs into an account.

## Try it on your computer

You need Node 22 or newer.

```
npm ci --omit=optional
npm run try               # the edition without accounts, at http://localhost:4000
```

With accounts you also need PostgreSQL:

```
npm run build
cp .env.example .env      # fill in DATABASE_URL, FILE_KEY and JOB_KEY
npm run dev               # http://localhost:3000
```

The tables are created on the first start, in a schema of their own.

`npm run build` and then `npm test` check the rules, the backups and the plain-file edition. Set `TEST_DATABASE_URL` as well to test the whole server against a database; it only touches the schema `fakelos_test`.

`npm run preview` writes `preview/`, one page for showing around on claude.ai.

## Where things are

| | |
|---|---|
| `public/js/rules.js` | The 12 requirements and when each one counts as in place |
| `public/js/check.js` | What the words of a file prove, and what the paper contradicts |
| `public/js/ocr.js` | Reads photos and scans on the visitor's device, in Greek and English |
| `public/js/text.js` | Every word, in both languages, and the sources of the rules |
| `public/js/pages/` | The pages |
| `public/js/makepdf.js` | The single PDF, the phone sheet, the first-aid label and the blank checklist |
| `public/js/dates.js` | Finds the expiry date in an uploaded PDF |
| `public/js/store.js` | Keeps the folder on the device or in the account |
| `public/js/backup.js` | The backup file |
| `scripts/static.js`, `scripts/sw.js` | The edition without accounts, and its use without a connection |
| `src/` | The server of the edition with accounts |

**To change the name:** edit `NAME` in `text.js` and `public/site.webmanifest`, then make `public/share-el.png` and `share-en.png` again. The name of the service in `render.yaml` stays as it is, because a new name there makes a second site.

**Who says what:** each requirement in `text.js` keeps apart what the law says (`law`), what the circular adds (`rule`, `more`) and our own advice (`tips`). `SOURCE` in `rules.js` names the paragraph of the law.

**When a rule changes:** edit `rules.js` and `text.js`, and move `RULES_CHECKED` in `rules.js` to the day you checked. The site shows that date.

## How a file is checked

Nothing gets a tick because someone says so. The words of each file are read on the visitor's device: from the PDF itself, or letter by letter from a photo or a scan (about 7 MB, fetched the first time one needs it). `check.js` looks for what the requirement asks for, `MUST` in `rules.js` lists it, and `test/check.test.js` shows what passes and what does not. If something cannot be read, the host can look and vouch for the file; that shows as the host's own statement and never as a tick. What the paper itself contradicts, such as a 2 kg extinguisher, cannot be vouched for.

The check cannot tell whether a document is genuine, and it recognises things in photos only by the words on them. When the way of checking changes, raise `CHECK` in `rules.js` so that every file is checked again.

## Put it online

**Without accounts.** In Render, create a Blueprint from this repository; it reads `render.yaml`. Any other host works too: run `npm run static` and upload `dist/`. Set `SITE_URL` to the address; it may include a folder, such as `https://example.gr/fakelos`.

**Choose the final address before hosts use it.** Browsers tie what a page has kept to its address, so a folder made at one address does not appear at another. Hosts can only carry it over with a backup.

**With accounts.** Create the Blueprint and choose `render-accounts.yaml`. The settings are explained in `.env.example`. If the address used to be the edition without accounts, nothing else is needed.

The server looks for due reminders every hour while it is awake. On a plan that sleeps, something has to call it once a day: `POST /jobs/daily` with the header `x-job-key: <JOB_KEY>`. A Render cron job can do it:

```
curl -fsS -X POST -H "x-job-key: $JOB_KEY" https://<site>/jobs/daily
```

Emails need a domain of your own and a key from Resend or Brevo. Until then the site says that emails are off, and hosts add the expiry dates to their calendar instead.

## Before real hosts use it

- Set `OPERATOR_NAME` and `CONTACT_EMAIL`. The privacy page and the terms need them.
- Have a lawyer read the privacy page, the terms and the list of requirements.
- With accounts: keep a copy of `FILE_KEY` outside Render, and use a database plan with backups.

The site is not connected to the Ministry of Tourism, AADE or Airbnb, and its information is not legal advice.
