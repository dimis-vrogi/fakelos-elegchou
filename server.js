import { begin } from './src/app.js';

const site = await begin();
console.log(`Listening on port ${site.port}`);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => site.end().then(() => process.exit(0)));
