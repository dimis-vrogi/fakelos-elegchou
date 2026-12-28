// What the program accepts as proof, and what it must not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { examine, isPlace } from '../public/js/check.js';
import { MUST, cleanCheck } from '../public/js/rules.js';

const now = '2026-12-28', p = { address: 'Οδός Παραδείγματος 12, Αθήνα', ama: '00001234567', hospital: 'Ευαγγελισμός 213 0000001', taxi: '2100000002' };
const look = (item, text, more) => { const c = examine(text, { item, p, now, ...more }); assert.ok(cleanCheck(c), 'a check can always be stored'); return c; };
const lacks = (item, text, more) => MUST[item].filter(k => k !== 'until' && !look(item, text, more).has.includes(k));

test('a policy', () => {
  const good = 'ΑΣΦΑΛΙΣΤΗΡΙΟ ΣΥΜΒΟΛΑΙΟ Αρ. 123\nΚαλύψεις: Γενική Αστική Ευθύνη €150.000\nΔιεύθυνση κινδύνου: ΠΑΡΑΔΕΙΓΜΑΤΟΣ 12, ΑΘΗΝΑ\nΔιάρκεια: από 01/08/2026 έως 01/08/2027';
  assert.deepEqual(lacks('ins', good), []); assert.deepEqual(look('ins', good).dates, ['2027-08-01']);
  assert.deepEqual(lacks('ins', 'Insurance policy no 88. Cover: public liability. Property: 12 Paradeigmatos St, Athens'), []);
  assert.deepEqual(lacks('ins', good.replace('Γενική Αστική Ευθύνη €150.000', 'Πυρός, σεισμού')), ['liability']);
  for (const no of ['Δεν καλύπτεται η αστική ευθύνη', 'Εξαιρείται η αστική ευθύνη', 'Αστική ευθύνη: ΟΧΙ', 'Η αστική ευθύνη δεν καλύπτεται', 'Αστική ευθύνη: ΝΑΙ / ΟΧΙ']) assert.deepEqual(lacks('ins', 'Ασφαλιστήριο, Παραδείγματος 12. ' + no), ['liability'], no);
  assert.ok(lacks('ins', 'ΑΠΟΔΕΙΞΗ ΠΛΗΡΩΜΗΣ ασφαλιστηρίου αστικής ευθύνης, Παραδείγματος 12').includes('policy'), 'a receipt is not a policy');
  assert.deepEqual(look('ins', 'Ασφαλιστήριο. Λήξη: 01/02/2026').over, '2026-02-01');
});

test('an electrician’s declaration', () => {
  const good = 'ΥΠΕΥΘΥΝΗ ΔΗΛΩΣΗ ΕΓΚΑΤΑΣΤΑΤΗ\nΠαραδείγματος 12\nΔιάταξη διαφορικού ρεύματος (ΔΔΡ) 30 mA: ΝΑΙ\nΕπόμενος επανέλεγχος: 20/11/2040';
  assert.deepEqual(lacks('yde', good), []); assert.deepEqual(look('yde', good).dates, ['2040-11-20']);
  assert.deepEqual(lacks('yde', good.replace(/Διάταξη[^\n]*/, 'Αριθμός παροχής 1')), ['rcd']); assert.deepEqual(lacks('yde', good.replace('ΝΑΙ', 'ΟΧΙ')), ['rcd']); assert.deepEqual(lacks('yde', good.replace(/Διάταξη[^\n]*/, 'Δεν υπάρχει ρελέ διαρροής')), ['rcd']);
});

test('a pest certificate needs both, and a permit needs the use', () => {
  assert.deepEqual(lacks('pest', 'Πιστοποιητικό μυοκτονίας - απεντόμωσης, Παραδείγματος 12'), []); assert.deepEqual(lacks('pest', 'Βεβαίωση απεντόμωσης, Παραδείγματος 12'), ['rodent']);
  assert.deepEqual(lacks('permit', 'ΑΔΕΙΑ ΔΟΜΗΣΗΣ διώροφης κατοικίας επί της οδού Παραδείγματος αρ. 12'), []); assert.deepEqual(lacks('permit', 'Οικοδομική άδεια αποθήκης, Παραδείγματος 12'), ['home']);
});

test('a document in the wrong place is recognised', () => {
  assert.equal(look('pest', 'Υπεύθυνη Δήλωση Εγκαταστάτη ηλεκτρολόγου').other, 'yde'); assert.equal(look('ins', 'Πιστοποιητικό απεντόμωσης').other, 'pest');
  const menu = look('ins', 'Κατάλογος: μουσακάς 9€, σαλάτα 7€'); assert.deepEqual([menu.has, menu.other], [[], '']);
});

test('the address must be this one', () => {
  const at = (text, address, ama) => isPlace(text, { address, ama });
  assert.ok(at('ΠΕΙΡΑΙΩΣ 100, ΑΘΗΝΑ', 'Πειραιώς 100')); assert.ok(at('επί της οδού Αγίου Δημητρίου αρ. 5', 'Αγίου Δημητρίου 5')); assert.ok(at('Παραδειγματσς 12', 'Παραδείγματος 12'), 'one letter misread'); assert.ok(at('Akropoleos 7, Athens', 'Ακροπόλεως 7')); assert.ok(at('ακίνητο στη Χώρα Νάξου', 'Χώρα Νάξου'));
  assert.ok(!at('Παραδείγματος 14', 'Παραδείγματος 12')); assert.ok(!at('Παραδείγματος 112', 'Παραδείγματος 12')); assert.ok(!at('Σόλωνος 12', 'Παραδείγματος 12')); assert.ok(!at('Αγίου Κωνσταντίνου 5', 'Αγίου Δημητρίου 5')); assert.ok(!at('οτιδήποτε', '')); assert.ok(!at('Χώρα Μυκόνου', 'Χώρα Νάξου')); assert.ok(!at('12', '12'));
  assert.ok(at('Α.Μ.Α.: 0000 1234 567', '', '00001234567')); assert.ok(!at('00001234568', '', '00001234567'));
});

test('labels in photos', () => {
  const photo = { photo: true };
  assert.deepEqual(lacks('ext', 'ΠΥΡΟΣΒΕΣΤΗΡΑΣ ΞΗΡΑΣ ΣΚΟΝΗΣ 6kg ABC 40\n21Α 113Β C', photo), []); assert.deepEqual(lacks('ext', 'FIRE EXTINGUISHER 6 KG 34A 233B C', photo), []);
  assert.deepEqual(lacks('ext', 'Πυροσβεστήρας 2 kg 8A 34B', photo), ['kilos', 'rating']); assert.deepEqual(lacks('ext', 'Πυροσβεστήρας 6 kg 21A 113B'), ['photo']);
  assert.deepEqual(lacks('smoke', 'SMOKE ALARM EN 14604', photo), []); assert.deepEqual(lacks('exit', 'ΕΞΟΔΟΣ', photo), []); assert.deepEqual(lacks('exit', 'ΕΙΣΟΔΟΣ', photo), ['exit']);
  assert.deepEqual(lacks('ac', 'ΚΛΙΜΑΤΙΣΤΙΚΟ inverter, ψύξη 9000 BTU, θέρμανση 9500 BTU'), []);
});

test('the phone list, number by number', () => {
  const all = '112 Ευρωπαϊκός 100 Αστυνομία 199 Πυροσβεστική 166 ΕΚΑΒ 210 77 93 777 Δηλητηριάσεις 108 Λιμενικό 1056 παιδιά Νοσοκομείο 213-0000001 Ταξί 210 0000002';
  assert.deepEqual(lacks('phones', all, { photo: true }), []); assert.deepEqual(lacks('phones', all.replace('1056', '1057').replace('166', '1166'), { photo: true }), ['n166', 'n1056']);
});

test('heights, windows and altitude go by the figures', () => {
  const at = ' Παραδείγματος 12';
  assert.deepEqual(lacks('height', 'Καθαρό ύψος 2,70 μ. Ύψος κουζίνας 2.50 μ.' + at), []); assert.deepEqual(lacks('height', 'Ύψος 2,70 μ. Ύψος κουζίνας 2,40 μ.' + at), ['metres']);
  assert.deepEqual(lacks('light', 'Φυσικός φωτισμός 14,5%, αερισμός 7%' + at), []); assert.deepEqual(lacks('light', 'Φυσικός φωτισμός 8%, αερισμός 4%' + at), ['share']); assert.deepEqual(lacks('light', 'Φυσικός φωτισμός 14%, αερισμός 3%' + at), ['share']);
  const alt = t => examine(t, { item: 'ac', p: { ...p, high: true }, now }).has.includes('altitude'); assert.ok(alt('Υψόμετρο: 1.150 μ.')); assert.ok(alt('σε υψόμετρο 640 μέτρων')); assert.ok(!alt('Υψόμετρο 420 μ.'));
});
