import { HelpStep } from '../../components/help/HelpModal';
import { SituationFeeling, SituationFrequency } from '../../types';

export interface ValueItem {
  id: string;
  name: string;
  definition: string;
}

export interface SituationItem {
  id: number;
  text: string;
  linkedValueIds: string[];
}

export const ALL_VALUES: ValueItem[] = [
  { id: 'honesty', name: 'Ειλικρίνεια', definition: 'λέω την αλήθεια, ακόμη κι όταν είναι δύσκολο.' },
  { id: 'trust', name: 'Εμπιστοσύνη', definition: 'μπορώ να βασιστώ σε κάποιον και εκείνος σε μένα.' },
  { id: 'respect', name: 'Σεβασμός', definition: 'δείχνω ότι ο άλλος μετράει, ακόμη κι όταν διαφωνούμε.' },
  { id: 'support', name: 'Στήριξη', definition: 'είμαι εκεί όταν με χρειάζονται.' },
  { id: 'fun', name: 'Διασκέδαση', definition: 'γελάμε και περνάμε καλά μαζί.' },
  { id: 'ambition', name: 'Φιλοδοξία', definition: 'θέλω να πετύχω κάτι μεγάλο.' },
  { id: 'consistency', name: 'Συνέπεια', definition: 'κάνω αυτό που είπα ότι θα κάνω.' },
  { id: 'kindness', name: 'Καλοσύνη', definition: 'φέρομαι με φροντίδα στους άλλους.' },
  { id: 'courage', name: 'Θάρρος', definition: 'κάνω το σωστό ακόμη κι όταν φοβάμαι.' },
  { id: 'independence', name: 'Ανεξαρτησία', definition: 'παίρνω μόνη μου τις αποφάσεις μου.' },
  { id: 'gratitude', name: 'Ευγνωμοσύνη', definition: 'εκτιμώ όσα έχω και όσα μου δίνουν.' },
  { id: 'fairness', name: 'Δικαιοσύνη', definition: 'φέρομαι σε όλους δίκαια.' },
  { id: 'creativity', name: 'Δημιουργικότητα', definition: 'φτιάχνω και σκέφτομαι νέα πράγματα.' },
  { id: 'self_discipline', name: 'Αυτοπειθαρχία', definition: 'κάνω αυτό που χρειάζεται ακόμη κι όταν δεν θέλω.' },
  { id: 'curiosity', name: 'Περιέργεια', definition: 'θέλω να μαθαίνω και να ανακαλύπτω.' },
  { id: 'family', name: 'Οικογένεια', definition: 'οι δικοί μου άνθρωποι είναι προτεραιότητα.' },
  { id: 'health', name: 'Υγεία', definition: 'φροντίζω το σώμα και το μυαλό μου.' },
  { id: 'calm', name: 'Ηρεμία', definition: 'κρατώ ισορροπία και δεν αγχώνομαι εύκολα.' },
  { id: 'teamwork', name: 'Συνεργασία', definition: 'πετυχαίνουμε περισσότερα μαζί.' },
  { id: 'freedom', name: 'Ελευθερία', definition: 'έχω χώρο να επιλέγω πώς θα ζήσω.' },
];

export const SITUATIONS: SituationItem[] = [
  {
    id: 1,
    text: 'Η φίλη σου σε καλύπτει όταν λες ψέμα στους γονείς σου.',
    linkedValueIds: ['honesty', 'trust'],
  },
  {
    id: 2,
    text: 'Η φίλη σου σε παίρνει τηλέφωνο μόνο όταν χρειάζεται κάτι.',
    linkedValueIds: ['respect', 'support'],
  },
  {
    id: 3,
    text: 'Η φίλη σου χαίρεται πραγματικά με τις επιτυχίες σου.',
    linkedValueIds: ['support', 'kindness'],
  },
  {
    id: 4,
    text: 'Η φίλη σου σε πιέζει να παραλείψεις κάτι σημαντικό για να βγείτε.',
    linkedValueIds: ['self_discipline', 'independence'],
  },
  {
    id: 5,
    text: 'Η φίλη σου σου λέει ευγενικά κάτι που δεν θες να ακούσεις.',
    linkedValueIds: ['honesty', 'courage'],
  },
  {
    id: 6,
    text: 'Η φίλη σου μιλά άσχημα για άλλη φίλη πίσω από την πλάτη της.',
    linkedValueIds: ['fairness', 'trust', 'respect'],
  },
];

export const FREQUENCY_OPTIONS: SituationFrequency[] = [
  'Συχνά',
  'Μερικές φορές',
  'Σπάνια',
  'Δεν ξέρω',
];

export const FEELING_OPTIONS: SituationFeeling[] = [
  'Με ενοχλεί πολύ',
  'Κάπως',
  'Μου είναι αδιάφορο',
  'Μου αρέσει',
];

export const REFLECTION_QUESTIONS = [
  {
    key: 'q1' as const,
    question: 'Σε ποια αξία διαφέρετε και σε νοιάζει;',
    placeholder: 'Γράψε λίγες σκέψεις για σένα — κανείς άλλος δεν το βλέπει...',
  },
  {
    key: 'q2' as const,
    question: 'Τι θα έκανε μια καλή φίλη στη θέση της;',
    placeholder: 'Πώς θα ήθελες να φέρεται κάποια που μοιράζεται αυτή την αξία;',
  },
  {
    key: 'q3' as const,
    question: 'Τι κάνεις εσύ για να ζεις αυτήν την αξία;',
    placeholder: 'Ένα μικρό πράγμα που ήδη κάνεις ή θες να δοκιμάσεις...',
  },
];

export const MY_CRITERIA_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Τα κριτήριά μου',
  steps: [
    {
      title: 'Διάλεξε τις 5 αξίες σου',
      description:
        'Από 20 κάρτες αξιών, διάλεξε τις 5 που μετρούν περισσότερο για σένα και βάλε τες σε σειρά προτεραιότητας.',
    },
    {
      title: 'Φτιάξε χαρακτήρες φίλων & δες καταστάσεις',
      description:
        'Δημιούργησε φανταστικές ή εμπνευσμένες φίλες-χαρακτήρες (μόνο για το παιχνίδι σου) και σκέψου πώς ταιριάζετε στις 5 αξίες σου.',
    },
    {
      title: 'Ανακάλυψε τι έχει σημασία για σένα',
      description:
        'Δεν υπάρχουν «σωστές» ή «λάθος» απαντήσεις, ούτε «καλές» και «κακές» φίλες. Βλέπεις απλώς πού ταιριάζετε και πού διαφέρετε.',
    },
  ],
  exampleText:
    'Αν βάλεις πρώτη την «Ειλικρίνεια» και σε ενοχλεί όταν μια φίλη λέει ψέματα για σένα, το παιχνίδι θα σου δείξει ότι εκεί «Διαφέρετε» — για να σκεφτείς τι ζητάς από μια φιλία και από τον εαυτό σου.',
};
