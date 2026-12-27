// Every word on the site, in Greek and English.
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

const LINKS = {
  law: 'https://www.taxheaven.gr/law/5170/2025/arthro/3',
  circular: 'https://www.iefimerida.gr/sites/default/files/2025-10/braxyxronies-misthoseis-eggrafo-nees-odigies.pdf',
  news: 'https://bnbnews.gr/nomothesia/45969/elegxoi-vrachychronies-misthoseis-prostima/',
  insurers: 'https://www.bankofgreece.gr/',
};

const el = {
  brand: 'Φάκελος Ελέγχου', other: 'English', home: 'Αρχική',
  nav: { rules: 'Τι ελέγχουν', faq: 'Ερωτήσεις', login: 'Σύνδεση', signup: 'Νέος λογαριασμός', account: 'Λογαριασμός', file: 'Ο φάκελός μου', admin: 'Διαχείριση', skip: 'Μετάβαση στο περιεχόμενο', main: 'Μενού', foot: 'Πληροφορίες' },
  b: { save: 'Αποθήκευση', cancel: 'Άκυρο', close: 'Κλείσιμο', back: 'Πίσω', retry: 'Δοκιμάστε ξανά', undo: 'Αναίρεση', del: 'Διαγραφή', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε', edit: 'Αλλαγή', yes: 'Ναι', no: 'Όχι' },
  saving: { busy: 'Αποθήκευση…', done: 'Αποθηκεύτηκε', failed: 'Δεν αποθηκεύτηκε. Ελέγξτε τη σύνδεσή σας.' },
  loading: 'Φόρτωση…',
  days: n => many(n, 'ημέρα', 'ημέρες'),

  title: {
    home: 'Φάκελος Ελέγχου: τα δικαιολογητικά για έλεγχο Airbnb σε ένα PDF',
    homeText: 'Τα 12 πράγματα που ζητά ο έλεγχος βραχυχρόνιας μίσθωσης, σε έναν φάκελο ανά ακίνητο. Δείτε τι λείπει, πάρτε υπενθύμιση πριν λήξει κάτι και στείλτε ένα PDF.',
  },

  groups: { docs: 'Έγγραφα', gear: 'Εξοπλισμός ασφαλείας', space: 'Ο χώρος' },
  items: {
    ins: { t: 'Ασφάλιση αστικής ευθύνης', rule: 'Συμβόλαιο σε ισχύ για ζημιές ή ατυχήματα, από ασφαλιστική εταιρεία με άδεια.', tips: ['Το συμβόλαιο το κάνει ο ιδιοκτήτης του ακινήτου.', 'Ελέγξτε ότι γράφει τη σωστή διεύθυνση και ότι καλύπτει βραχυχρόνια μίσθωση.', 'Χρειάζεται το συμβόλαιο, όχι μόνο η απόδειξη πληρωμής.'] },
    yde: { t: 'Δήλωση ηλεκτρολόγου (ΥΔΕ)', rule: 'Υπεύθυνη Δήλωση Εγκαταστάτη σε ισχύ, που βεβαιώνει ότι υπάρχει ρελέ διαρροής.', tips: ['Την εκδίδει ηλεκτρολόγος με άδεια.', 'Βεβαιωθείτε ότι το έντυπο αναφέρει το ρελέ διαρροής ή αντιηλεκτροπληξιακό ρελέ.', 'Αν δεν βρίσκετε λήξη, ρωτήστε τον ηλεκτρολόγο σας πότε πρέπει να γίνει ο επόμενος έλεγχος.'] },
    pest: { t: 'Πιστοποιητικό μυοκτονίας και απεντόμωσης', rule: 'Σε ισχύ, από εταιρεία με άδεια.', tips: ['Πρέπει να καλύπτει και τα δύο: μυοκτονία και απεντόμωση.', 'Η εγκύκλιος δεν ορίζει διάρκεια. Δείτε τη λήξη που γράφει το δικό σας πιστοποιητικό.'] },
    permit: { t: 'Οικοδομική άδεια ή τακτοποίηση', rule: 'Δείχνει ότι ο χώρος είναι νόμιμος και κύριας χρήσης.', tips: ['Κύριας χρήσης είναι τα υπνοδωμάτια, τα καθιστικά, οι κουζίνες και τα γραφεία.', 'Αν δεν την έχετε, ζητήστε αντίγραφο από τον μηχανικό σας ή από την πολεοδομία.'] },
    ext: { t: 'Πυροσβεστήρες 6 κιλών', rule: 'Ένας φορητός ανά 100 τ.μ. μικτής επιφάνειας, ξηράς σκόνης ή νερού.', tips: ['Τουλάχιστον 6 κιλά, με κατασβεστική ικανότητα 21A-113B-C. Το γράφει η ετικέτα.', 'Φωτογραφίστε τον έτσι ώστε να διαβάζεται η ετικέτα.'] },
    smoke: { t: 'Ανιχνευτές καπνού', rule: 'Αυτόνομοι, στην οροφή, στα υπνοδωμάτια και στην κουζίνα.', tips: ['Πρέπει να καλύπτουν όλη την επιφάνεια. Για μεγάλο δωμάτιο δείτε την κάλυψη που γράφει ο κατασκευαστής.', 'Φωτογραφίστε κάθε ανιχνευτή στη θέση του.'] },
    exit: { t: 'Φωτιστικό ασφαλείας και σήμανση εξόδου', rule: 'Σε όλες τις εξόδους.', tips: ['Φωτογραφίστε κάθε έξοδο, να φαίνονται το φωτιστικό και η σήμανση.'] },
    aid: { t: 'Φαρμακείο πρώτων βοηθειών', rule: 'Τα δέκα είδη της εγκυκλίου και επιγραφή στα ελληνικά και στα αγγλικά.', tips: ['Τσεκάρετε όσα έχετε. Φωτογραφίστε το κουτί κλειστό και ανοιχτό.'] },
    phones: { t: 'Τηλέφωνα έκτακτης ανάγκης', rule: 'Κατάλογος μέσα στο ακίνητο, με νοσοκομείο και ταξί της περιοχής.', tips: ['Συμπληρώστε τα δύο τοπικά τηλέφωνα και τυπώστε το έτοιμο φύλλο.'] },
    light: { t: 'Φυσικός φωτισμός και αερισμός', rule: 'Σε κάθε υπνοδωμάτιο: κουφώματα τουλάχιστον 10% και ανοίγματα τουλάχιστον 5% του εμβαδού του.', tips: ['Τα κουφώματα πρέπει να βλέπουν σε κοινόχρηστο χώρο, σε ακάλυπτο ή σε ανοικτό ημιυπαίθριο.'] },
    height: { t: 'Ύψος τουλάχιστον 2,50 μ.', rule: 'Στα υπνοδωμάτια, στα καθιστικά και στην κουζίνα.', tips: ['Μετρήστε από το δάπεδο ως την οροφή στο πιο χαμηλό σημείο.'] },
    ac: { t: 'Κλιματισμός για ψύξη και θέρμανση', rule: 'Τουλάχιστον στα υπνοδωμάτια, σταθερός ή φορητός.', tips: ['Δεν είναι υποχρεωτικός σε ορεινές περιοχές με υψόμετρο 600 μ. και άνω.', 'Αν δεν επιτρέπεται εξωτερική μονάδα στην όψη, η εγκύκλιος συστήνει φορητό κλιματιστικό.'] },
  },
  kit: {
    peroxide: 'Οξυζενέ, τουλάχιστον 50 cc', iodine: 'Διάλυμα ιωδιούχου ποβιδόνης 10%, τουλάχιστον 30 ml', gauze: '5 αποστειρωμένες γάζες σε διαφορετικά μεγέθη', plaster: 'Λευκό υφασμάτινο λευκοπλάστ, πλάτος τουλάχιστον 3 εκ., 1 κουτί',
    elastic: '1 ελαστικός επίδεσμος', tape: '1 αυτοκόλλητη ταινία στερέωσης επιδέσμων', pressure: '2 πιεστικοί αιμοστατικοί επίδεσμοι σε διαφορετικά μεγέθη', burn: '2 φακελάκια υδρογέλης για εγκαύματα', sting: '1 στικ αμμωνίας για τσιμπήματα', gloves: '4 γάντια latex με πούδρα, μη αποστειρωμένα', label: 'Επιγραφή «ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ / FIRST AID KIT» στο κουτί',
  },
  numbers: [['112', 'Ευρωπαϊκός αριθμός έκτακτης ανάγκης'], ['100', 'Αστυνομία, Άμεση Δράση'], ['199', 'Πυροσβεστική'], ['166', 'ΕΚΑΒ, ασθενοφόρο'], ['210 7793777', 'Κέντρο Δηλητηριάσεων'], ['108', 'Λιμενικό'], ['1056', 'Εθνική γραμμή SOS για παιδιά']],
  hospital: 'Νοσοκομείο της περιοχής', taxi: 'Ταξί',

  st: {
    missing: 'Λείπει', nofile: 'Λείπει το αρχείο', nodate: 'Συμπληρώστε τη λήξη', filed: 'Στον φάκελο', done: 'Εντάξει', exempt: 'Δεν απαιτείται σε αυτό το υψόμετρο',
    valid: d => `Ισχύει έως ${d}`, expired: d => `Έληξε ${d}`,
    soon: n => (n === 0 ? 'Λήγει σήμερα' : n === 1 ? 'Λήγει αύριο' : `Λήγει σε ${n} ημέρες`),
    count: (a, b) => `Έχετε ${a}, ${b === 1 ? 'χρειάζεται' : 'χρειάζονται'} ${b}`,
    kit: (a, b) => `${a} από ${b} είδη`,
  },

  l: {
    h1: 'Όλα όσα ζητά ο έλεγχος για το Airbnb σας, σε έναν φάκελο',
    sub: 'Το Υπουργείο Τουρισμού ειδοποιεί με email και ζητά τα δικαιολογητικά. Εδώ τα μαζεύετε από πριν, βλέπετε τι λείπει και στέλνετε ένα PDF.',
    go: 'Φτιάξτε τον φάκελό σας', mine: 'Ανοίξτε τον φάκελό σας', ex: 'Δείτε ένα παράδειγμα', free: 'Ξεκινάτε αμέσως, χωρίς λογαριασμό.', stays: 'Χωρίς λογαριασμό. Τα έγγραφα μένουν στη συσκευή σας.',
    cover: 'Περιεχόμενα', coverNote: 'Παράδειγμα με φανταστικό ακίνητο',
    planH: 'Όταν έρθει το email, έχετε τουλάχιστον 10 ημέρες',
    plan: [['Γράφετε πότε ήρθε', 'Η σελίδα μετρά αντίστροφα και βάζει πρώτα όσα λείπουν.'], ['Συμπληρώνετε τα κενά', 'Φωτογραφίζετε με το κινητό ή ανεβάζετε PDF. Αν το έγγραφο γράφει λήξη, σας την προτείνει.'], ['Στέλνετε τον φάκελο', 'Ένα PDF με όλα τα έγγραφα μέσα και μια έτοιμη απάντηση για το email.']],
    rulesH: 'Τι ελέγχουν', rulesP: 'Δώδεκα πράγματα για κάθε ακίνητο. Ισχύουν από την 1η Οκτωβρίου 2025.', list: 'Τυπώστε τη λίστα', guide: 'Διαβάστε τον οδηγό',
    finesH: 'Τι κοστίζει μια παράβαση', fines: [['€5.000', 'Την πρώτη φορά, ακόμα κι αν λείπει ένα μόνο'], ['€10.000', 'Αν βρεθεί παράβαση ξανά μέσα σε έναν χρόνο'], ['€20.000', 'Για κάθε επόμενη ίδια παράβαση']],
    newsH: 'Τι αλλάζει', news: 'Στις 10 Δεκεμβρίου 2026 έγινε γνωστό ότι το Υπουργείο ετοιμάζει απόφαση που θα επιτρέπει πρόστιμο και χωρίς επίσκεψη, όταν η παράβαση φαίνεται από τα έγγραφα. Δεν έχει δημοσιευτεί ακόμα.', newsLink: 'Διαβάστε το δημοσίευμα',
    faqH: 'Ερωτήσεις',
    faq: [
      ['Είναι επίσημη σελίδα;', 'Όχι. Είναι ανεξάρτητο εργαλείο και δεν συνδέεται με το Υπουργείο Τουρισμού, την ΑΑΔΕ ή την Airbnb. Οι πληροφορίες δεν είναι νομική συμβουλή.'],
      ['Πού μένουν τα έγγραφά μου;', 'Χωρίς λογαριασμό, μόνο στη συσκευή σας. Με λογαριασμό, κρυπτογραφημένα σε βάση δεδομένων στην Ευρωπαϊκή Ένωση. Τα διαγράφετε όποτε θέλετε.'],
      ['Τι γίνεται αν μου λείπει κάτι;', 'Ο φάκελος το δείχνει πρώτο. Το PDF γράφει μόνο όσα έχετε, οπότε δεν δηλώνει κάτι που λείπει.'],
      ['Έχω πολλά ακίνητα. Γίνεται;', 'Ναι. Επικολλάτε τη λίστα σας από το Excel, κάθε ακίνητο παίρνει τη δική του καρτέλα και βλέπετε ποιο χρειάζεται προσοχή.'],
      ['Έρχονται οι ελεγκτές χωρίς προειδοποίηση;', 'Ο νόμος προβλέπει ενημέρωση τουλάχιστον 10 ημέρες πριν. Ο ελεγκτής πρέπει να έχει υπηρεσιακή ταυτότητα και γραπτή εντολή ελέγχου.'],
      ['Ποιος πληρώνει το πρόστιμο;', 'Ο διαχειριστής του ακινήτου. Πρόστιμο υπάρχει και όταν κάποιος δεν επιτρέπει την είσοδο στους ελεγκτές.'],
    ],
    onDevice: 'Μόνο στη συσκευή σας. Δεν ανεβαίνουν πουθενά, ούτε σε εμάς. Κρατήστε ένα αντίγραφο, γιατί ο browser μπορεί να τα σβήσει. Με αυτό τα ανοίγετε κι από άλλη συσκευή.',
    srcH: 'Από πού προέρχονται οι κανόνες',
    src: [['Νόμος 5170/2025, άρθρο 3', LINKS.law, 'Προδιαγραφές, προειδοποίηση και πρόστιμα'], ['Εγκύκλιος 19567/2025', LINKS.circular, 'Υπουργείο Τουρισμού, 25 Σεπτεμβρίου 2025'], ['bnbnews.gr, 10 Δεκεμβρίου 2026', LINKS.news, 'Οι πρώτοι έλεγχοι και η νέα απόφαση']],
    checked: d => `Τελευταίος έλεγχος των κανόνων: ${d}.`,
  },

  f: {
    all: 'Όλα τα ακίνητα', add: 'Ακίνητο', addLong: 'Προσθήκη ακινήτου', unnamed: 'Νέο ακίνητο',
    newH: 'Πείτε μας για το ακίνητο', newP: 'Με αυτά υπολογίζουμε τι χρειάζεται. Αλλάζουν όποτε θέλετε.', create: 'Φτιάξτε τον φάκελο',
    name: 'Όνομα', nameHint: 'Όπως το λέτε εσείς, π.χ. Κουκάκι', ama: 'ΑΜΑ', address: 'Διεύθυνση', m2: 'Μικτά τ.μ.', beds: 'Υπνοδωμάτια', high: 'Βρίσκεται σε υψόμετρο 600 μ. ή πιο ψηλά', manager: 'Ονοματεπώνυμο διαχειριστή', phone: 'Τηλέφωνο',
    calc: (e, s) => `Χρειάζονται ${many(e, 'πυροσβεστήρας', 'πυροσβεστήρες')} και ${many(s, 'ανιχνευτής καπνού', 'ανιχνευτές καπνού')}.`,
    details: 'Στοιχεία ακινήτου', bedsN: n => (n ? many(n, 'υπνοδωμάτιο', 'υπνοδωμάτια') : 'χωρίς υπνοδωμάτιο'), m2N: n => `${n} τ.μ.`, noAma: 'Χωρίς ΑΜΑ',
    del: 'Διαγραφή ακινήτου', deleted: n => `Το ακίνητο «${n}» διαγράφηκε.`,
    until: 'Πότε λήγει;', have: 'Πόσα έχετε;', inPlace: 'Υπάρχει στο ακίνητο', posted: 'Το έχω αναρτήσει στο ακίνητο', bigEnough: 'Το μέτρησα και ισχύει',
    file: 'Φωτογραφία ή PDF', another: 'Προσθήκη κι άλλου', drop: 'Αφήστε εδώ τα αρχεία', view: 'Άνοιγμα', fileDel: n => `Το αρχείο «${n}» διαγράφηκε.`, pages: n => many(n, 'σελίδα', 'σελίδες'), reading: 'Διαβάζω το αρχείο…', uploading: 'Ανεβαίνει…', photoTip: 'Μια φωτογραφία βοηθά να αποδείξετε ότι υπάρχει.',
    guess: d => `Στο έγγραφο βρήκα ${d}. Είναι η λήξη;`,
    note: 'Σημείωση για τον ελεγκτή', noteHint: 'Προαιρετικά. Μπαίνει στο PDF.', addNote: 'Προσθήκη σημείωσης',
    kitAll: 'Τα έχω όλα', kitLabel: 'Τυπώστε την επιγραφή', sheet: 'Τυπώστε το φύλλο',
    room: 'Εμβαδόν υπνοδωματίου σε τ.μ.', roomOut: (a, b) => `Χρειάζεται κουφώματα τουλάχιστον ${a} τ.μ., που ανοίγουν τουλάχιστον ${b} τ.μ.`,
    of: n => `από ${n} έτοιμα`, all12: 'Ο φάκελος είναι πλήρης.', left: n => (n === 1 ? 'Μένει 1 εκκρεμότητα.' : `Μένουν ${n} εκκρεμότητες.`), soonN: n => (n === 1 ? '1 έγγραφο λήγει μέσα σε 30 ημέρες.' : `${n} έγγραφα λήγουν μέσα σε 30 ημέρες.`),
    nextOut: (t, d) => `Επόμενη λήξη: ${t}, ${d}.`, stamp: 'ΠΛΗΡΗΣ',
    noticeH: 'Ήρθε email ελέγχου;', noticeP: 'Γράψτε πότε ήρθε και ξεκινά η αντίστροφη μέτρηση.', noticeGo: 'Ναι, ήρθε', on: 'Ημερομηνία ειδοποίησης', due: 'Προθεσμία, αν τη γράφει', ref: 'Αριθμός πρωτοκόλλου', office: 'Υπηρεσία που το έστειλε', more: 'Στοιχεία της ειδοποίησης',
    leftDays: n => (n === 0 ? 'Σήμερα' : n === 1 ? '1 ημέρα' : `${n} ημέρες`), leftTo: (n, d) => (n === 0 ? `Τελευταία ημέρα, ${d}` : n === 1 ? `Μένει έως ${d}` : `Μένουν έως ${d}`), over: d => `Η προθεσμία πέρασε στις ${d}`, overH: 'Εκπρόθεσμο', min: 'Υπολογίζεται με το ελάχιστο των 10 ημερών. Αν το email γράφει άλλη ημερομηνία, ισχύει εκείνη.',
    next: t => `Επόμενο: ${t}`, first: 'Πρώτα αυτά', sentOn: d => `Στάλθηκε στις ${d}`, noticeNew: 'Νέα ειδοποίηση', noticeOff: 'Διαγραφή ειδοποίησης',
    send: 'Δείτε και στείλτε τον φάκελο', remindH: 'Υπενθυμίσεις', remindCal: 'Βάλτε τις λήξεις στο ημερολόγιό σας, με υπενθύμιση 30 και 7 ημέρες πριν.', remindMail: 'Σας γράφουμε email 30 και 7 ημέρες πριν λήξει κάτι, και την ημέρα που λήγει.', cal: 'Προσθήκη στο ημερολόγιο', noDates: 'Συμπληρώστε μια ημερομηνία λήξης για να βγει υπενθύμιση.',
    keepH: 'Μην τον χάσετε', keepP: 'Ο φάκελος μένει μόνο σε αυτή τη συσκευή και ο browser μπορεί να τον σβήσει. Με λογαριασμό μένει αποθηκευμένος και τον ανοίγετε από παντού.', keep: 'Αποθήκευση σε λογαριασμό',
    copyH: 'Κρατήστε αντίγραφο', copyP: 'Ο φάκελος μένει μόνο σε αυτή τη συσκευή και ο browser μπορεί να τον σβήσει. Με ένα αντίγραφο τον ανοίγετε ξανά, κι από άλλη συσκευή.', copyApple: 'Αυτός ο browser μπορεί να σβήσει τον φάκελο αν δεν τον ανοίξετε για 7 ημέρες. Με ένα αντίγραφο τον ανοίγετε ξανά, κι από άλλη συσκευή.', copyIcon: 'Ο φάκελος μένει μόνο σε αυτή τη συσκευή. Με ένα αντίγραφο τον ανοίγετε ξανά αν την αλλάξετε ή τη χάσετε.', copyLast: d => `Τελευταίο αντίγραφο: ${d}.`, copyOld: 'Έχετε κάνει αλλαγές από τότε.',
    homeH: 'Για να μη σβήνει στο iPhone', home: ['Αποθηκεύστε ένα αντίγραφο.', 'Πατήστε «Κοινή χρήση» και μετά «Προσθήκη στην οθόνη Αφετηρίας».', 'Ανοίξτε τη σελίδα από το νέο εικονίδιο και ανοίξτε εκεί το αντίγραφο.'], install: 'Εγκατάσταση ως εφαρμογή', installP: 'Ανοίγει από δικό της εικονίδιο, και χωρίς σύνδεση.', backup: 'Αποθήκευση αντιγράφου', open: 'Άνοιγμα αντιγράφου', allCopy: 'Αντίγραφο', allCopyP: 'Ένα αρχείο με όλα τα ακίνητα και τα έγγραφά τους.',
    restoreP: (n, d) => `${n === 1 ? 'Βρήκα 1 ακίνητο' : `Βρήκα ${n} ακίνητα`}${d ? ` σε αντίγραφο της ${d}` : ''}.`, restoreNew: 'Θα προστεθεί', restoreOld: 'Θα αντικαταστήσει αυτό που έχετε εδώ', restoreGo: 'Άνοιγμα', opening: (a, b) => `Ακίνητο ${a} από ${b}…`, restored: n => (n === 1 ? 'Το ακίνητο άνοιξε.' : `Άνοιξαν ${n} ακίνητα.`), filesN: n => many(n, 'αρχείο', 'αρχεία'),
    manyH: 'Έχετε πολλά ακίνητα;', manyP: 'Αντιγράψτε τις γραμμές από το Excel και επικολλήστε τις εδώ. Στήλες: όνομα, ΑΜΑ, διεύθυνση, τ.μ., υπνοδωμάτια.', manyGo: n => (n === 1 ? 'Προσθήκη 1 ακινήτου' : `Προσθήκη ${n} ακινήτων`), manyNone: 'Δεν βρήκα ακίνητα σε αυτό το κείμενο.', manyHere: 'υπάρχει ήδη', haveH: 'Έχετε αντίγραφο;', haveP: 'Ανοίξτε το για να συνεχίσετε από άλλη συσκευή.', find: 'Αναζήτηση ακινήτου', findNone: 'Κανένα ακίνητο δεν ταιριάζει.',
    other: 'Από άλλο ακίνητο', otherP: 'Ποιο έγγραφο ισχύει κι εδώ;', turn: 'Περιστροφή',
    askH: 'Τι απάντησαν;', askOk: 'Όλα εντάξει', askFine: 'Πρόστιμο', okSaid: 'Έκλεισε χωρίς πρόστιμο.', fineOn: 'Πότε σας κοινοποιήθηκε το πρόστιμο;', double: d => `Αν βρεθεί παράβαση ξανά έως ${d}, το πρόστιμο διπλασιάζεται.`, past: 'Προηγούμενες ειδοποιήσεις', pastOn: d => `Ειδοποίηση ${d}`, pastSent: d => `στάλθηκε ${d}`, pastNot: 'δεν σημειώθηκε ότι στάλθηκε', pastOk: 'χωρίς πρόστιμο', pastFine: d => `πρόστιμο ${d}`.trim(),
    visit: 'Αν έρθει ελεγκτής στο ακίνητο', visitList: ['Ζητήστε την υπηρεσιακή ταυτότητα και τη γραπτή εντολή ελέγχου. Η εντολή γράφει αριθμό, ημερομηνία, το όνομα του ελεγκτή και τα δικά σας στοιχεία.', 'Δείξτε τα έγγραφα και αφήστε τον να δει τον χώρο. Αν αρνηθείτε την είσοδο, το πρόστιμο είναι €5.000.', 'Μαζί μπορεί να έρθουν υπάλληλοι της ΑΑΔΕ για φορολογικό έλεγχο. Χρειάζονται δική τους εντολή.', 'Κρατήστε το PDF στο κινητό σας και έναν τυπωμένο φάκελο στο ακίνητο.'],
    exampleBar: 'Παράδειγμα με φανταστικά στοιχεία. Δοκιμάστε ό,τι θέλετε, δεν αποθηκεύεται.', exampleGo: 'Φτιάξτε τον δικό σας', previewBar: 'Προεπισκόπηση για εσάς. Ό,τι γράφετε μένει σε αυτόν τον browser.',
    moveH: n => `Έχετε ${many(n, 'ακίνητο', 'ακίνητα')} σε αυτή τη συσκευή.`, move: 'Μεταφορά στον λογαριασμό', moveNo: 'Διαγραφή από τη συσκευή', moving: 'Μεταφορά…',
    tProp: 'Ακίνητο', tReady: 'Έτοιμα', tNext: 'Επόμενο βήμα', tNoticeLeft: n => `Έλεγχος σε ${many(n, 'ημέρα', 'ημέρες')}`, tNoticeOver: 'Η προθεσμία πέρασε', tMissing: (t, n) => (n ? `${t} και ${n} ακόμα` : t), tFine: d => `Επόμενη λήξη ${d}`, tNone: 'Όλα έτοιμα',
  },

  s: {
    h: 'Ο φάκελος, όπως θα τον στείλετε', back: 'Πίσω στον φάκελο',
    gaps: n => (n === 1 ? 'Λείπει 1 ακόμα. Το PDF γράφει μόνο όσα έχετε.' : `Λείπουν ${n} ακόμα. Το PDF γράφει μόνο όσα έχετε.`), none: 'Δεν λείπει τίποτα.', empty: 'Δεν υπάρχει ακόμα κάτι έτοιμο για τον φάκελο.',
    pdf: 'Αποθήκευση PDF', making: 'Ετοιμάζεται το PDF…', step: (a, b) => `Έγγραφο ${a} από ${b}…`, made: (n, s) => `Έτοιμο: ${many(n, 'σελίδα', 'σελίδες')}, ${s}.`, big: 'Πολλά email δεν δέχονται συνημμένα πάνω από 20 MB. Αν δεν φύγει, στείλτε τα πρωτότυπα σε δύο email.', flat: n => `Το «${n}» είναι κλειδωμένο για επεξεργασία, γι' αυτό μπήκε ως εικόνα.`, skip: n => `Το «${n}» δεν μπήκε στο PDF. Στείλτε το χωριστά.`, declined: 'Το αρχείο δεν αποθηκεύτηκε.', noSave: 'Από εδώ δεν γίνεται αποθήκευση αρχείου.',
    lang: 'Γλώσσα του PDF', langs: { el: 'Ελληνικά, για τον έλεγχο', en: 'Αγγλικά, για εσάς' },
    share: 'Αποστολή του PDF', shareP: 'Με email ή μήνυμα, από το κινητό σας.',
    copy: 'Για να ανοίξετε ξανά τον φάκελο αργότερα ή από άλλη συσκευή, κρατήστε και αντίγραφο.',
    zip: 'Πρωτότυπα σε ZIP', zipP: 'Τα αρχεία όπως τα ανεβάσατε. Στείλτε τα κι αυτά αν έχουν ψηφιακή υπογραφή, γιατί στο ενιαίο PDF η υπογραφή δεν ελέγχεται.',
    mailH: 'Η απάντηση στο email', mailP: 'Διαβάστε τη, διορθώστε ό,τι θέλετε και επικολλήστε τη στην απάντησή σας.', mailTo: 'Άνοιγμα στο email', mailEn: 'Τι γράφει, στα αγγλικά',
    sent: 'Το έστειλα σήμερα', sentOk: d => `Σημειώθηκε ότι στάλθηκε στις ${d}.`,
    lacks: l => `Λείπουν από το εξώφυλλο: ${l}.`, zipped: (n, s) => `Έτοιμο: ${many(n, 'αρχείο', 'αρχεία')}, ${s}.`,
  },

  p: {
    title: 'Φάκελος ελέγχου ακινήτου βραχυχρόνιας μίσθωσης', basis: 'Στοιχεία για τις προδιαγραφές του άρθρου 3 του ν. 5170/2025 και της εγκυκλίου 19567/2025 του Υπουργείου Τουρισμού.',
    prop: 'Ακίνητο', ama: 'Αριθμός Μητρώου Ακινήτου (ΑΜΑ)', address: 'Διεύθυνση', manager: 'Διαχειριστής', phone: 'Τηλέφωνο', size: 'Μικτή επιφάνεια', beds: 'Υπνοδωμάτια', ref: 'Σχετική ειδοποίηση', to: 'Προς', made: 'Ημερομηνία', alt: 'Υψόμετρο', altV: '600 μ. ή πιο ψηλά',
    list: 'Λίστα ελέγχου για βραχυχρόνια μίσθωση', listP: 'Τι ζητά ο έλεγχος του Υπουργείου Τουρισμού σε κάθε ακίνητο.', listFor: 'Ακίνητο', listOn: 'Ημερομηνία', kitH: 'Στο φαρμακείο',
    contents: 'Περιεχόμενα', page: 'Σελίδα', pageOf: (a, b) => `Σελίδα ${a} από ${b}`, dated: d => `από ${d}`,
    valid: d => `Σε ισχύ έως ${d}`, filed: 'Επισυνάπτεται', done: 'Υπάρχει στο ακίνητο', exempt: 'Δεν απαιτείται, υψόμετρο 600 μ. ή πιο ψηλά', count: (a, b) => `${a} στο ακίνητο, ${b === 1 ? 'απαιτείται' : 'απαιτούνται'} ${b}`, kit: 'Πλήρες, με επιγραφή στα ελληνικά και στα αγγλικά', light: 'Πληρούνται τα ελάχιστα ποσοστά', height: 'Σε όλους τους χώρους κύριας χρήσης', phones: 'Αναρτημένος κατάλογος στο ακίνητο',
    sheet: 'Τηλέφωνα έκτακτης ανάγκης', sheetEn: 'Emergency numbers', label: 'ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ', labelEn: 'FIRST AID KIT', where: 'Βρίσκεστε εδώ / You are here',
    numbersEn: ['European emergency number', 'Police', 'Fire service', 'Ambulance', 'Poison centre', 'Coast guard', 'National child helpline'], hospitalEn: 'Nearest hospital', taxiEn: 'Taxi',
  },

  letter: {
    subject: ama => `Απάντηση σε ειδοποίηση ελέγχου${ama ? `, ΑΜΑ ${ama}` : ''}`,
    to: o => `Προς: ${o}`, hello: 'Καλησπέρα σας,', intro: (d, ref) => (d ? `Σε απάντηση της ειδοποίησής σας από ${d}${ref ? ` (αρ. πρωτ. ${ref})` : ''}, σας στέλνω τον φάκελο για το παρακάτω ακίνητο βραχυχρόνιας μίσθωσης.` : 'Σας στέλνω τον φάκελο για το παρακάτω ακίνητο βραχυχρόνιας μίσθωσης.'),
    ama: 'ΑΜΑ', address: 'Διεύθυνση', list: 'Ο φάκελος περιλαμβάνει:', bye: 'Παρακαλώ επιβεβαιώστε ότι τον λάβατε. Είμαι στη διάθεσή σας για ό,τι χρειαστείτε.', sign: 'Με εκτίμηση,', name: '[Ονοματεπώνυμο]',
  },

  a: {
    up: 'Νέος λογαριασμός', upP: 'Ο φάκελος μένει αποθηκευμένος και τον ανοίγετε από κάθε συσκευή.', in: 'Σύνδεση', email: 'Email', pass: 'Κωδικός', passHint: 'Τουλάχιστον 10 χαρακτήρες', show: 'Εμφάνιση', hide: 'Απόκρυψη',
    upGo: 'Δημιουργία λογαριασμού', inGo: 'Σύνδεση', have: 'Έχετε ήδη λογαριασμό;', no: 'Δεν έχετε λογαριασμό;', forgot: 'Ξέχασα τον κωδικό',
    agree: ['Με τη δημιουργία λογαριασμού δέχεστε τους ', 'όρους χρήσης', '. Δείτε και την ', 'πολιτική απορρήτου', '.'], carry: n => `Θα μεταφερθούν ${many(n, 'ακίνητο', 'ακίνητα')} από αυτή τη συσκευή.`, carry1: 'Θα μεταφερθεί το ακίνητο που φτιάξατε σε αυτή τη συσκευή.',
    forgotH: 'Νέος κωδικός', forgotP: 'Γράψτε το email σας και θα σας στείλουμε έναν σύνδεσμο.', forgotGo: 'Στείλτε μου σύνδεσμο', forgotOk: 'Αν υπάρχει λογαριασμός με αυτό το email, σας στείλαμε σύνδεσμο. Ισχύει για μία ώρα.', forgotOff: c => `Τα email δεν λειτουργούν ακόμα.${c ? ` Γράψτε μας στο ${c} και θα σας στείλουμε σύνδεσμο.` : ''}`,
    resetH: 'Διαλέξτε νέο κωδικό', resetGo: 'Αλλαγή κωδικού', verifyOk: 'Το email σας επιβεβαιώθηκε.',
  },
  u: {
    h: 'Λογαριασμός', mailH: 'Υπενθυμίσεις με email', mailOn: 'Στείλτε μου email πριν λήξει κάτι', mailOff: 'Τα email δεν λειτουργούν ακόμα. Βάλτε τις λήξεις στο ημερολόγιό σας.', verify: e => `Επιβεβαιώστε πρώτα το ${e}. Σας στείλαμε σύνδεσμο.`, again: 'Στείλτε ξανά', againOk: 'Στάλθηκε.',
    calH: 'Το ημερολόγιό σας', calP: 'Προσθέστε αυτή τη διεύθυνση στο Google Calendar, στο Outlook ή στο Apple Calendar. Οι λήξεις ενημερώνονται μόνες τους. Μην τη δώσετε σε άλλους.',
    passH: 'Αλλαγή κωδικού', passNow: 'Τωρινός κωδικός', passNew: 'Νέος κωδικός', passGo: 'Αλλαγή κωδικού', passOk: 'Ο κωδικός άλλαξε. Οι άλλες συσκευές αποσυνδέθηκαν.',
    out: 'Αποσύνδεση', delH: 'Διαγραφή λογαριασμού', delP: 'Διαγράφονται αμέσως όλα τα ακίνητα και τα έγγραφα. Δεν αναιρείται.', delGo: 'Διαγραφή λογαριασμού', delPass: 'Γράψτε τον κωδικό σας για επιβεβαίωση', delOk: 'Ο λογαριασμός διαγράφηκε.',
  },
  ad: { h: 'Διαχείριση', p: 'Αριθμοί μόνο. Τα έγγραφα των χρηστών δεν φαίνονται από εδώ.', users: 'Λογαριασμοί', props: 'Ακίνητα', files: 'Αρχεία', space: 'Χώρος', full: 'Πλήρεις φάκελοι', uses: 'Χρήση, 30 ημέρες', what: { visit: 'Επισκέψεις', example: 'Άνοιξαν το παράδειγμα', start: 'Ξεκίνησαν φάκελο', signup: 'Λογαριασμοί', pdf: 'Αποθήκευσαν PDF', zip: 'Κατέβασαν ZIP', letter: 'Αντέγραψαν απάντηση', notice: 'Δήλωσαν ειδοποίηση' }, email: 'Email', since: 'Από', seen: 'Τελευταία φορά', link: 'Σύνδεσμος για νέο κωδικό', linkOk: 'Ισχύει για 24 ώρες. Στείλτε τον μόνο στον ίδιο τον χρήστη.' },

  g: {
    title: 'Έλεγχος Airbnb: οι 12 προδιαγραφές αναλυτικά', text: 'Τι πρέπει να έχει ένα ακίνητο βραχυχρόνιας μίσθωσης: ασφάλιση, ΥΔΕ, πυροσβεστήρες, ανιχνευτές καπνού, φαρμακείο και τα υπόλοιπα, ένα ένα. Με τα πρόστιμα και τις πηγές.',
    h1: 'Τι πρέπει να έχει το ακίνητό σας για τον έλεγχο', intro: 'Από την 1η Οκτωβρίου 2025 ο νόμος 5170/2025 και η εγκύκλιος του Υπουργείου Τουρισμού ζητούν δώδεκα πράγματα από κάθε ακίνητο βραχυχρόνιας μίσθωσης. Εδώ είναι ένα ένα, με όσα βοηθούν να τα συγκεντρώσετε.',
    contents: 'Στον οδηγό', how: 'Πώς γίνεται ο έλεγχος', kit: 'Το κουτί έχει μέσα:', numbers: 'Ο κατάλογος γράφει:', local: 'Και τα τηλέφωνα του νοσοκομείου και των ταξί της περιοχής σας.', note: 'Οι πληροφορίες δεν είναι νομική συμβουλή.', cta: 'Φτιάξτε έναν φάκελο ανά ακίνητο. Δείχνει τι σας λείπει και βγάζει ένα PDF για την απάντηση.',
  },
  foot: { guide: 'Οδηγός', privacy: 'Απόρρητο', terms: 'Όροι χρήσης', contact: 'Επικοινωνία', free: 'Ανεξάρτητο εργαλείο. Δεν συνδέεται με το Υπουργείο Τουρισμού, την ΑΑΔΕ ή την Airbnb.' },
  lost: { h: 'Δεν βρέθηκε η σελίδα', p: 'Ο σύνδεσμος ίσως έχει αλλάξει.', go: 'Στην αρχική' },

  err: {
    any: 'Κάτι δεν πήγε καλά. Δοκιμάστε ξανά.', net: 'Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά.', email: 'Γράψτε ένα σωστό email.', short: 'Ο κωδικός θέλει τουλάχιστον 10 χαρακτήρες.', taken: 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδεθείτε.', wrong: 'Λάθος email ή κωδικός.', pass: 'Ο κωδικός δεν είναι σωστός.', slow: 'Πολλές προσπάθειες. Δοκιμάστε ξανά σε λίγα λεπτά.', link: 'Ο σύνδεσμος έληξε ή χρησιμοποιήθηκε. Ζητήστε νέο.', auth: 'Συνδεθείτε ξανά για να συνεχίσετε.',
    big: 'Το αρχείο είναι πάνω από 10 MB. Στείλτε ένα μικρότερο.', type: 'Δεν ανοίγει αυτός ο τύπος αρχείου. Ανεβάστε PDF, JPG ή PNG.', locked: 'Το PDF ζητά κωδικό για να ανοίξει. Αποθηκεύστε το χωρίς κωδικό και ανεβάστε το ξανά.', broken: 'Το αρχείο δεν ανοίγει. Μήπως είναι χαλασμένο;', many: 'Φτάσατε το όριο των 60 αρχείων για αυτό το ακίνητο.', space: 'Δεν χωράει άλλο αρχείο στον λογαριασμό σας. Διαγράψτε κάποιο παλιό.', full: 'Ο χώρος του site γέμισε. Δοκιμάστε ξανά αύριο.', props: 'Φτάσατε το όριο των ακινήτων.', device: 'Η συσκευή δεν έχει χώρο για το αρχείο.', backup: 'Αυτό το αρχείο δεν είναι αντίγραφο του φακέλου, ή είναι χαλασμένο.', newer: 'Το αντίγραφο έγινε με νεότερη έκδοση. Ανανεώστε τη σελίδα και δοκιμάστε ξανά.',
  },

  mail: {
    hi: 'Γεια σας,', bye: 'Φάκελος Ελέγχου', verifyS: 'Επιβεβαιώστε το email σας', verify: 'Πατήστε τον σύνδεσμο για να σας στέλνουμε υπενθυμίσεις πριν λήξει κάποιο έγγραφο.', verifyGo: 'Επιβεβαίωση email', resetS: 'Σύνδεσμος για νέο κωδικό', reset: 'Ζητήθηκε νέος κωδικός για τον λογαριασμό σας. Ο σύνδεσμος ισχύει για μία ώρα. Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το email.', resetGo: 'Διαλέξτε νέο κωδικό',
    dueS: n => (n === 1 ? 'Ένα έγγραφο χρειάζεται ανανέωση' : `${n} έγγραφα χρειάζονται ανανέωση`), noticeS: n => (n < 0 ? 'Η προθεσμία του ελέγχου πέρασε' : n === 0 ? 'Σήμερα λήγει η προθεσμία του ελέγχου' : `Έλεγχος: ${n === 1 ? 'μένει 1 ημέρα' : `μένουν ${n} ημέρες`}`), due: 'Δείτε τι λήγει:', noticeP: (p, d) => `${p}: η προθεσμία για τον φάκελο είναι ${d} και δεν έχετε σημειώσει ότι τον στείλατε.`, go: 'Ανοίξτε τον φάκελο', off: 'Σταματήστε τα email από τη σελίδα του λογαριασμού σας.',
  },
  ics: { ends: (t, p) => `Λήγει: ${t}, ${p}`, due: p => `Προθεσμία ελέγχου, ${p}`, name: 'Φάκελος Ελέγχου' },

  privacy: (c, who, accounts) => [
    ['Απόρρητο', [`Ισχύει από 27 Δεκεμβρίου 2026.${who ? ` Υπεύθυνος επεξεργασίας: ${who}.` : ''}${c ? ` Επικοινωνία: ${c}.` : ''}`]],
    [accounts ? 'Χωρίς λογαριασμό' : 'Τα στοιχεία σας', ['Ό,τι γράφετε και προσθέτετε μένει στον browser της συσκευής σας. Δεν στέλνεται σε εμάς. Σβήνει αν καθαρίσετε τα δεδομένα του browser, και μερικοί browser τα σβήνουν μόνοι τους αν λείψετε καιρό.', ...(accounts ? [] : ['Από τις φωτογραφίες αφαιρούνται αυτόματα η τοποθεσία και τα στοιχεία της κάμερας. Το PDF και το αντίγραφο φτιάχνονται στη συσκευή σας και πηγαίνουν όπου τα στείλετε εσείς.', 'Η εταιρεία που φιλοξενεί τη σελίδα (Render) βλέπει τη διεύθυνση IP σας όταν την ανοίγετε, όπως σε κάθε ιστοσελίδα.'])]],
    ...(!accounts ? [] : [['Με λογαριασμό', ['Αποθηκεύουμε το email σας, τον κωδικό σας σε μορφή που δεν διαβάζεται, τα στοιχεία των ακινήτων και τα αρχεία που ανεβάζετε. Τα χρειαζόμαστε για να σας δίνουμε την υπηρεσία που ζητήσατε.', 'Τα αρχεία κρυπτογραφούνται πριν αποθηκευτούν. Η σελίδα και η βάση δεδομένων φιλοξενούνται στη Render, σε κέντρο δεδομένων στην Ευρωπαϊκή Ένωση. Η εταιρεία επεξεργάζεται τα δεδομένα για λογαριασμό μας.', 'Από τις φωτογραφίες αφαιρούνται αυτόματα η τοποθεσία και τα στοιχεία της κάμερας.']]]),
    ['Τι δεν κάνουμε', accounts ? ['Δεν πουλάμε και δεν δίνουμε τα στοιχεία σας σε τρίτους. Δεν στέλνουμε τίποτα στο Υπουργείο, στην ΑΑΔΕ ή στην Airbnb. Δεν υπάρχουν διαφημίσεις ούτε cookies παρακολούθησης. Υπάρχουν μόνο ένα cookie για να μένετε συνδεδεμένοι και ένα για τη γλώσσα.', 'Μετράμε πόσες φορές χρησιμοποιείται κάθε λειτουργία, χωρίς να ξέρουμε από ποιον.'] : ['Δεν βλέπουμε τα έγγραφά σας και δεν στέλνουμε τίποτα στο Υπουργείο, στην ΑΑΔΕ ή στην Airbnb. Δεν υπάρχουν διαφημίσεις, cookies ή μετρήσεις επισκεψιμότητας.']],
    ...(!accounts ? [] : [['Πόσο τα κρατάμε', ['Όσο έχετε λογαριασμό. Ένα αρχείο ή ακίνητο που διαγράφετε σβήνει οριστικά σε 7 ημέρες. Αν διαγράψετε τον λογαριασμό, σβήνουν όλα αμέσως.']]]),
    ['Τα δικαιώματά σας', [accounts ? 'Μπορείτε να δείτε, να διορθώσετε, να κατεβάσετε και να διαγράψετε τα στοιχεία σας μέσα από τη σελίδα. Για οτιδήποτε άλλο, γράψτε μας.' : 'Δεν κρατάμε στοιχεία σας, άρα μόνο εσείς τα βλέπετε, τα αλλάζετε και τα σβήνετε, στη συσκευή σας.', 'Μπορείτε επίσης να απευθυνθείτε στην Αρχή Προστασίας Δεδομένων Προσωπικού Χαρακτήρα (dpa.gr).']],
  ],
  terms: (c, who, accounts) => [
    ['Όροι χρήσης', [`Ισχύουν από 27 Δεκεμβρίου 2026.${who ? ` Η υπηρεσία παρέχεται από: ${who}.` : ''}${c ? ` Επικοινωνία: ${c}.` : ''}`]],
    ['Τι κάνει η σελίδα', ['Σας βοηθά να μαζέψετε και να στείλετε τα δικαιολογητικά για έλεγχο βραχυχρόνιας μίσθωσης. Δεν είναι νομική συμβουλή και δεν συνδέεται με το Υπουργείο Τουρισμού, την ΑΑΔΕ ή την Airbnb.', 'Ελέγχουμε τους κανόνες, αλλά αλλάζουν. Αν η ειδοποίησή σας ζητά κάτι διαφορετικό, ακολουθήστε την ειδοποίηση.']],
    ['Τι κάνετε εσείς', ['Εσείς ευθύνεστε για όσα δηλώνετε και για το αν τα έγγραφα είναι γνήσια και σε ισχύ. Εσείς στέλνετε τον φάκελο στην υπηρεσία και κρατάτε τα πρωτότυπα.', accounts ? 'Ανεβάζετε μόνο έγγραφα που έχετε δικαίωμα να χρησιμοποιείτε και κρατάτε τον κωδικό σας για εσάς.' : 'Χρησιμοποιείτε μόνο έγγραφα που έχετε δικαίωμα να χρησιμοποιείτε.']],
    ['Διαθεσιμότητα', ['Η υπηρεσία είναι σε δοκιμαστική λειτουργία και μπορεί να διακοπεί για λίγο. ' + (accounts ? '' : 'Ο φάκελος υπάρχει μόνο στη συσκευή σας και δεν μπορούμε να τον επαναφέρουμε. ') + 'Κρατήστε αντίγραφα των εγγράφων σας. Οι υπενθυμίσεις βοηθούν, αλλά οι προθεσμίες είναι δική σας ευθύνη.']],
    accounts ? ['Τέλος χρήσης', ['Διαγράφετε τον λογαριασμό σας όποτε θέλετε. Μπορούμε να κλείσουμε λογαριασμό που χρησιμοποιείται για παράνομο σκοπό. Ισχύει το ελληνικό δίκαιο.']] : ['Δίκαιο', ['Ισχύει το ελληνικό δίκαιο.']],
  ],
};

const en = {
  brand: 'Inspection File', other: 'Ελληνικά', home: 'Home',
  nav: { rules: 'What they check', faq: 'Questions', login: 'Log in', signup: 'Create account', account: 'Account', file: 'My file', admin: 'Admin', skip: 'Skip to content', main: 'Menu', foot: 'Information' },
  b: { save: 'Save', cancel: 'Cancel', close: 'Close', back: 'Back', retry: 'Try again', undo: 'Undo', del: 'Delete', copy: 'Copy', copied: 'Copied', edit: 'Change', yes: 'Yes', no: 'No' },
  saving: { busy: 'Saving…', done: 'Saved', failed: 'Not saved. Check your connection.' },
  loading: 'Loading…',
  days: n => many(n, 'day', 'days'),

  title: {
    home: 'Inspection File: your Airbnb inspection paperwork for Greece in one PDF',
    homeText: 'The 12 things a short-term rental inspection in Greece asks for, in one file per property. See what is missing, get a reminder before anything expires and send one PDF.',
  },

  groups: { docs: 'Documents', gear: 'Safety equipment', space: 'The space' },
  items: {
    ins: { t: 'Public liability insurance', rule: 'A policy in force for damage or accidents, from a licensed insurer.', tips: ['The property’s owner takes out the policy.', 'Check that it shows the right address and covers short-term rental.', 'You need the policy itself, not only the payment receipt.'] },
    yde: { t: 'Electrician’s declaration (ΥΔΕ)', rule: 'In force, confirming that a residual-current device is fitted.', tips: ['A licensed electrician issues it.', 'Make sure the form mentions the residual-current device (ρελέ διαρροής).', 'If you can’t find an expiry date, ask your electrician when the next check is due.'] },
    pest: { t: 'Pest and rodent control certificate', rule: 'In force, from a licensed company.', tips: ['It must cover both rodents (μυοκτονία) and insects (απεντόμωση).', 'The circular sets no duration. Go by the expiry date on your own certificate.'] },
    permit: { t: 'Building permit or legalisation', rule: 'Shows the space is legal and approved for primary use.', tips: ['Primary use means bedrooms, living rooms, kitchens and offices.', 'If you don’t have it, ask your engineer or the planning office for a copy.'] },
    ext: { t: '6 kg fire extinguishers', rule: 'One portable extinguisher per 100 m² of gross area, dry powder or water.', tips: ['At least 6 kg, rated 21A-113B-C. The label says so.', 'Take the photo so that the label can be read.'] },
    smoke: { t: 'Smoke detectors', rule: 'Stand-alone, on the ceiling, in the bedrooms and the kitchen.', tips: ['They must cover the whole area. For a large room, check the coverage the maker states.', 'Photograph each detector in its place.'] },
    exit: { t: 'Emergency light and exit sign', rule: 'At every exit.', tips: ['Photograph each exit so that both the light and the sign show.'] },
    aid: { t: 'First-aid kit', rule: 'The ten items in the circular, and a label in Greek and English.', tips: ['Tick what you have. Photograph the box closed and open.'] },
    phones: { t: 'Emergency phone list', rule: 'A list inside the property, with the local hospital and taxi.', tips: ['Fill in the two local numbers and print the ready sheet.'] },
    light: { t: 'Natural light and ventilation', rule: 'In every bedroom: windows at least 10% and openings at least 5% of its floor area.', tips: ['Windows must face a common area, an uncovered open area or an open semi-outdoor space.'] },
    height: { t: 'Ceilings at least 2.50 m', rule: 'In bedrooms, living rooms and the kitchen.', tips: ['Measure from floor to ceiling at the lowest point.'] },
    ac: { t: 'Heating and cooling', rule: 'At least in the bedrooms, fixed or portable.', tips: ['Not required in mountain areas at an altitude of 600 m or higher.', 'Where an outdoor unit isn’t allowed on the façade, the circular suggests a portable one.'] },
  },
  kit: {
    peroxide: 'Hydrogen peroxide, at least 50 cc', iodine: 'Povidone-iodine solution 10%, at least 30 ml', gauze: '5 sterile gauze pads in different sizes', plaster: 'White fabric plaster, at least 3 cm wide, 1 box',
    elastic: '1 elastic bandage', tape: '1 adhesive tape for bandages', pressure: '2 pressure bandages in different sizes', burn: '2 sachets of burn hydrogel', sting: '1 ammonia stick for stings', gloves: '4 powdered latex gloves, non-sterile', label: 'Label “ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ / FIRST AID KIT” on the box',
  },
  numbers: [['112', 'European emergency number'], ['100', 'Police'], ['199', 'Fire service'], ['166', 'Ambulance'], ['210 7793777', 'Poison centre'], ['108', 'Coast guard'], ['1056', 'National child helpline']],
  hospital: 'Nearest hospital', taxi: 'Taxi',

  st: {
    missing: 'Missing', nofile: 'File missing', nodate: 'Add the expiry date', filed: 'In the file', done: 'In place', exempt: 'Not required at this altitude',
    valid: d => `Valid until ${d}`, expired: d => `Expired ${d}`,
    soon: n => (n === 0 ? 'Expires today' : n === 1 ? 'Expires tomorrow' : `Expires in ${n} days`),
    count: (a, b) => `You have ${a}, you need ${b}`,
    kit: (a, b) => `${a} of ${b} items`,
  },

  l: {
    h1: 'Everything an Airbnb inspection in Greece asks for, in one file',
    sub: 'The Ministry of Tourism writes by email and asks for your paperwork. Collect it here in advance, see what’s missing and send one PDF.',
    go: 'Start your file', mine: 'Open your file', ex: 'See an example', free: 'You start right away, no account needed.', stays: 'No account. Your documents stay on your device.',
    cover: 'Contents', coverNote: 'Example with an invented property',
    planH: 'When the email arrives, you have at least 10 days',
    plan: [['Enter when it arrived', 'The page counts down and puts what’s missing first.'], ['Fill the gaps', 'Take photos with your phone or upload PDFs. If a document shows an expiry date, the page suggests it.'], ['Send the file', 'One PDF with every document inside, and a ready reply in Greek.']],
    rulesH: 'What they check', rulesP: 'Twelve things for each property. In force since 1 October 2025.', list: 'Print the list', guide: 'Read the guide',
    finesH: 'What a violation costs', fines: [['€5,000', 'The first time, even if only one thing is missing'], ['€10,000', 'If a violation is found again within a year'], ['€20,000', 'For each further repeat of the same violation']],
    newsH: 'What is changing', news: 'On 10 December 2026 it was reported that the Ministry is preparing a decision that would allow fines without a visit, when the documents show the violation. It hasn’t been published yet.', newsLink: 'Read the report (in Greek)',
    faqH: 'Questions',
    faq: [
      ['Is this an official site?', 'No. It’s an independent tool and isn’t connected to the Ministry of Tourism, the tax authority (AADE) or Airbnb. The information isn’t legal advice.'],
      ['Where are my documents kept?', 'Without an account, only on your device. With an account, encrypted in a database in the European Union. You can delete them whenever you like.'],
      ['What if something is missing?', 'The file shows it first. The PDF lists only what you have, so it never claims something that’s missing.'],
      ['I have several properties. Does that work?', 'Yes. You paste your list from Excel, each property gets its own tab, and you see which one needs attention.'],
      ['Do inspectors come without warning?', 'The law requires at least 10 days’ notice. The inspector must carry an official ID and a written inspection order.'],
      ['Who pays the fine?', 'The property’s manager. There is also a fine for refusing to let inspectors in.'],
    ],
    onDevice: 'Only on your device. They aren’t uploaded anywhere, not even to us. Keep a backup, because the browser may erase them. It also opens them on another device.',
    srcH: 'Where the rules come from',
    src: [['Law 5170/2025, article 3', LINKS.law, 'Standards, notice and fines (in Greek)'], ['Circular 19567/2025', LINKS.circular, 'Ministry of Tourism, 25 September 2025 (in Greek)'], ['bnbnews.gr, 10 December 2026', LINKS.news, 'The first inspections and the coming decision (in Greek)']],
    checked: d => `Rules last checked: ${d}.`,
  },

  f: {
    all: 'All properties', add: 'Property', addLong: 'Add a property', unnamed: 'New property',
    newH: 'Tell us about the property', newP: 'This works out what you need. You can change it at any time.', create: 'Create the file',
    name: 'Name', nameHint: 'Whatever you call it, such as Koukaki', ama: 'AMA number', address: 'Address', m2: 'Gross m²', beds: 'Bedrooms', high: 'It’s at an altitude of 600 m or higher', manager: 'Manager’s full name', phone: 'Phone',
    calc: (e, s) => `You need ${many(e, 'fire extinguisher', 'fire extinguishers')} and ${many(s, 'smoke detector', 'smoke detectors')}.`,
    details: 'Property details', bedsN: n => (n ? many(n, 'bedroom', 'bedrooms') : 'no bedroom'), m2N: n => `${n} m²`, noAma: 'No AMA number',
    del: 'Delete property', deleted: n => `Deleted the property “${n}”.`,
    until: 'When does it expire?', have: 'How many do you have?', inPlace: 'It’s in the property', posted: 'It’s on display in the property', bigEnough: 'I measured it and it’s fine',
    file: 'Photo or PDF', another: 'Add another', drop: 'Drop the files here', view: 'Open', fileDel: n => `Deleted the file “${n}”.`, pages: n => many(n, 'page', 'pages'), reading: 'Reading the file…', uploading: 'Uploading…', photoTip: 'A photo helps you prove it’s there.',
    guess: d => `The document shows ${d}. Is that the expiry date?`,
    note: 'Note for the inspector', noteHint: 'Optional. It goes in the PDF, so write it in Greek.', addNote: 'Add a note',
    kitAll: 'I have them all', kitLabel: 'Print the label', sheet: 'Print the sheet',
    room: 'Bedroom floor area in m²', roomOut: (a, b) => `It needs windows of at least ${a} m² that open at least ${b} m².`,
    of: n => `of ${n} ready`, all12: 'This file is complete.', left: n => (n === 1 ? '1 item left.' : `${n} items left.`), soonN: n => (n === 1 ? '1 document expires within 30 days.' : `${n} documents expire within 30 days.`),
    nextOut: (t, d) => `Next to expire: ${t}, ${d}.`, stamp: 'COMPLETE',
    noticeH: 'Received an inspection email?', noticeP: 'Enter when it arrived and the countdown starts.', noticeGo: 'Yes, it arrived', on: 'Date of the notice', due: 'Deadline, if it gives one', ref: 'Reference number', office: 'Office that sent it', more: 'Details of the notice',
    leftDays: n => (n === 0 ? 'Today' : n === 1 ? '1 day' : `${n} days`), leftTo: (n, d) => (n === 0 ? `Last day, ${d}` : `left, until ${d}`), over: d => `The deadline passed on ${d}`, overH: 'Overdue', min: 'Counted from the 10-day minimum. If the email gives another date, that one applies.',
    next: t => `Next: ${t}`, first: 'Do these first', sentOn: d => `Sent on ${d}`, noticeNew: 'New notice', noticeOff: 'Delete the notice',
    send: 'Check and send the file', remindH: 'Reminders', remindCal: 'Add the expiry dates to your calendar, with a reminder 30 and 7 days before.', remindMail: 'We email you 30 and 7 days before something expires, and on the day.', cal: 'Add to calendar', noDates: 'Enter an expiry date to get a reminder.',
    keepH: 'Don’t lose it', keepP: 'This file is only on this device, and the browser may erase it. With an account it stays saved and opens anywhere.', keep: 'Save to an account',
    copyH: 'Keep a backup', copyP: 'This file is only on this device, and the browser may erase it. With a backup you can open it again, on another device too.', copyApple: 'This browser may erase the file if you don’t open it for 7 days. With a backup you can open it again, also on another device.', copyIcon: 'The file stays only on this device. With a backup you can open it again if you change or lose the device.', copyLast: d => `Last backup: ${d}.`, copyOld: 'You have made changes since.',
    homeH: 'How to stop an iPhone erasing it', home: ['Save a backup.', 'Tap “Share” and then “Add to Home Screen”.', 'Open the page from its new icon and open the backup there.'], install: 'Install as an app', installP: 'It opens from its own icon, and without a connection.', backup: 'Save a backup', open: 'Open a backup', allCopy: 'Backup', allCopyP: 'One file with every property and its documents.',
    restoreP: (n, d) => `Found ${many(n, 'property', 'properties')}${d ? ` in a backup of ${d}` : ''}.`, restoreNew: 'Will be added', restoreOld: 'Will replace the one you have here', restoreGo: 'Open', opening: (a, b) => `Property ${a} of ${b}…`, restored: n => (n === 1 ? 'The property is open.' : `${n} properties are open.`), filesN: n => many(n, 'file', 'files'),
    manyH: 'Do you have many properties?', manyP: 'Copy the rows from Excel and paste them here. Columns: name, AMA number, address, m², bedrooms.', manyGo: n => `Add ${many(n, 'property', 'properties')}`, manyNone: 'I found no properties in this text.', manyHere: 'already here', haveH: 'Do you have a backup?', haveP: 'Open it to carry on from another device.', find: 'Find a property', findNone: 'No property matches.',
    other: 'From another property', otherP: 'Which document applies here too?', turn: 'Rotate',
    askH: 'What did they answer?', askOk: 'All in order', askFine: 'A fine', okSaid: 'Closed without a fine.', fineOn: 'When were you notified of the fine?', double: d => `If a violation is found again by ${d}, the fine doubles.`, past: 'Earlier notices', pastOn: d => `Notice of ${d}`, pastSent: d => `sent on ${d}`, pastNot: 'not marked as sent', pastOk: 'no fine', pastFine: d => (d ? `fine on ${d}` : 'a fine'),
    visit: 'If an inspector comes to the property', visitList: ['Ask for the official ID and the written inspection order. The order shows a number, a date, the inspector’s name and your details.', 'Show the documents and let them see the space. If you refuse entry, the fine is €5,000.', 'AADE staff may come along for a tax check. They need an order of their own.', 'Keep the PDF on your phone and a printed file in the property.'],
    exampleBar: 'Example with invented details. Try anything, nothing is saved.', exampleGo: 'Start your own', previewBar: 'A preview for you. What you type stays in this browser.',
    moveH: n => `You have ${many(n, 'property', 'properties')} on this device.`, move: 'Move to the account', moveNo: 'Delete from the device', moving: 'Moving…',
    tProp: 'Property', tReady: 'Ready', tNext: 'Next step', tNoticeLeft: n => `Inspection in ${many(n, 'day', 'days')}`, tNoticeOver: 'The deadline has passed', tMissing: (t, n) => (n ? `${t} and ${n} more` : t), tFine: d => `Next expiry ${d}`, tNone: 'All ready',
  },

  s: {
    h: 'The file, as you’ll send it', back: 'Back to the file',
    gaps: n => (n === 1 ? '1 item is still missing. The PDF lists only what you have.' : `${n} items are still missing. The PDF lists only what you have.`), none: 'Nothing is missing.', empty: 'Nothing is ready for the file yet.',
    pdf: 'Save PDF', making: 'Preparing the PDF…', step: (a, b) => `Document ${a} of ${b}…`, made: (n, s) => `Ready: ${many(n, 'page', 'pages')}, ${s}.`, big: 'Many mailboxes refuse attachments over 20 MB. If it won’t go, send the originals in two emails.', flat: n => `“${n}” is locked for editing, so it went in as a picture.`, skip: n => `“${n}” isn’t in the PDF. Send it separately.`, declined: 'The file wasn’t saved.', noSave: 'Files can’t be saved from here.',
    lang: 'Language of the PDF', langs: { el: 'Greek, for the inspectors', en: 'English, for you' },
    share: 'Send the PDF', shareP: 'By email or message, from your phone.',
    copy: 'To open this file again later or on another device, keep a backup too.',
    zip: 'Originals as a ZIP', zipP: 'The files as you uploaded them. Send these too if they carry a digital signature, because it can’t be checked inside the single PDF.',
    mailH: 'Your reply to the email', mailP: 'It’s in Greek, for the inspectors. Change what you like and paste it into your reply.', mailTo: 'Open in email', mailEn: 'What it says in English',
    sent: 'I sent it today', sentOk: d => `Marked as sent on ${d}.`,
    lacks: l => `Missing from the cover: ${l}.`, zipped: (n, s) => `Ready: ${many(n, 'file', 'files')}, ${s}.`,
  },

  p: {
    title: 'Inspection file for a short-term rental property', basis: 'Evidence for the standards in article 3 of Law 5170/2025 and Ministry of Tourism circular 19567/2025.',
    prop: 'Property', ama: 'Property registration number (AMA)', address: 'Address', manager: 'Manager', phone: 'Phone', size: 'Gross area', beds: 'Bedrooms', ref: 'Notice', to: 'To', made: 'Date', alt: 'Altitude', altV: '600 m or higher',
    list: 'Short-term rental inspection checklist', listP: 'What a Ministry of Tourism inspection in Greece asks for in each property.', listFor: 'Property', listOn: 'Date', kitH: 'In the first-aid kit',
    contents: 'Contents', page: 'Page', pageOf: (a, b) => `Page ${a} of ${b}`, dated: d => `of ${d}`,
    valid: d => `In force until ${d}`, filed: 'Attached', done: 'In the property', exempt: 'Not required, altitude 600 m or higher', count: (a, b) => `${a} in the property, ${b} required`, kit: 'Complete, labelled in Greek and English', light: 'Meets the minimum percentages', height: 'In every primary-use room', phones: 'List on display in the property',
    sheet: 'Τηλέφωνα έκτακτης ανάγκης', sheetEn: 'Emergency numbers', label: 'ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ', labelEn: 'FIRST AID KIT', where: 'Βρίσκεστε εδώ / You are here',
    numbersEn: ['European emergency number', 'Police', 'Fire service', 'Ambulance', 'Poison centre', 'Coast guard', 'National child helpline'], hospitalEn: 'Nearest hospital', taxiEn: 'Taxi',
  },

  letter: {
    subject: ama => `Reply to inspection notice${ama ? `, AMA ${ama}` : ''}`,
    to: o => `To: ${o}`, hello: 'Good afternoon,', intro: (d, ref) => (d ? `In reply to your notice of ${d}${ref ? ` (ref. ${ref})` : ''}, I am sending you the file for the short-term rental property below.` : 'I am sending you the file for the short-term rental property below.'),
    ama: 'AMA', address: 'Address', list: 'The file contains:', bye: 'Please confirm that you have received it. I am available for anything you may need.', sign: 'Kind regards,', name: '[Full name]',
  },

  a: {
    up: 'Create an account', upP: 'Your file stays saved and opens on any device.', in: 'Log in', email: 'Email', pass: 'Password', passHint: 'At least 10 characters', show: 'Show', hide: 'Hide',
    upGo: 'Create account', inGo: 'Log in', have: 'Already have an account?', no: 'No account yet?', forgot: 'Forgot your password?',
    agree: ['By creating an account you accept the ', 'terms of use', '. See also the ', 'privacy policy', '.'], carry: n => `The ${n} properties on this device will move to it.`, carry1: 'The property you made on this device will move to it.',
    forgotH: 'New password', forgotP: 'Enter your email and we’ll send you a link.', forgotGo: 'Send me a link', forgotOk: 'If there’s an account with that email, we’ve sent a link. It works for one hour.', forgotOff: c => `Emails aren’t switched on yet.${c ? ` Write to ${c} and we’ll send you a link.` : ''}`,
    resetH: 'Choose a new password', resetGo: 'Change password', verifyOk: 'Your email is confirmed.',
  },
  u: {
    h: 'Account', mailH: 'Email reminders', mailOn: 'Email me before something expires', mailOff: 'Emails aren’t switched on yet. Add the expiry dates to your calendar.', verify: e => `First confirm ${e}. We’ve sent you a link.`, again: 'Send it again', againOk: 'Sent.',
    calH: 'Your calendar', calP: 'Add this address to Google Calendar, Outlook or Apple Calendar. The expiry dates update by themselves. Don’t share it.',
    passH: 'Change password', passNow: 'Current password', passNew: 'New password', passGo: 'Change password', passOk: 'Password changed. Your other devices were logged out.',
    out: 'Log out', delH: 'Delete account', delP: 'All properties and documents are deleted at once. This can’t be undone.', delGo: 'Delete account', delPass: 'Enter your password to confirm', delOk: 'The account was deleted.',
  },
  ad: { h: 'Admin', p: 'Numbers only. Users’ documents can’t be seen from here.', users: 'Accounts', props: 'Properties', files: 'Files', space: 'Space used', full: 'Complete files', uses: 'Use, last 30 days', what: { visit: 'Visits', example: 'Opened the example', start: 'Started a file', signup: 'Accounts', pdf: 'Saved a PDF', zip: 'Saved a ZIP', letter: 'Copied the reply', notice: 'Entered a notice' }, email: 'Email', since: 'Since', seen: 'Last seen', link: 'New password link', linkOk: 'Works for 24 hours. Send it only to that user.' },

  g: {
    title: 'Airbnb inspection in Greece: the 12 requirements in detail', text: 'What a short-term rental in Greece must have: insurance, an electrician’s declaration, fire extinguishers, smoke detectors, a first-aid kit and the rest, one by one. With the fines and the sources.',
    h1: 'What your property needs for the inspection', intro: 'Since 1 October 2025, Law 5170/2025 and the Ministry of Tourism’s circular ask for twelve things from every short-term rental property. Here they are one by one, with what helps you get them.',
    contents: 'In this guide', how: 'How an inspection works', kit: 'The box holds:', numbers: 'The list shows:', local: 'And the numbers of your local hospital and taxis.', note: 'This information isn’t legal advice.', cta: 'Make a file for each property. It shows what you’re missing and makes one PDF for your reply.',
  },
  foot: { guide: 'Guide', privacy: 'Privacy', terms: 'Terms of use', contact: 'Contact', free: 'An independent tool, not connected to the Ministry of Tourism, AADE or Airbnb.' },
  lost: { h: 'Page not found', p: 'The link may have changed.', go: 'Go to the start page' },

  err: {
    any: 'Something went wrong. Try again.', net: 'There’s no connection. Try again.', email: 'Enter a valid email address.', short: 'The password needs at least 10 characters.', taken: 'There’s already an account with that email. Log in.', wrong: 'Wrong email or password.', pass: 'That password isn’t right.', slow: 'Too many attempts. Try again in a few minutes.', link: 'This link has expired or was already used. Ask for a new one.', auth: 'Log in again to continue.',
    big: 'The file is over 10 MB. Upload a smaller one.', type: 'This type of file can’t be opened. Upload a PDF, JPG or PNG.', locked: 'This PDF asks for a password. Save it without one and upload it again.', broken: 'The file won’t open. It may be damaged.', many: 'You’ve reached the limit of 60 files for this property.', space: 'Your account is full. Delete an old file first.', full: 'The site is out of space. Try again tomorrow.', props: 'You’ve reached the limit of properties.', device: 'There’s no space on this device for the file.', backup: 'This file isn’t a backup of the inspection file, or it’s damaged.', newer: 'This backup was made with a newer version. Reload the page and try again.',
  },

  mail: {
    hi: 'Hello,', bye: 'Inspection File', verifyS: 'Confirm your email', verify: 'Open the link so that we can remind you before a document expires.', verifyGo: 'Confirm email', resetS: 'Link for a new password', reset: 'Someone asked for a new password for your account. The link works for one hour. If it wasn’t you, ignore this email.', resetGo: 'Choose a new password',
    dueS: n => (n === 1 ? 'One document needs renewing' : `${n} documents need renewing`), noticeS: n => (n < 0 ? 'The inspection deadline has passed' : n === 0 ? 'The inspection deadline is today' : `Inspection: ${n === 1 ? '1 day' : `${n} days`} left`), due: 'This is running out:', noticeP: (p, d) => `${p}: the deadline for the file is ${d}, and you haven’t marked it as sent.`, go: 'Open the file', off: 'Turn these emails off on your account page.',
  },
  ics: { ends: (t, p) => `Expires: ${t}, ${p}`, due: p => `Inspection deadline, ${p}`, name: 'Inspection File' },

  privacy: (c, who, accounts) => [
    ['Privacy', [`In force from 27 December 2026.${who ? ` Data controller: ${who}.` : ''}${c ? ` Contact: ${c}.` : ''}`]],
    [accounts ? 'Without an account' : 'Your details', ['What you type and add stays in your device’s browser. It isn’t sent to us. It’s gone if you clear the browser’s data, and some browsers erase it by themselves if you stay away for a while.', ...(accounts ? [] : ['The location and camera details are removed from photos automatically. The PDF and the backup are made on your device and go only where you send them.', 'The company that hosts the site (Render) sees your IP address when you open it, as with any website.'])]],
    ...(!accounts ? [] : [['With an account', ['We store your email, your password in a form that can’t be read, the details of your properties and the files you upload. We need them to provide the service you asked for.', 'Files are encrypted before they’re stored. The site and its database run at Render, in a data centre in the European Union. The company processes the data on our behalf.', 'The location and camera details are removed from photos automatically.']]]),
    ['What we don’t do', accounts ? ['We don’t sell your details or pass them to others. We send nothing to the Ministry, AADE or Airbnb. There are no ads or tracking cookies. There is only one cookie that keeps you logged in and one for the language.', 'We count how many times each feature is used, without knowing by whom.'] : ['We don’t see your documents, and we send nothing to the Ministry, AADE or Airbnb. There are no ads, cookies or visitor statistics.']],
    ...(!accounts ? [] : [['How long we keep it', ['As long as you have an account. A file or property you delete is erased for good after 7 days. If you delete the account, everything is erased at once.']]]),
    ['Your rights', [accounts ? 'You can see, correct, download and delete your details on the site. For anything else, write to us.' : 'We hold no details about you, so only you see, change and erase them, on your device.', 'You can also contact the Hellenic Data Protection Authority (dpa.gr).']],
  ],
  terms: (c, who, accounts) => [
    ['Terms of use', [`In force from 27 December 2026.${who ? ` The service is provided by: ${who}.` : ''}${c ? ` Contact: ${c}.` : ''}`]],
    ['What the site does', ['It helps you collect and send the paperwork for a short-term rental inspection. It isn’t legal advice and isn’t connected to the Ministry of Tourism, AADE or Airbnb.', 'We check the rules, but they change. If your notice asks for something different, follow the notice.']],
    ['What you do', ['You are responsible for what you declare and for whether the documents are genuine and in force. You send the file to the authority and keep the originals.', accounts ? 'Upload only documents you have the right to use, and keep your password to yourself.' : 'Use only documents you have the right to use.']],
    ['Availability', ['The service is in a trial phase and may stop for short periods. ' + (accounts ? '' : 'Your file exists only on your device, and we can’t bring it back. ') + 'Keep copies of your documents. Reminders help, but the deadlines are your responsibility.']],
    accounts ? ['Ending use', ['You can delete your account at any time. We may close an account used for an unlawful purpose. Greek law applies.']] : ['Law', ['Greek law applies.']],
  ],
};

export const TEXT = { el, en };

export const showDate = (s, lang, month = 'short') => new Date(s + 'T12:00').toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month, year: 'numeric' });
export const showSize = (bytes, lang) => {
  const mb = bytes / 1048576, f = (n, d) => n.toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB', { maximumFractionDigits: d });
  return mb >= 1 ? `${f(mb, 1)} MB` : `${f(Math.max(1, bytes / 1024), 0)} KB`;
};

/** One status as words, for the lists on screen. */
export function sayStatus(s, lang) {
  const t = TEXT[lang].st;
  if (s.code === 'valid' || s.code === 'expired') return t[s.code](showDate(s.date, lang));
  if (s.code === 'soon') return t.soon(s.days);
  if (s.code === 'count' || s.code === 'kit') return t[s.code](s.have, s.need);
  return t[s.code];
}

/** One status as words, for the PDF and the reply. Only called for what is in place. */
export function sayProof(key, s, lang) {
  const p = TEXT[lang].p;
  if (s.date) return p.valid(showDate(s.date, lang, 'long'));
  if (s.code === 'count') return p.count(s.have, s.need);
  if (s.code === 'exempt' || s.code === 'filed') return p[s.code];
  return { aid: p.kit, light: p.light, height: p.height, phones: p.phones }[key] || p.done;
}

/** Greek letters to Latin ones, for file names that every mailbox accepts. */
export function latin(s) {
  const pairs = { ου: 'ou', αυ: 'av', ευ: 'ev', μπ: 'b', ντ: 'nt', γκ: 'gk', γγ: 'ng', τσ: 'ts', τζ: 'tz', θ: 'th', χ: 'ch', ψ: 'ps' }, one = Object.fromEntries([...'αβγδεζηικλμνξοπρστυφω'].map((c, i) => [c, [...'avgdeziiklmnxoprstyfo'][i]]));
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ').replace(/ου|αυ|ευ|μπ|ντ|γκ|γγ|τσ|τζ|θ|χ|ψ/g, m => pairs[m]).replace(/[α-ω]/g, c => one[c] || c).replace(/[^a-z0-9.]+/g, '-').replace(/^[-.]+|[-.]+$/g, '') || 'arxeio';
}
