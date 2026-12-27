# Φάκελος Ελέγχου (Inspection File)

A website that gets short-term rental hosts in Greece ready for an inspection. Each property has a folder with the 12 things the Ministry of Tourism asks for. The host adds documents, photos and expiry dates, sees what is missing, and saves one PDF with everything inside plus a ready reply to the inspection email. In Greek and English.

It works without an account: everything then stays in the visitor's browser. With an account, the folder is saved and opens on any device.

## Run it on your computer

You need Node 22 or newer and PostgreSQL.

```
npm ci --omit=optional
npm run build
cp .env.example .env      # fill in DATABASE_URL, FILE_KEY and JOB_KEY
npm run dev               # http://localhost:3000
```

The tables are created on the first start, in a schema of their own.

`npm test` checks the rules. Set `TEST_DATABASE_URL` as well to test the whole server against a database; it only touches the schema `fakelos_test`.

`npm run preview` writes `preview/`, the same pages without a server, for showing around.

## Where things are

| | |
|---|---|
| `public/js/rules.js` | The 12 requirements and when each one counts as in place |
| `public/js/text.js` | Every word, in both languages, and the sources of the rules |
| `public/js/makepdf.js` | The single PDF, the phone sheet and the first-aid label |
| `public/js/dates.js` | Finds the expiry date in an uploaded PDF |
| `public/js/store.js` | Keeps the folder on the device or in the account |
| `src/api.js` | Accounts, properties, files, the admin numbers |
| `src/jobs.js` | Email reminders, and erasing what was deleted a week ago |

**When a rule changes:** edit `rules.js` and `text.js`, and move `RULES_CHECKED` in `rules.js` to the day you checked. The site shows that date.

## Put it online

`render.yaml` describes the site for Render. The settings are explained in `.env.example`.

**Database.** Any PostgreSQL works. To share a Supabase project with another site, give this one its own user and schema, so that neither can read the other's tables:

```sql
create role fakelos_app login password '<a long password>';
create schema fakelos authorization fakelos_app;
```

Use the session pooler's address in `DATABASE_URL`, with the user `fakelos_app.<project ref>`.

**Reminders.** The site looks for due reminders every hour while it is awake. On a plan that sleeps, something has to wake it once a day. In Supabase, turn on `pg_cron` and `pg_net` and run:

```sql
select cron.schedule('fakelos-daily', '7 7 * * *', $$
  select net.http_post(
    url := 'https://<site>/jobs/daily',
    headers := jsonb_build_object('x-job-key', '<JOB_KEY>', 'content-type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 90000)
$$);
```

Emails need a domain of your own and a key from Resend or Brevo. Until then the site says that emails are off, and hosts add the expiry dates to their calendar instead.

## Before real hosts use it

- Set `OPERATOR_NAME` and `CONTACT_EMAIL`. The privacy page and the terms need them.
- Have a lawyer read the privacy page, the terms and the list of requirements.
- Keep a copy of `FILE_KEY` outside Render.
- Use a database plan with backups.

The site is not connected to the Ministry of Tourism, AADE or Airbnb, and its information is not legal advice.
