import { HelpStep } from '../../components/help/HelpModal';
import { StateBreakerToolId } from '../../types';

export const STATE_BREAKER_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'State Breaker',
  steps: [
    {
      title: 'Σημείωσε πώς νιώθεις πριν ξεκινήσεις',
      description:
        'Μετακίνησε τη μπάρα από το 0 (πολύ ήρεμη) ως το 10 (πολύ αγχωμένη) μόνο για δική σου παρατήρηση.',
    },
    {
      title: 'Διάλεξε ένα εργαλείο ηρεμίας 30 δευτ. έως 3 λεπτών',
      description:
        'Μπορείς να κάνεις αναπνοή, αλλαγή στάσης σώματος, ερώτηση εστίασης ή και τα 3 με τη σειρά — και μπορείς να σταματήσεις ανά πάσα στιγμή.',
    },
    {
      title: 'Δες αν άλλαξε κάτι μετά',
      description:
        'Σημείωσε ξανά το 0–10. Ακόμα κι αν ο αριθμός δεν κατέβει, κρατάς ό,τι σου ταιριάζει και παίρνεις XP για την προσπάθειά σου.',
    },
  ],
  exampleText:
    'Παράδειγμα: Πριν από ένα διαγώνισμα ή μια δύσκολη συζήτηση, πάτα «Αναπνοή 2 λεπτά» — με 4 δευτ. εισπνοή και 6 δευτ. εκπνοή — και δες αν χαλαρώνουν λίγο οι ώμοι σου.',
};

export const STATE_BREAKER_DISCLAIMER =
  'Δοκίμασε και δες αν σε βοηθάει. Αν ζαλιστείς, σταμάτα. Αν κάτι σε βαραίνει πολύ, μίλα σε έναν ενήλικα που εμπιστεύεσαι.';

export const STATE_BREAKER_NO_CHANGE_LINE =
  'Δεν πειράζει, δεν δουλεύει το ίδιο για όλους σε κάθε στιγμή.';

export const STATE_BREAKER_TOOLS: Array<{
  id: StateBreakerToolId;
  title: string;
  durationLabel: string;
  description: string;
  badge?: string;
}> = [
  {
    id: 'breath_2m',
    title: 'Αναπνοή (2 λεπτά)',
    durationLabel: '120 δευτ.',
    description: 'Ήρεμος κύκλος 4 δευτ. εισπνοή, 6 δευτ. εκπνοή.',
  },
  {
    id: 'breath_3m_e10',
    title: 'Αναπνοή 3 λεπτά (Ε10)',
    durationLabel: '180 δευτ.',
    description:
      'Ανοίγει κατευθείαν 3 λεπτά αναπνοής και καταγράφει αυτόματα το Ε10 στις «Μπάρες ενέργειας».',
    badge: 'Συνδέεται με Ενέργεια Ε10',
  },
  {
    id: 'posture_30s',
    title: 'Στάση σώματος',
    durationLabel: '30 δευτ.',
    description: 'Σήκω όρθια, χαλάρωσε τους ώμους, σήκωσε το κεφάλι, πάρε μια βαθιά ανάσα.',
  },
  {
    id: 'focus_question',
    title: 'Η ερώτηση εστίασης',
    durationLabel: '~30 δευτ.',
    description: '«Τι μπορώ να ελέγξω αυτή τη στιγμή;»',
  },
  {
    id: 'all_three',
    title: 'Και τα 3 με τη σειρά',
    durationLabel: '~3 λεπτά',
    description: 'Αναπνοή 2 λεπτών → Στάση σώματος 30 δευτ. → Ερώτηση εστίασης.',
    badge: 'Πλήρης σειρά',
  },
];

export const FOCUS_QUICK_IDEAS = [
  'Να πάρω 3 αργές ανάσες πριν απαντήσω',
  'Να πιώ λίγο νερό και να ξεκουράσω τα μάτια μου',
  'Να κάνω μόνο το πρώτο μικρό βήμα για 5 λεπτά',
  'Να μιλήσω με κάποιο άτομο που εμπιστεύομαι',
];

export const TOOL_LABELS: Record<StateBreakerToolId, string> = {
  breath_2m: 'Αναπνοή 2 λεπτά',
  breath_3m_e10: 'Αναπνοή 3 λεπτά (Ε10)',
  posture_30s: 'Στάση σώματος 30″',
  focus_question: 'Ερώτηση εστίασης',
  all_three: 'Και τα 3 με τη σειρά',
};
