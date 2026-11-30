import { HelpStep } from '../../components/help/HelpModal';
import { CircleZone } from '../../types';

export const THREE_CIRCLES_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Τρεις κύκλοι',
  steps: [
    {
      title: 'Βάλε τις 20 κάρτες στους 3 κύκλους',
      description:
        'Σύρε ή πάτησε κάθε κάρτα για να τη βάλεις στο «Ελέγχω εγώ», στο «Μπορώ να επηρεάσω» ή στο «Απλά με απασχολεί». Δεν υπάρχει σωστό ή λάθος.',
    },
    {
      title: 'Δες πού πάει η ενέργειά σου',
      description:
        'Μόλις μπουν όλες, θα δεις πόσες κάρτες έβαλες σε κάθε κύκλο και μπορείς να αλλάξεις όποια θες.',
    },
    {
      title: 'Κάνε ένα μικρό βήμα',
      description:
        'Διάλεξε μία κάρτα που απλώς σε απασχολεί και σκέψου αν υπάρχει κάτι μικρό που εξαρτάται από εσένα.',
    },
  ],
  exampleText:
    'Παράδειγμα: «Τι βαθμό θα βάλει ο δάσκαλος» μπορεί να πάει στο «Απλά με απασχολεί» ή στο «Μπορώ να επηρεάσω» — εξαρτάται από την περίσταση.',
};

export interface WorryCardDef {
  id: number;
  text: string;
  ambiguous?: boolean;
}

export const WORRY_CARDS: WorryCardDef[] = [
  { id: 1, text: 'Πώς θα απαντήσω σε ένα μήνυμα' },
  { id: 2, text: 'Τι θα πουν οι άλλες για μένα' },
  { id: 3, text: 'Πόσες ώρες θα διαβάσω απόψε' },
  {
    id: 4,
    text: 'Πώς θα αντιδράσει ο γονιός μου σε ένα άσχημο νέο',
    ambiguous: true,
  },
  { id: 5, text: 'Αν με επιλέξουν στην ομάδα', ambiguous: true },
  { id: 6, text: 'Ο καιρός' },
  { id: 7, text: 'Αν η φίλη μου είναι στεναχωρημένη', ambiguous: true },
  { id: 8, text: 'Τι βαθμό θα βάλει ο δάσκαλος', ambiguous: true },
  { id: 9, text: 'Πόσο ύπνο θα κάνω', ambiguous: true },
  { id: 10, text: 'Αν θα ανεβάσω φωτογραφία' },
  { id: 11, text: 'Αν θα πω ένα «όχι»' },
  { id: 12, text: 'Τι έκανε κάποια πριν από ένα χρόνο' },
  { id: 13, text: 'Αν θα στείλω πρώτη μήνυμα για βόλτα' },
  { id: 14, text: 'Πόση ώρα θα μείνω στο κινητό το βράδυ' },
  { id: 15, text: 'Αν μια φίλη θυμάται ένα παλιό μου λάθος' },
  { id: 16, text: 'Πώς θα προετοιμαστώ για μια παρουσίαση' },
  { id: 17, text: 'Η κίνηση στον δρόμο το πρωί' },
  { id: 18, text: 'Πώς θα ακούσω μια φίλη που θέλει να μιλήσει' },
  { id: 19, text: 'Αν θα δοκιμάσω μια νέα δραστηριότητα', ambiguous: true },
  { id: 20, text: 'Αν μια συμμαθήτρια αλλάξει διάθεση ξαφνικά' },
];

export const CIRCLE_ZONE_META: Record<
  CircleZone,
  {
    id: CircleZone;
    title: string;
    shortHint: string;
    ringBg: string;
    ringBorder: string;
    badgeClass: string;
    accentColor: string;
  }
> = {
  control: {
    id: 'control',
    title: 'Ελέγχω εγώ',
    shortHint: 'Εσωτερικός κύκλος · επιλογές, λόγια και πράξεις μου',
    ringBg: 'bg-[#F0FDFA]',
    ringBorder: 'border-[#0D9488]',
    badgeClass: 'bg-[#0D9488] text-white',
    accentColor: '#0D9488',
  },
  influence: {
    id: 'influence',
    title: 'Μπορώ να επηρεάσω',
    shortHint: 'Μεσαίος κύκλος · συμβάλλω, αλλά δεν το ορίζω μόνη',
    ringBg: 'bg-[#FFFBEB]',
    ringBorder: 'border-[#D97706]',
    badgeClass: 'bg-[#D97706] text-white',
    accentColor: '#D97706',
  },
  concern: {
    id: 'concern',
    title: 'Απλά με απασχολεί',
    shortHint: 'Εξωτερικός κύκλος · συμβαίνει έξω από τον έλεγχό μου',
    ringBg: 'bg-[#FFF5F3]',
    ringBorder: 'border-[#E05A47]',
    badgeClass: 'bg-[#E05A47] text-white',
    accentColor: '#E05A47',
  },
};

export const ENERGY_POWER_LINE = 'Όπου πηγαίνει η ενέργεια, εκεί και η δύναμη.';
export const DEPENDS_NOTE = 'Εξαρτάται από την περίσταση.';
