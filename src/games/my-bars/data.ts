import { HelpStep } from '../../components/help/HelpModal';
import {
  BarPersonRole,
  EnergyActivityDef,
  EnergyBarDimension,
  RelationshipActionDef,
  SleepCheckInOption,
} from '../../types';

export const BARS_SHARED_REFLECTION_LINE =
  'Οι μπάρες είναι ένα εργαλείο σκέψης, όχι μέτρηση της πραγματικότητας.';

export const RELATIONSHIP_CONTRIBUTION_LINE =
  'Αυτή η μπάρα δείχνει τι κάνεις εσύ, όχι τι νιώθει ο άλλος.';

export const ENERGY_ESTIMATES_DISCLAIMER =
  'Οι αριθμοί είναι εκτιμήσεις για το παιχνίδι, όχι επιστημονικές μετρήσεις. Ο ύπνος και η ξεκούραση πραγματικά μετράνε, αλλά τα νούμερα εδώ είναι παράδειγμα.';

export const WHAT_IF_ESTIMATE_NOTE =
  'Η προσομοίωση είναι εκτίμηση. Στη ζωή οι άνθρωποι αντιδρούν διαφορετικά.';

export const WHAT_IF_NO_MATCH_TEXT =
  'Δεν έχω ακόμα αυτή την ενέργεια στη λίστα.';

export const BAR_PERSON_ROLES: BarPersonRole[] = [
  'Μαμά',
  'Μπαμπάς',
  'Αδερφός/Αδερφή',
  'Φίλη',
  'Άλλος',
];

export const RELATIONSHIP_ACTIONS: RelationshipActionDef[] = [
  // Covey's 6 main deposits
  {
    id: 'R1',
    title: 'Άκουσα χωρίς να διακόψω',
    points: 10,
    why: 'Όταν ακούς πρώτα, ο άλλος νιώθει ότι τον καταλαβαίνεις.',
    group: 'covey_primary',
    keywords: ['ακουσα', 'ακουω', 'διακοψω', 'ακροαση', 'καταλαβαινω', 'συζητηση', 'μιλησαμε'],
  },
  {
    id: 'R3',
    title: 'Κράτησα μια υπόσχεση που είχα δώσει',
    points: 10,
    why: 'Η συνέπεια χτίζει εμπιστοσύνη.',
    group: 'covey_primary',
    keywords: ['κρατησα', 'υποσχεση', 'συνεπεια', 'λογο', 'συμφωνια', 'εμπιστοσυνη'],
  },
  {
    id: 'R4',
    title: 'Ζήτησα ειλικρινά συγγνώμη',
    points: 10,
    why: 'Η συγγνώμη χωρίς δικαιολογίες διορθώνει τη ζημιά.',
    group: 'covey_primary',
    keywords: ['ζητησα', 'συγγνωμη', 'συγνωμη', 'λαθος', 'ειλικρινα', 'ζημια'],
  },
  {
    id: 'R7',
    title: 'Είπα την αλήθεια για κάτι δύσκολο, με ευγένεια',
    points: 8,
    why: 'Η ειλικρίνεια με σεβασμό χτίζει εμπιστοσύνη.',
    group: 'covey_primary',
    keywords: ['ειπα', 'αληθεια', 'δυσκολο', 'ευγενεια', 'ειλικρινεια', 'ειλικρινης', 'σεβασμος'],
  },
  {
    id: 'R8',
    title: 'Ξεκαθάρισα τι περιμένουμε ο ένας από τον άλλον',
    points: 6,
    why: 'Όταν οι προσδοκίες είναι ξεκάθαρες, γίνονται λιγότερες παρεξηγήσεις.',
    group: 'covey_primary',
    keywords: ['ξεκαθαρισα', 'προσδοκιες', 'περιμενουμε', 'παρεξηγησεις', 'συμφωνησαμε', 'ορια'],
  },
  {
    id: 'R9',
    title: 'Έκανα ένα μικρό καλό (μήνυμα, χειρονομία)',
    points: 4,
    why: 'Τα μικρά πράγματα είναι τα μεγάλα.',
    group: 'covey_primary',
    keywords: ['μικρο', 'καλο', 'μηνυμα', 'χειρονομια', 'δωρο', 'εκπληξη', 'σκεφτηκα'],
  },
  // Other positive deposits
  {
    id: 'R2',
    title: 'Είπα ευχαριστώ για κάτι συγκεκριμένο',
    points: 6,
    why: 'Οι μικρές λεπτομέρειες μετράνε.',
    group: 'deposit',
    keywords: ['ευχαριστω', 'ευγνωμοσυνη', 'εκτιμηση', 'λεπτομερειες'],
  },
  {
    id: 'R5',
    title: 'Πρόσφερα βοήθεια χωρίς να μου το ζητήσουν',
    points: 8,
    why: 'Μια μικρή πράξη δείχνει φροντίδα.',
    group: 'deposit',
    keywords: ['προσφερα', 'βοηθεια', 'βοηθησα', 'φροντιδα', 'πραξη', 'δουλειες'],
  },
  {
    id: 'R6',
    title: 'Πέρασα ποιοτικό χρόνο χωρίς κινητό',
    points: 8,
    why: 'Η προσοχή είναι ένα δώρο.',
    group: 'deposit',
    keywords: ['ποιοτικο', 'χρονο', 'χωρισ', 'κινητο', 'παρεα', 'μαζι', 'βγηκαμε', 'προσοχη'],
  },
  {
    id: 'R10',
    title: 'Διόρθωσα ένα λάθος μου',
    points: 8,
    why: 'Η ευθύνη αποκαθιστά.',
    group: 'deposit',
    keywords: ['διορθωσα', 'λαθος', 'ευθυνη', 'επανορθωση'],
  },
  // Withdrawals
  {
    id: 'R11',
    title: 'Ακύρωσα την τελευταία στιγμή',
    points: -8,
    why: 'Οι αλλαγές της τελευταίας στιγμής κοστίζουν εμπιστοσύνη.',
    group: 'withdrawal',
    keywords: ['ακυρωσα', 'τελευταια', 'στιγμη', 'ραντεβου', 'εξοδος'],
  },
  {
    id: 'R12',
    title: 'Δεν κράτησα μια υπόσχεση',
    points: -10,
    why: 'Μια ξεχασμένη υπόσχεση μετράει.',
    group: 'withdrawal',
    keywords: ['δεν κρατησα', 'ξεχασα', 'υποσχεση', 'εστησα'],
  },
  {
    id: 'R13',
    title: 'Χρησιμοποίησα το κινητό ενώ μου μιλούσε',
    points: -6,
    why: 'Η απουσία προσοχής φαίνεται.',
    group: 'withdrawal',
    keywords: ['κινητο', 'οθονη', 'μιλουσε', 'αδιαφορια', 'εγραφα', 'scroll'],
  },
  {
    id: 'R14',
    title: 'Φώναξα ή είπα κάτι προσβλητικό',
    points: -12,
    why: 'Οι λέξεις μένουν.',
    group: 'withdrawal',
    keywords: ['φωναξα', 'προσβλητικο', 'καβγας', 'τσακωθηκα', 'θυμωσα', 'ασχημα'],
  },
  {
    id: 'R15',
    title: 'Έκρυψα κάτι σημαντικό ή είπα ψέμα',
    points: -12,
    why: 'Το ψέμα χαλάει την εμπιστοσύνη, ακόμη κι όταν δεν φαίνεται αμέσως.',
    group: 'withdrawal',
    keywords: ['εκρυψα', 'ψεμα', 'εξαπατησα', 'δεν ειπα', 'κρυψω'],
  },
  {
    id: 'R16',
    title: "Μίλησα άσχημα γι' αυτό το πρόσωπο πίσω από την πλάτη του",
    points: -10,
    why: 'Όσα λέγονται πίσω από την πλάτη συνήθως επιστρέφουν.',
    group: 'withdrawal',
    keywords: ['πισω', 'πλατη', 'κουτσομπολιο', 'μιλησα ασχημα', 'κατηγορησα'],
  },
  {
    id: 'R17',
    title: 'Αγνόησα ένα μήνυμα',
    points: -4,
    why: 'Η σιωπή μπορεί να ακουστεί ως αδιαφορία.',
    group: 'withdrawal',
    keywords: ['αγνοησα', 'μηνυμα', 'διαβασμα', 'seen', 'δεν απαντησα', 'σιωπη'],
  },
  {
    id: 'R18',
    title: 'Έδωσα δικαιολογία αντί να παραδεχτώ το λάθος μου',
    points: -6,
    why: 'Η δικαιολογία μακραίνει το πρόβλημα.',
    group: 'withdrawal',
    keywords: ['δικαιολογια', 'δικαιολογηθηκα', 'δεν φταιω', 'παραδεχτω'],
  },
];

export const ENERGY_DIMENSION_LABELS: Record<
  EnergyBarDimension,
  { label: string; subtitle: string; color: string; bgLight: string }
> = {
  body: {
    label: 'Σώμα',
    subtitle: 'Ύπνος, κίνηση, φαγητό',
    color: '#0D9488',
    bgLight: '#F0FDFA',
  },
  mind: {
    label: 'Νους',
    subtitle: 'Συγκέντρωση, διάλειμμα, μάθηση',
    color: '#2563EB',
    bgLight: '#EFF6FF',
  },
  emotion: {
    label: 'Συναισθήματα',
    subtitle: 'Καλές στιγμές, επαφή, ηρεμία',
    color: '#E05A47',
    bgLight: '#FFF5F3',
  },
  meaning: {
    label: 'Νόημα',
    subtitle: 'Χόμπι, αξίες, προσφορά',
    color: '#D97706',
    bgLight: '#FFFBEB',
  },
};

export const ENERGY_ACTIVITIES: EnergyActivityDef[] = [
  {
    id: 'E1',
    title: 'Ύπνος 8+ ώρες (πρωινό check-in)',
    deltas: { body: 10, mind: 10, emotion: 5, meaning: 0 },
    why: 'Ο ύπνος φορτίζει.',
    isSleepOption: true,
    keywords: ['υπνος', 'κοιμηθηκα', '8 ωρες', 'ξεκουραση', 'ξυπνησα'],
  },
  {
    id: 'E2',
    title: 'Ύπνος 6-7 ώρες',
    deltas: { body: 0, mind: 0, emotion: 0, meaning: 0 },
    why: 'Μέτριο ξεκίνημα.',
    isSleepOption: true,
    keywords: ['υπνος', 'κοιμηθηκα', '6 ωρες', '7 ωρες', 'μετριο'],
  },
  {
    id: 'E3',
    title: 'Ύπνος κάτω από 6 ώρες',
    deltas: { body: -15, mind: -10, emotion: -8, meaning: 0 },
    why: 'Λίγος ύπνος στερεί ενέργεια.',
    isSleepOption: true,
    keywords: ['υπνος', 'κοιμηθηκα', 'λιγο', 'νυστα', 'αυπνη', 'κουραση'],
  },
  {
    id: 'E4',
    title: 'Διάβασμα 45 λεπτά με διάλειμμα 10',
    deltas: { body: -2, mind: -8, emotion: 0, meaning: 4 },
    why: 'Η εργασία με διαλείμματα εξαντλεί λιγότερο.',
    keywords: ['διαβασμα', 'διαλειμμα', '45', 'μαθηματα', 'σχολειο', 'διαβασα'],
  },
  {
    id: 'E5',
    title: 'Διάβασμα 3+ ώρες χωρίς διάλειμμα',
    deltas: { body: -8, mind: -25, emotion: -8, meaning: 0 },
    why: 'Χωρίς διάλειμμα, ο νους κουράζεται.',
    keywords: ['διαβασμα', 'χωρισ διαλειμμα', 'ωρες', 'διαβασα', 'συνεχομενα', 'κουραστηκα'],
  },
  {
    id: 'E6',
    title: 'Βόλτα ή άθλημα 30 λεπτά',
    deltas: { body: 10, mind: 5, emotion: 6, meaning: 2 },
    why: 'Η κίνηση δίνει ενέργεια.',
    keywords: ['βολτα', 'αθλημα', 'γυμναστικη', 'περπατημα', 'τρεξιμο', 'χορος', 'κινηση', 'ασκηση'],
  },
  {
    id: 'E7',
    title: 'Χρόνος με φίλες που περνάω καλά',
    deltas: { body: 0, mind: -2, emotion: 12, meaning: 4 },
    why: 'Οι καλές στιγμές με άλλους τροφοδοτούν.',
    keywords: ['φιλες', 'φιλοι', 'παρεα', 'γελιο', 'καφε', 'εξοδος', 'περναω καλα'],
  },
  {
    id: 'E8',
    title: 'Scroll στο κινητό 2 ώρες συνεχόμενα',
    deltas: { body: -2, mind: -6, emotion: -2, meaning: -3 },
    why: 'Μια μεγάλη συνεχόμενη ώρα οθόνης μπορεί να αφήσει κούραση.',
    keywords: ['scroll', 'σκρολ', 'κινητο', 'tiktok', 'instagram', 'οθονη', 'social', 'βιντεο'],
  },
  {
    id: 'E9',
    title: 'Διάλειμμα 20 λεπτών (μουσική, ξάπλα)',
    deltas: { body: 2, mind: 6, emotion: 5, meaning: 0 },
    why: 'Μικρές παύσεις ξαναγεμίζουν.',
    keywords: ['διαλειμμα', 'μουσικη', 'ξαπλα', 'ξεκουραση', 'παυση', 'χαλαρωση'],
  },
  {
    id: 'E10',
    title: 'Αναπνοή 3 λεπτά (State Breaker)',
    deltas: { body: 2, mind: 3, emotion: 6, meaning: 0 },
    why: 'Η ήρεμη αναπνοή βοηθά να χαλαρώσεις.',
    keywords: ['αναπνοη', 'αναπνοες', 'ηρεμια', 'αγχος', 'χαλαρωσω', 'state breaker'],
  },
  {
    id: 'E11',
    title: 'Κάτι που αγαπώ (χόμπι, δημιουργία)',
    deltas: { body: 0, mind: 3, emotion: 8, meaning: 12 },
    why: 'Ό,τι αγαπώ δίνει νόημα.',
    keywords: ['χομπι', 'δημιουργια', 'ζωγραφικη', 'γραφω', 'διαβαζω', 'κιθαρα', 'αγαπω'],
  },
  {
    id: 'E12',
    title: 'Βοήθησα κάποιον',
    deltas: { body: 0, mind: 0, emotion: 5, meaning: 10 },
    why: 'Η βοήθεια προς άλλους δίνει νόημα.',
    keywords: ['βοηθησα', 'βοηθεια', 'προσφορα', 'καποιον', 'φροντιδα'],
  },
  {
    id: 'E13',
    title: 'Ξενύχτι (πέρασε τα μεσάνυχτα)',
    deltas: { body: -12, mind: -10, emotion: -5, meaning: 0 },
    why: 'Το ξενύχτι κοστίζει την επόμενη μέρα.',
    keywords: ['ξενυχτι', 'μεσανυχτα', 'αργα', 'ξυπνια', 'κοιμηθηκα αργα'],
  },
  {
    id: 'E14',
    title: 'Κανονικό γεύμα και νερό',
    deltas: { body: 6, mind: 3, emotion: 2, meaning: 0 },
    why: 'Το σώμα θέλει καύσιμο.',
    keywords: ['γευμα', 'φαγητο', 'νερο', 'πρωινο', 'μεσημεριανο', 'εφαγα', 'ηπια'],
  },
  {
    id: 'E15',
    title: 'Έκανα σχέδιο εβδομάδας',
    deltas: { body: 0, mind: 5, emotion: 3, meaning: 4 },
    why: 'Ένα σχέδιο μειώνει το χάος.',
    keywords: ['σχεδιο', 'εβδομαδας', 'προγραμμα', 'οργανωση', 'λίστα', 'προτεραιοτητες'],
  },
  {
    id: 'E16',
    title: 'Έμαθα κάτι που με ενδιαφέρει',
    deltas: { body: 0, mind: 4, emotion: 3, meaning: 8 },
    why: 'Η περιέργεια τροφοδοτεί.',
    keywords: ['εμαθα', 'μαθηση', 'ενδιαφερει', 'περιεργεια', 'βιντεο', 'βιβλιο'],
  },
];

export const SLEEP_OPTIONS: Array<{
  id: Exclude<SleepCheckInOption, ''>;
  label: string;
  activity: EnergyActivityDef;
}> = [
  {
    id: '8plus',
    label: '8 ώρες ή περισσότερο',
    activity: ENERGY_ACTIVITIES[0], // E1
  },
  {
    id: '6to7',
    label: '6-7 ώρες',
    activity: ENERGY_ACTIVITIES[1], // E2
  },
  {
    id: 'under6',
    label: 'Λιγότερο από 6',
    activity: ENERGY_ACTIVITIES[2], // E3
  },
];

export const PRESENCE_QUIZ_OPTIONS = [
  { id: 'present', label: 'Παρούσα (+0)', delta: 0 },
  { id: 'half', label: 'Μισή (-2)', delta: -2 },
  { id: 'phone', label: 'Στο κινητό (-4)', delta: -4 },
] as const;

export const FEELING_QUIZ_OPTIONS = ['Καλά', 'Μέτρια', 'Άσχημα'] as const;

// Greek text normalization for What-If Simulator matching
export function normalizeGreekText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ς/g, 'σ')
    .replace(/[^a-zα-ω0-9\s+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type LibraryMatch =
  | { kind: 'relationship'; item: RelationshipActionDef; score: number }
  | { kind: 'energy'; item: EnergyActivityDef; score: number };

export function searchFixedBarLibrary(rawQuery: string): LibraryMatch[] {
  const normQuery = normalizeGreekText(rawQuery);
  if (!normQuery) return [];
  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const matches: LibraryMatch[] = [];

  for (const r of RELATIONSHIP_ACTIONS) {
    const titleNorm = normalizeGreekText(r.title);
    const whyNorm = normalizeGreekText(r.why);
    const kwNorm = r.keywords.map(normalizeGreekText);
    let score = 0;

    if (titleNorm.includes(normQuery)) score += 6;
    for (const token of tokens) {
      if (titleNorm.includes(token)) score += 3;
      if (kwNorm.some((k) => k.includes(token) || token.includes(k))) score += 2.5;
      if (whyNorm.includes(token)) score += 1;
    }
    if (score >= 2) {
      matches.push({ kind: 'relationship', item: r, score });
    }
  }

  for (const e of ENERGY_ACTIVITIES) {
    const titleNorm = normalizeGreekText(e.title);
    const whyNorm = normalizeGreekText(e.why);
    const kwNorm = e.keywords.map(normalizeGreekText);
    let score = 0;

    if (titleNorm.includes(normQuery)) score += 6;
    for (const token of tokens) {
      if (titleNorm.includes(token)) score += 3;
      if (kwNorm.some((k) => k.includes(token) || token.includes(k))) score += 2.5;
      if (whyNorm.includes(token)) score += 1;
    }
    if (score >= 2) {
      matches.push({ kind: 'energy', item: e, score });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 3);
}

// Date & ISO week utilities
export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLast7DateKeys(today: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(getTodayDateKey(d));
  }
  return keys;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatShortGreekDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

// Help Cards (3 steps + 1 example each)
export const RELATIONSHIP_ACCOUNTS_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Ο λογαριασμός των σχέσεων',
  steps: [
    {
      title: 'Πρόσθεσε τα άτομα που θες',
      description:
        'Μπορείς να φτιάξεις NPC χαρακτήρες (π.χ. Μαμά, Φίλη) ή να φέρεις τις φίλες από τα προηγούμενα παιχνίδια. Όλα μένουν ιδιωτικά.',
    },
    {
      title: 'Κατέγραψε τι έκανες εσύ',
      description:
        'Διάλεξε μια πράξη από τη λίστα ή κάνε το γρήγορο mini κουίζ 3 ερωτήσεων μετά από μια συζήτηση. Η μπάρα δείχνει μόνο τις δικές σου κινήσεις.',
    },
    {
      title: 'Παρατήρησε την πορεία',
      description:
        'Δες τη «Συνολική πρόοδο» των 8 εβδομάδων σου. Δεν υπάρχουν «κακές» μπάρες — μόνο αφορμές για σκέψη.',
    },
  ],
  exampleText:
    'Παράδειγμα: Μετά από μια κουβέντα με τη μαμά σου όπου την άκουσες χωρίς διακοπή (+10), καταγράφεις την κίνηση και βλέπεις πώς γεμίζει σιγά σιγά η μπάρα.',
};

export const ENERGY_BARS_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Οι μπάρες ενέργειας',
  steps: [
    {
      title: 'Κάνε πρωινό check-in ύπνου',
      description:
        'Κάθε μέρα οι 4 μπάρες (Σώμα, Νους, Συναισθήματα, Νόημα) ξεκινούν από το 70 και προσαρμόζονται ανάλογα με τον ύπνο σου.',
    },
    {
      title: 'Πρόσθεσε όσα έκανες μέσα στη μέρα',
      description:
        'Διάβασε ένα κεφάλαιο, πήγαινε μια βόλτα ή χαλάρωσε 20 λεπτά — κάθε καταγραφή σού δίνει +5 XP.',
    },
    {
      title: 'Κλείσε τη μέρα με ηρεμία',
      description:
        'Στο τέλος της ημέρας διάλεξε ποια μπάρα θέλεις να φροντίσεις αύριο — χωρίς καμία κριτική για τους αριθμούς.',
    },
  ],
  exampleText:
    'Παράδειγμα: Αν διάβασες 3+ ώρες χωρίς διάλειμμα (-25 στον Νου), μια βόλτα 30 λεπτών ή λίγη μουσική σού δείχνει τι βοηθά να ανακτήσεις ρυθμό.',
};

export const BARS_DASHBOARD_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Όλες οι μπάρες μαζί',
  steps: [
    {
      title: 'Δες όλη την εικόνα ήρεμα',
      description:
        'Σε μία οθόνη βλέπεις τη συνολική σου πορεία στις σχέσεις, τα NPC πρόσωπά σου και τις 4 σημερινές μπάρες ενέργειας.',
    },
    {
      title: 'Θυμήσου τις τελευταίες σου κινήσεις',
      description:
        'Κάτω κάτω εμφανίζονται οι 5 πιο πρόσφατες καταγραφές σου, μαζί με τον μέσο όρο ενέργειας των τελευταίων 7 ημερών.',
    },
    {
      title: 'Δοκίμασε ένα σενάριο',
      description:
        'Αν θες να δεις τι θα άλλαζε μια επόμενη κίνηση, πάτησε το κουμπί «Τι θα γινόταν αν;».',
    },
  ],
  exampleText:
    'Παράδειγμα: Βλέπεις ότι το Σώμα είναι λίγο πεσμένο σήμερα και ταυτόχρονα έχεις αφήσει καιρό να μιλήσεις στη φίλη σου — έτσι διαλέγεις μία μικρή φροντίδα.',
};

export const WHAT_IF_SIMULATOR_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Τι θα γινόταν αν;',
  steps: [
    {
      title: 'Αναζήτησε ή διάλεξε μια ενέργεια',
      description:
        'Γράψε με δικά σου λόγια (η αναζήτηση ΔΕΝ αποθηκεύεται) ή διάλεξε κατευθείαν από τη σταθερή λίστα.',
    },
    {
      title: 'Δες την «Εκτίμηση» πριν αποφασίσεις',
      description:
        'Οι αχνές μπάρες σού δείχνουν κατά προσέγγιση τι μπορεί να αλλάξει και γιατί. Οι πραγματικές μπάρες δεν αλλάζουν ακόμη.',
    },
    {
      title: 'Αποφάσισε το επόμενο βήμα',
      description:
        'Πάτησε «Το έκανα» για να καταγραφεί, «Θα το κάνω αργότερα» για να μπει στη λίστα σου ή «Δεν θα το κάνω» για να το αφήσεις.',
    },
  ],
  exampleText:
    'Παράδειγμα: Γράφεις «συγγνώμη» → βλέπεις την εκτίμηση (+10) για τη σχέση με τη φίλη σου και διαλέγεις «Θα το κάνω αργότερα».',
};
