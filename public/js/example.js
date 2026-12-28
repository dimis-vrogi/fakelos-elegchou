// Two invented properties, so that people can look around before they start their own.
// The sample papers go through the same check as real ones.
import { examine } from './check.js';
import { addDays, today } from './rules.js';
import { Device } from './store.js';
import { toJpeg } from './files.js';
import { TEXT, showDate } from './text.js';

async function sample(title, lines, color) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 900; c.height = 1200;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 1200); x.fillStyle = color; x.fillRect(0, 0, 900, 210);
  x.fillStyle = '#fff'; x.font = '700 46px Commissioner, sans-serif'; x.fillText(title, 60, 125, 780);
  x.fillStyle = '#14203a'; x.font = '400 32px Commissioner, sans-serif'; lines.forEach((l, i) => x.fillText(l, 60, 290 + i * 58, 780));
  x.save(); x.translate(450, 1120); x.rotate(-0.06); x.strokeStyle = x.fillStyle = '#c3126b'; x.lineWidth = 6; x.font = '800 64px Commissioner, sans-serif'; x.textAlign = 'center'; x.strokeRect(-190, -62, 380, 86); x.fillText('ΔΕΙΓΜΑ', 0, 6); x.restore();
  return toJpeg(c, 0.8);
}

export async function example() {
  const d = new Device(null), now = today(), T = TEXT.el, day = n => showDate(addDays(now, n), 'el', 'long');
  await document.fonts?.ready;
  const file = async (p, item, name, lines, mine = false) => {
    const gear = !['ins', 'yde', 'pest', 'permit', 'light', 'height'].includes(item), check = examine([T.items[item].t, ...lines].join('\n'), { item, p: p.data, photo: true, read: 'photo', id: [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16) });
    return d.addFile(p.id, item, { name: name + '.jpg', mime: 'image/jpeg', bytes: await sample(T.items[item].t, lines, gear ? '#8a1d1d' : '#1d4fa8'), pages: 1, check: { ...check, mine } });
  };
  const kit = ['ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ / FIRST AID KIT', 'Οξυζενέ 50 cc, ποβιδόνη 10% 30 ml', '5 αποστειρωμένες γάζες', 'Λευκοπλάστ 3 εκ.', 'Ελαστικός επίδεσμος', 'Αυτοκόλλητη ταινία στερέωσης', '2 αιμοστατικοί επίδεσμοι', '2 υδρογέλες για εγκαύματα', 'Στικ αμμωνίας', '4 γάντια latex'];
  const ins = (at, until) => ['Ασφαλιστήριο συμβόλαιο', 'Κάλυψη: αστική ευθύνη', 'Χρήση: βραχυχρόνια μίσθωση', `Κίνδυνος: ${at}`, `Ισχύει έως ${day(until)}`], pest = (at, until) => ['Μυοκτονία και απεντόμωση', 'Αρ. αδείας 0000 (δείγμα)', at, `Ισχύει έως ${day(until)}`], ext = ['ΠΥΡΟΣΒΕΣΤΗΡΑΣ', '6 kg, ξηράς σκόνης ABC', '21A 113B C'], ac = ['Κλιματιστικό', 'Ψύξη 9000 BTU, θέρμανση 9500 BTU'], room = at => ['Βεβαίωση μηχανικού', at, 'Φυσικός φωτισμός 14%, αερισμός 7%'], high = at => ['Βεβαίωση μηχανικού', at, 'Ύψος υπνοδωματίου 2,85 μ.', 'Ύψος κουζίνας 2,70 μ.'];

  const here = 'Οδός Παραδείγματος 12, Αθήνα', a = await d.create({ name: 'Κουκάκι', ama: '00001234567', address: here, m2: 62, beds: 1, high: false, manager: 'Μαρία Παραδείγματος', phone: '', hospital: '', taxi: '', 'ins.until': addDays(now, 212), 'pest.until': addDays(now, 18), 'notice.on': addDays(now, -3), 'notice.ref': '1234/2026' });
  await file(a, 'ins', 'asfalistirio', ins(here, 212)); await file(a, 'pest', 'apentomosi', pest(here, 18)); await file(a, 'permit', 'oikodomiki-adeia', ['Οικοδομική άδεια', 'Χρήση: κατοικία', here]);
  await file(a, 'ext', 'pyrosvestiras', ext); await file(a, 'smoke', 'anixneftis-ypnodomatio', ['Ανιχνευτής καπνού', 'EN 14604']); await file(a, 'exit', 'exodos', ['ΕΞΟΔΟΣ', 'EXIT']); await file(a, 'aid', 'farmakeio', kit); await file(a, 'light', 'fotismos', room(here)); await file(a, 'height', 'ypsi', high(here)); await file(a, 'ac', 'klimatistiko', ['Φωτογραφία χωρίς ταμπελάκι'], true);

  const there = 'Χώρα Νάξου', b = await d.create({ name: 'Νάξος', ama: '00007654321', address: there, m2: 140, beds: 3, high: false, manager: 'Μαρία Παραδείγματος', 'ins.until': addDays(now, -9), 'yde.until': addDays(now, 640), 'pest.until': addDays(now, 150) });
  await file(b, 'ins', 'asfalistirio-naxos', ins(there, -9)); await file(b, 'yde', 'yde', ['Υπεύθυνη Δήλωση Εγκαταστάτη', 'Διάταξη διαφορικού ρεύματος 30 mA', there, `Επόμενος επανέλεγχος ${day(640)}`]); await file(b, 'pest', 'apentomosi-naxos', pest(there, 150)); await file(b, 'permit', 'adeia-naxos', ['Οικοδομική άδεια', 'Χρήση: κατοικία', there]);
  await file(b, 'ext', 'pyrosvestiras-1', ext); await file(b, 'height', 'ypsi-naxos', high(there)); await file(b, 'exit', 'exodos-naxos', ['ΕΞΟΔΟΣ', 'EXIT']); await file(b, 'ac', 'klimatistiko-naxos', ac);
  return d;
}
