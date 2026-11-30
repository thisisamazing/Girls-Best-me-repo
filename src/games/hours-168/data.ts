import { HelpStep } from '../../components/help/HelpModal';
import { Hours168FixedBlocks, Hours168FlexibleBlocks } from '../../types';

export const TOTAL_WEEK_HOURS = 168;

export const SCREEN_TIME_NOTE =
  'Τα νούμερα είναι εκτιμήσεις. Στο κινητό μπορείς να δεις τον πραγματικό χρόνο οθόνης από τις ρυθμίσεις (Screen Time ή Digital Wellbeing).';

export const FIXED_BLOCK_DEFS: {
  key: keyof Hours168FixedBlocks;
  label: string;
  defaultHours: number;
  color: string;
  rockKeywords: string[];
}[] = [
  {
    key: 'sleep',
    label: 'Ύπνος',
    defaultHours: 56,
    color: '#64748B',
    rockKeywords: ['ύπνος', 'υγεία'],
  },
  {
    key: 'school',
    label: 'Σχολείο',
    defaultHours: 35,
    color: '#475569',
    rockKeywords: ['σχολείο', 'μάθηση'],
  },
  {
    key: 'commute',
    label: 'Μετακινήσεις',
    defaultHours: 5,
    color: '#94A3B8',
    rockKeywords: [],
  },
  {
    key: 'mealsCare',
    label: 'Φαγητό και προσωπική φροντίδα',
    defaultHours: 14,
    color: '#78716C',
    rockKeywords: ['υγεία'],
  },
  {
    key: 'activities',
    label: 'Φροντιστήριο/δραστηριότητες',
    defaultHours: 0,
    color: '#A8A29E',
    rockKeywords: ['στόχος', 'μάθηση', 'άθλημα'],
  },
];

export const FLEXIBLE_BLOCK_DEFS: {
  key: keyof Hours168FlexibleBlocks;
  label: string;
  color: string;
  rockKeywords: string[];
}[] = [
  {
    key: 'study',
    label: 'Διάβασμα και μελέτη',
    color: '#0D9488',
    rockKeywords: ['σχολείο', 'μάθηση', 'στόχος'],
  },
  {
    key: 'friends',
    label: 'Φίλες και βόλτες',
    color: '#E05A47',
    rockKeywords: ['φίλες'],
  },
  {
    key: 'socialMedia',
    label: 'Social media και κινητό',
    color: '#F59E0B',
    rockKeywords: [],
  },
  {
    key: 'family',
    label: 'Οικογένεια',
    color: '#2563EB',
    rockKeywords: ['οικογένεια'],
  },
  {
    key: 'hobby',
    label: 'Άθλημα ή χόμπι',
    color: '#10B981',
    rockKeywords: ['χόμπι', 'άθλημα'],
  },
  {
    key: 'rest',
    label: 'Ξεκούραση',
    color: '#8B5CF6',
    rockKeywords: ['ξεκούραση', 'υγεία'],
  },
];

export function matchesAnyBigRock(keywords: string[], bigRocks: string[]): boolean {
  if (!bigRocks || bigRocks.length === 0 || keywords.length === 0) return false;
  const normalizedRocks = bigRocks.map((r) => r.toLowerCase());
  return keywords.some((kw) => normalizedRocks.some((rock) => rock.includes(kw)));
}

export const HOURS_168_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: '168 ώρες',
  steps: [
    {
      title: 'Δες τις 168 ώρες της εβδομάδας σου',
      description:
        'Κάθε εβδομάδα έχει ακριβώς 168 ώρες. Ρύθμισε πρώτα τις σταθερές σου ώρες (ύπνος, σχολείο, μετακινήσεις, φροντιστήριο).',
    },
    {
      title: 'Μοίρασε τις ευέλικτες ώρες σου',
      description:
        'Βάλε πόσες ώρες περίπου περνάς σε διάβασμα, φίλες, social media, οικογένεια, χόμπι και ξεκούραση — αν ξεπεράσεις τις 168, η μπάρα θα σου το δείξει φιλικά.',
    },
    {
      title: 'Κάνε ένα μικρό πείραμα 2 ωρών',
      description:
        'Διάλεξε μόνο 2 ώρες μέσα στην εβδομάδα να μετακινήσεις από κάπου προς κάτι που θες παραπάνω, και γράψε ένα μικρό βήμα.',
    },
  ],
  exampleText:
    'Αν ο ύπνος (56), το σχολείο (35), οι μετακινήσεις (5) και το φαγητό (14) πιάνουν 110 ώρες, μένουν 58 ευέλικτες ώρες. Μετακινώντας μόλις 2 ώρες την εβδομάδα, κερδίζεις έναν ολόκληρο χώρο χωρίς να πιέζεσαι!',
};
