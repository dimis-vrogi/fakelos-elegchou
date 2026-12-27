// Two invented properties, so that people can look around before they start their own.
import { KIT, addDays, today } from './rules.js';
import { Device } from './store.js';
import { toJpeg } from './files.js';
import { TEXT } from './text.js';

async function sample(title, color) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 900; c.height = 1200;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 1200); x.fillStyle = color; x.fillRect(0, 0, 900, 210);
  x.fillStyle = '#fff'; x.font = '700 46px Commissioner, sans-serif'; x.fillText(title, 60, 125, 780);
  x.fillStyle = '#d5dbe8'; for (let i = 0; i < 13; i++) x.fillRect(60, 300 + i * 52, 780 - ((i * 137) % 260), 16);
  x.save(); x.translate(450, 1080); x.rotate(-0.12); x.strokeStyle = x.fillStyle = '#c3126b'; x.lineWidth = 6; x.font = '800 74px Commissioner, sans-serif'; x.textAlign = 'center'; x.strokeRect(-215, -72, 430, 100); x.fillText('ΔΕΙΓΜΑ', 0, 6); x.restore();
  return toJpeg(c, 0.8);
}

export async function example() {
  const d = new Device(null), now = today(), T = TEXT.el;
  await document.fonts?.ready;
  const file = async (p, item, name) => d.addFile(p.id, item, { name: name + '.jpg', mime: 'image/jpeg', bytes: await sample(T.items[item].t, item === 'ext' || item === 'smoke' ? '#8a1d1d' : '#1d4fa8'), pages: 1 });
  const a = await d.create({ name: 'Κουκάκι', ama: '00001234567', address: 'Οδός Παραδείγματος 12, Αθήνα', m2: 62, beds: 1, high: false, manager: 'Μαρία Παραδείγματος', phone: '', hospital: '', taxi: '', 'ins.until': addDays(now, 212), 'pest.until': addDays(now, 18), 'ext.have': 1, 'smoke.have': 1, 'exit.ok': true, kit: KIT, 'light.ok': true, 'height.ok': true, 'ac.ok': true, 'notice.on': addDays(now, -3), 'notice.ref': '1234/2026' });
  await file(a, 'ins', 'asfalistirio'); await file(a, 'pest', 'apentomosi'); await file(a, 'permit', 'oikodomiki-adeia'); await file(a, 'ext', 'pyrosvestiras');
  const b = await d.create({ name: 'Νάξος', ama: '00007654321', address: 'Χώρα Νάξου', m2: 140, beds: 3, high: false, manager: 'Μαρία Παραδείγματος', 'ins.until': addDays(now, -9), 'yde.until': addDays(now, 640), 'pest.until': addDays(now, 150), 'ext.have': 1, 'smoke.have': 4, 'exit.ok': true, kit: KIT.filter(k => k !== 'label'), 'light.ok': true, 'height.ok': true, 'ac.ok': true });
  await file(b, 'ins', 'asfalistirio-naxos'); await file(b, 'yde', 'yde'); await file(b, 'pest', 'apentomosi-naxos'); await file(b, 'permit', 'adeia-naxos');
  return d;
}
