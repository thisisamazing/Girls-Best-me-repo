import { HelpStep } from '../../components/help/HelpModal';

export interface EisenhowerCardDef {
  id: number;
  text: string;
  ambiguous: boolean;
}

export const EISENHOWER_BOXES = [
  {
    id: 1,
    shortTitle: 'Κουτί 1',
    title: 'Επείγον και σημαντικό',
    hint: 'Χρειάζεται προσοχή τώρα και μετράει πραγματικά.',
    badgeClass: 'bg-[#FFF5F3] border-[#F8B4AA] text-[#B43C2D]',
    cardClass: 'border-[#F8B4AA] bg-[#FFF5F3]/60',
  },
  {
    id: 2,
    shortTitle: 'Κουτί 2',
    title: 'Σημαντικό, όχι επείγον',
    hint: 'Μετράει πολύ, χωρίς να τρέχει ρολόι αυτή τη στιγμή.',
    badgeClass: 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]',
    cardClass: 'border-[#99F6E4] bg-[#F0FDFA]/60',
  },
  {
    id: 3,
    shortTitle: 'Κουτί 3',
    title: 'Επείγον, όχι σημαντικό',
    hint: 'Κάνει θόρυβο ή ζητάει απάντηση τώρα, χωρίς να είναι από τα μεγάλα σου.',
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-800',
    cardClass: 'border-amber-200 bg-amber-50/60',
  },
  {
    id: 4,
    shortTitle: 'Κουτί 4',
    title: 'Ούτε επείγον ούτε σημαντικό',
    hint: 'Μπορεί να περιμένει ή να μείνει για χαλάρωση στο τέλος.',
    badgeClass: 'bg-stone-100 border-stone-300 text-stone-700',
    cardClass: 'border-stone-300 bg-stone-50',
  },
] as const;

export const EISENHOWER_REASONS: string[] = [
  'Έχει προθεσμία ή συμβαίνει σήμερα',
  'Χτίζει κάτι σημαντικό για μένα μακροπρόθεσμα',
  'Είναι απλώς συνήθεια ή θόρυβος της στιγμής',
];

export const EISENHOWER_CARDS: EisenhowerCardDef[] = [
  { id: 1, text: 'Διάβασμα για το αυριανό μάθημα', ambiguous: false },
  { id: 2, text: 'Εργασία που παραδίδεται σε 3 μέρες', ambiguous: false },
  { id: 3, text: 'Απάντηση σε μήνυμα στο group chat', ambiguous: true },
  { id: 4, text: 'Βόλτα με τις φίλες το απόγευμα', ambiguous: true },
  { id: 5, text: 'Οικογενειακό τραπέζι', ambiguous: false },
  { id: 6, text: 'Προπόνηση ή χορός', ambiguous: false },
  { id: 7, text: 'Ύπνος στην ώρα του', ambiguous: false },
  { id: 8, text: 'Φίλη που χρειάζεται να μιλήσετε για ένα πρόβλημα', ambiguous: true },
  { id: 9, text: 'Instagram/TikTok «για λίγο»', ambiguous: false },
  { id: 10, text: 'Τακτοποίηση δωματίου', ambiguous: false },
  { id: 11, text: 'Ραντεβού στον οδοντίατρο', ambiguous: false },
  { id: 12, text: 'Επανάληψη ύλης που έχεις να δεις από πριν', ambiguous: false },
  { id: 13, text: 'Βίντεο στο YouTube', ambiguous: false },
  { id: 14, text: 'Να βοηθήσεις τον αδερφό/αδερφή σου', ambiguous: true },
  { id: 15, text: 'Ετοιμασία για την προπόνηση της επόμενης μέρας', ambiguous: false },
  { id: 16, text: 'Ειδοποίηση από εφαρμογή παιχνιδιού', ambiguous: false },
  { id: 17, text: 'Να γράψεις σε φίλη που ξέχασες', ambiguous: true },
  { id: 18, text: 'Να σχεδιάσεις την εβδομάδα', ambiguous: false },
  { id: 19, text: 'Να δεις μια σειρά με φίλες', ambiguous: true },
  { id: 20, text: 'Να καθαρίσεις το κινητό από περιττά αρχεία', ambiguous: false },
];

export const EISENHOWER_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Μήτρα Επείγοντος / Σημαντικού',
  steps: [
    {
      title: 'Κατέβασε τις κάρτες στα 4 κουτιά',
      description:
        'Κάθε κάρτα πέφτει ήρεμα από πάνω. Σύρε την ή πάτησε ένα από τα 4 κουτιά για να την τοποθετήσεις — χωρίς χρονόμετρο και χωρίς «Game Over».',
    },
    {
      title: 'Ρύθμισε τον ρυθμό σου',
      description:
        'Μπορείς να αλλάξεις την ταχύτητα πτώσης ή να πατήσεις «Παύση» όποτε θέλεις για να σκεφτείς.',
    },
    {
      title: 'Πες «Γιατί εδώ;»',
      description:
        'Δεν υπάρχει σωστό και λάθος κουτί! Για πολλά πράγματα εξαρτάται από τη μέρα και τη διάθεσή σου.',
    },
  ],
  exampleText:
    'Μια «Βόλτα με τις φίλες το απόγευμα» μπορεί να είναι «Σημαντικό, όχι επείγον» αν έχετε να τα πείτε καιρό ουσιαστικά, ή «Ούτε επείγον ούτε σημαντικό» αν είναι απλώς για να περάσει η ώρα. Εσύ αποφασίζεις!',
};
