// Writes preview/: the same pages without a server. Everything stays in the browser, and there are no accounts.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url), out = new URL('preview/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const d of ['js', 'css', 'fonts', 'vendor']) await cp(new URL(`public/${d}/`, root), new URL(`${d}/`, out), { recursive: true, filter: f => !/pdf-(wasm|fonts)|OFL/.test(f) });
const boot = { mode: 'preview', lang: 'el', me: null, config: { accounts: false, mail: false, contact: '', operator: '' } };
await writeFile(new URL('index.html', out), `<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Φάκελος Ελέγχου</title>
<meta name="claude:search" content="Private preview of a website for short-term rental hosts in Greece, in Greek and English. A host makes a folder for each property, adds documents, photos and expiry dates, sees which of 12 inspection requirements are missing, counts down after an inspection email, and saves one PDF with every document inside plus a ready reply. It also prints a blank checklist, adds many properties from a list copied from Excel, keeps a history of notices and fines, and saves a backup file that opens on another device. Blue page with a yellow paper folder and tabs. Also called an Airbnb inspection file or compliance checklist.">
<link rel="stylesheet" href="css/site.css">
</head>
<body>
<div id="app"><p class="wait" style="color:inherit;padding:40px 20px">Φόρτωση…</p></div>
<script type="application/json" id="boot">${JSON.stringify(boot)}</script>
<script type="module" src="js/main.js"></script>
</body>
</html>
`);
console.log('Preview written to preview/');
