import { HelpStep } from '../../components/help/HelpModal';
import { AvatarConfig } from '../../types';

export interface TeamNpcCandidate {
  id: string;
  name: string;
  avatar: AvatarConfig;
  valueIds: [string, string];
  quirk: string;
}

export const TEAM_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Ποιος είναι στην ομάδα μου;',
  steps: [
    {
      title: 'Διάλεξε 5 φίλες για την ομάδα σου',
      description:
        'Από 12 χαρακτήρες (NPCs), διάλεξε 5 που θα ήθελες να έχεις στην ομάδα σου. Καθεμία έχει 2 δυνατές αξίες και ένα ανθρώπινο ελάττωμα.',
    },
    {
      title: 'Δες το πορτρέτο της ομάδας σου',
      description:
        'Συγκρίνεις τις αξίες της ομάδας που έφτιαξες με τις δικές σου 5 αξίες (από το Παιχνίδι 1 ή επιλέγοντάς τες εδώ).',
    },
    {
      title: 'Σκέψου τι προσελκύεις γύρω σου',
      description:
        'Χωρίς σωστό ή λάθος, αναρωτιέσαι ποιες αξίες υπάρχουν ήδη στην παρέα σου και τι φέρνεις εσύ στην ομάδα.',
    },
  ],
  exampleText:
    'Αν διάλεξες 3 άτομα με «Διασκέδαση» αλλά καμία με «Συνέπεια», το πορτρέτο θα σου το δείξει καθαρά — για να σκεφτείς αν σου λείπει κάτι που θες να καλλιεργήσεις κι εσύ.',
};

export const TEAM_NPC_CANDIDATES: TeamNpcCandidate[] = [
  {
    id: 'athina',
    name: 'Αθηνά',
    avatar: {
      skinTone: 'warm-light',
      hairStyle: 'curtain-bangs',
      hairColor: 'honey',
      eyeStyle: 'bright',
      outfit: 'crop-cargo',
      outfitColor: 'amber',
      shoes: 'sneakers',
      shoesColor: 'white',
      accessory: 'sunglasses',
    },
    valueIds: ['fun', 'freedom'],
    quirk: 'Ξεχνά τα ραντεβού.',
  },
  {
    id: 'marina',
    name: 'Μαρίνα',
    avatar: {
      skinTone: 'fair',
      hairStyle: 'sleek-straight',
      hairColor: 'espresso',
      eyeStyle: 'almond',
      outfit: 'blazer-casual',
      outfitColor: 'indigo',
      shoes: 'loafers',
      shoesColor: 'black',
      accessory: 'glasses',
    },
    valueIds: ['consistency', 'self_discipline'],
    quirk: 'Λίγο αυστηρή.',
  },
  {
    id: 'foteini',
    name: 'Φωτεινή',
    avatar: {
      skinTone: 'olive',
      hairStyle: 'wavy-long',
      hairColor: 'chestnut',
      eyeStyle: 'lashes',
      outfit: 'sweater-skirt',
      outfitColor: 'teal',
      shoes: 'loafers',
      shoesColor: 'camel',
      accessory: 'scarf',
    },
    valueIds: ['kindness', 'support'],
    quirk: 'Δυσκολεύεται να πει όχι.',
  },
  {
    id: 'kleio',
    name: 'Κλειώ',
    avatar: {
      skinTone: 'tan',
      hairStyle: 'high-ponytail',
      hairColor: 'black',
      eyeStyle: 'curious',
      outfit: 'varsity',
      outfitColor: 'coral',
      shoes: 'high-tops',
      shoesColor: 'coral',
      accessory: 'cap',
    },
    valueIds: ['ambition', 'courage'],
    quirk: 'Πολύ ανταγωνιστική.',
  },
  {
    id: 'rena',
    name: 'Ρένα',
    avatar: {
      skinTone: 'warm-light',
      hairStyle: 'wolf-cut',
      hairColor: 'copper',
      eyeStyle: 'bright',
      outfit: 'denim-tee',
      outfitColor: 'charcoal',
      shoes: 'combat-boots',
      shoesColor: 'black',
      accessory: 'none',
    },
    valueIds: ['honesty', 'courage'],
    quirk: 'Μιλά πολύ ευθέως.',
  },
  {
    id: 'anna',
    name: 'Άννα',
    avatar: {
      skinTone: 'fair',
      hairStyle: 'space-buns',
      hairColor: 'lavender',
      eyeStyle: 'curious',
      outfit: 'overall-dress',
      outfitColor: 'rose',
      shoes: 'platforms',
      shoesColor: 'lavender',
      accessory: 'star-clip',
    },
    valueIds: ['creativity', 'curiosity'],
    quirk: 'Χάνεται στον κόσμο της.',
  },
  {
    id: 'thaleia',
    name: 'Θάλεια',
    avatar: {
      skinTone: 'olive',
      hairStyle: 'half-up',
      hairColor: 'espresso',
      eyeStyle: 'relaxed',
      outfit: 'hoodie-joggers',
      outfitColor: 'sage',
      shoes: 'slides',
      shoesColor: 'white',
      accessory: 'headphones',
    },
    valueIds: ['calm', 'trust'],
    quirk: 'Αργή στις αποφάσεις.',
  },
  {
    id: 'zoi',
    name: 'Ζωή',
    avatar: {
      skinTone: 'warm-light',
      hairStyle: 'dutch-braids',
      hairColor: 'chestnut',
      eyeStyle: 'bright',
      outfit: 'hoodie-joggers',
      outfitColor: 'teal',
      shoes: 'sneakers',
      shoesColor: 'teal',
      accessory: 'crossbody-bag',
    },
    valueIds: ['teamwork', 'fairness'],
    quirk: 'Θέλει να συμφωνούν όλοι.',
  },
  {
    id: 'lena',
    name: 'Λένα',
    avatar: {
      skinTone: 'deep',
      hairStyle: 'curly-afro',
      hairColor: 'black',
      eyeStyle: 'almond',
      outfit: 'crop-cargo',
      outfitColor: 'charcoal',
      shoes: 'combat-boots',
      shoesColor: 'black',
      accessory: 'beanie',
    },
    valueIds: ['independence', 'freedom'],
    quirk: 'Δύσκολα ζητά βοήθεια.',
  },
  {
    id: 'elpida',
    name: 'Ελπίδα',
    avatar: {
      skinTone: 'fair',
      hairStyle: 'messy-bun',
      hairColor: 'chestnut',
      eyeStyle: 'relaxed',
      outfit: 'sweater-skirt',
      outfitColor: 'cream',
      shoes: 'loafers',
      shoesColor: 'camel',
      accessory: 'glasses',
    },
    valueIds: ['family', 'gratitude'],
    quirk: 'Μένει πολύ σπίτι.',
  },
  {
    id: 'vasia',
    name: 'Βάσια',
    avatar: {
      skinTone: 'tan',
      hairStyle: 'bob-blunt',
      hairColor: 'cherry',
      eyeStyle: 'lashes',
      outfit: 'blazer-casual',
      outfitColor: 'rose',
      shoes: 'platforms',
      shoesColor: 'black',
      accessory: 'crossbody-bag',
    },
    valueIds: ['fun', 'ambition'],
    quirk: 'Ακυρώνει όταν βρει κάτι καλύτερο.',
  },
  {
    id: 'iris',
    name: 'Ίρις',
    avatar: {
      skinTone: 'olive',
      hairStyle: 'pixie',
      hairColor: 'teal',
      eyeStyle: 'bright',
      outfit: 'athleisure',
      outfitColor: 'sage',
      shoes: 'sneakers',
      shoesColor: 'white',
      accessory: 'headphones',
    },
    valueIds: ['health', 'self_discipline'],
    quirk: 'Προτιμά να προπονείται πριν βγει.',
  },
];

export const TEAM_REFLECTION_QUESTIONS = [
  {
    key: 'q1' as const,
    question: 'Ποια αξία δική σου λείπει από την ομάδα;',
    placeholder: 'Προαιρετική ιδιωτική σκέψη — μόνο εσύ τη βλέπεις...',
  },
  {
    key: 'q2' as const,
    question:
      'Ποια θα ήθελες να έχεις περισσότερο στη ζωή σου και πώς θα την προσελκύσεις;',
    placeholder: 'Π.χ. Μπορώ να αρχίσω να τη δείχνω πρώτα εγώ στις μικρές μας συναντήσεις...',
  },
  {
    key: 'q3' as const,
    question: 'Τι είδους φίλη είσαι εσύ για αυτή την ομάδα;',
    placeholder: 'Τι φέρνεις εσύ στην παρέα σου;',
  },
];

export const MAXWELL_INFO_TEXT =
  'Ο John Maxwell λέει ότι οι άνθρωποι τείνουν να προσελκύουν όσους μοιάζουν με αυτούς. Είναι μια ιδέα για σκέψη, όχι κανόνας.';
