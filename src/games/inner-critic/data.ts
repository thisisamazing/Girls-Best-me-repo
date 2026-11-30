import { HelpStep } from '../../components/help/HelpModal';

export const INNER_CRITIC_HELP = {
  gameTitle: 'Τι κάνω εδώ; — Ο Εσωτερικός Κριτής',
  steps: [
    {
      title: 'Άκουσε τη φωνή του Κριτή',
      description:
        'Ο Εσωτερικός Κριτής είναι μια καρτούν φωνούλα μέσα στο κεφάλι μας που συχνά υπερβάλλει πριν δοκιμάσουμε κάτι.',
    },
    {
      title: 'Διάλεξε πώς του απαντάς',
      description:
        'Σε κάθε γύρο διαλέγεις μία από 4 απαντήσεις. Αν συμφωνήσεις, μεγαλώνει λίγο· αν του απαντήσεις με καλοσύνη ή έλεγχο των στοιχείων, μικραίνει.',
    },
    {
      title: 'Δεν χάνεις ποτέ',
      description:
        'Δεν υπάρχει «game over». Όποια απάντηση κι αν διαλέξεις, μπορείς να ξαναδοκιμάσεις όσες φορές θέλεις.',
    },
  ] as HelpStep[],
  exampleText:
    'Παράδειγμα: Όταν η φωνούλα λέει «Δεν αξίζει να προσπαθήσεις», μπορείς να απαντήσεις «Δεν το έχω καταφέρει ακόμα, αλλά θα δοκιμάσω ένα μικρό βήμα».',
};

export const VERBATIM_NOT_YET_CARD =
  'Όταν σκέφτεσαι «δεν μπορώ», πρόσθεσε «ακόμα».';

export type CriticResponseType =
  | 'agree'
  | 'ignore'
  | 'evidence'
  | 'not_yet'
  | 'friend';

export interface CriticChoiceOption {
  id: string;
  type: CriticResponseType;
  text: string;
  sizeDelta: number; // +1 for agree, 0 for ignore, -1 for helpful
  reaction: string;
}

export interface CriticRoundDef {
  id: number;
  phraseId: string;
  criticSentence: string;
  options: CriticChoiceOption[];
}

export const INNER_CRITIC_ROUNDS: CriticRoundDef[] = [
  {
    id: 1,
    phraseId: 'p1',
    criticSentence: '«Θα τα κάνεις θάλασσα.»',
    options: [
      {
        id: 'r1_agree',
        type: 'agree',
        text: '«Έχεις δίκιο, καλύτερα να μην ανακατευτώ καθόλου.»',
        sizeDelta: 1,
        reaction: 'Ο Κριτής φούσκωσε λίγο, γιατί πίστεψες την πρόβλεψή του σαν δεδομένη.',
      },
      {
        id: 'r1_ignore',
        type: 'ignore',
        text: '«Ας μην το σκέφτομαι τώρα, βλέπουμε.»',
        sizeDelta: 0,
        reaction: 'Ο Κριτής έμεινε στο ίδιο μέγεθος — ούτε μεγάλωσε ούτε μίκρυνε.',
      },
      {
        id: 'r1_evidence',
        type: 'evidence',
        text: '«Είναι σίγουρα αλήθεια αυτό; Άλλες φορές που ετοιμάστηκα, τα πήγα μια χαρά.»',
        sizeDelta: -1,
        reaction: 'Μπράβο! Μόλις έλεγξες τα στοιχεία, ο Κριτής μίκρυνε.',
      },
      {
        id: 'r1_not_yet',
        type: 'not_yet',
        text: '«Μπορεί να μην το ξέρω τέλεια ακόμα, αλλά μπορώ να κάνω μια πρόβα.»',
        sizeDelta: -1,
        reaction: 'Το «ακόμα» έκοψε τη φόρα του Κριτή και έγινε πιο μικρός!',
      },
    ],
  },
  {
    id: 2,
    phraseId: 'p2',
    criticSentence: '«Οι άλλες τα καταφέρνουν πάντα καλύτερα.»',
    options: [
      {
        id: 'r2_agree',
        type: 'agree',
        text: '«Ναι, όλες οι άλλες είναι πιο μπροστά από μένα.»',
        sizeDelta: 1,
        reaction: 'Όταν μπαίνεις στη σύγκριση, ο Κριτής παίρνει θάρρος και μεγαλώνει.',
      },
      {
        id: 'r2_ignore',
        type: 'ignore',
        text: '«Δεν έχει σημασία, αλλάζω θέμα.»',
        sizeDelta: 0,
        reaction: 'Ο Κριτής έμεινε ίδιος — η σκέψη απλώς μπήκε στην άκρη για λίγο.',
      },
      {
        id: 'r2_evidence',
        type: 'evidence',
        text: '«Είναι όντως “πάντα” και “όλες”; Συνήθως βλέπω μόνο το αποτέλεσμα, όχι τις δυσκολίες τους.»',
        sizeDelta: -1,
        reaction: 'Εξαιρετικό! Είδες πέρα από τις υπερβολές («πάντα») και ο Κριτής μίκρυνε.',
      },
      {
        id: 'r2_friend',
        type: 'friend',
        text: '«Αν το έλεγε αυτό μια φίλη μου, θα της θύμιζα όσα έχει καταφέρει με τον δικό της ρυθμό.»',
        sizeDelta: -1,
        reaction: 'Μίλησες στον εαυτό σου σαν σε καλή φίλη — και ο Κριτής μίκρυνε αμέσως.',
      },
    ],
  },
  {
    id: 3,
    phraseId: 'p3',
    criticSentence: '«Αν αποτύχεις, θα είναι ντροπή.»',
    options: [
      {
        id: 'r3_agree',
        type: 'agree',
        text: '«Ναι, θα με κοροϊδεύουν όλοι αν δεν πετύχει.»',
        sizeDelta: 1,
        reaction: 'Ο φόβος της ντροπής έδωσε λίγο χώρο στον Κριτή να μεγαλώσει.',
      },
      {
        id: 'r3_ignore',
        type: 'ignore',
        text: '«Ας κοιτάξω το κινητό μου να ξεχαστώ.»',
        sizeDelta: 0,
        reaction: 'Ο Κριτής έμεινε στο ίδιο μέγεθος — απλώς τον προσπέρασες.',
      },
      {
        id: 'r3_friend',
        type: 'friend',
        text: '«Όλοι κάνουν λάθη όταν δοκιμάζουν κάτι νέο. Δεν είναι ντροπή να μαθαίνεις.»',
        sizeDelta: -1,
        reaction: 'Η φιλική, ανθρώπινη απάντηση έκανε τον Κριτή πιο μικρό και ήσυχο!',
      },
      {
        id: 'r3_evidence',
        type: 'evidence',
        text: '«Πραγματικά θα μείνει ως “ντροπή” για πάντα; Την επόμενη εβδομάδα σχεδόν κανείς δεν θα το θυμάται.»',
        sizeDelta: -1,
        reaction: 'Είδες τη μεγάλη εικόνα με ρεαλισμό — ο Κριτής μίκρυνε.',
      },
    ],
  },
  {
    id: 4,
    phraseId: 'p4',
    criticSentence: '«Δεν αξίζει να προσπαθήσεις.»',
    options: [
      {
        id: 'r4_agree',
        type: 'agree',
        text: '«Όντως, τσάμπα κόπος, το αφήνω.»',
        sizeDelta: 1,
        reaction: 'Ο Κριτής μεγάλωσε λίγο, γιατί του έδωσες την τελευταία λέξη.',
      },
      {
        id: 'r4_ignore',
        type: 'ignore',
        text: '«Θα το δω κάποια άλλη μέρα.»',
        sizeDelta: 0,
        reaction: 'Ο Κριτής έμεινε στο ίδιο μέγεθος.',
      },
      {
        id: 'r4_not_yet',
        type: 'not_yet',
        text: '«Δεν το έχω καταφέρει ακόμα, αλλά κι ένα μικρό βήμα μετράει.»',
        sizeDelta: -1,
        reaction: 'Το «ακόμα» έδωσε χώρο στην προσπάθεια — και ο Κριτής μίκρυνε!',
      },
      {
        id: 'r4_friend',
        type: 'friend',
        text: '«Σαν φίλη θα μου έλεγα: δοκίμασε για τη χαρά της εμπειρίας, όχι μόνο για το τέλειο.»',
        sizeDelta: -1,
        reaction: 'Τι ζεστή φωνή! Ο Κριτής μίκρυνε μπροστά της.',
      },
    ],
  },
  {
    id: 5,
    phraseId: 'p5',
    criticSentence: '«Αν δεν είσαι τέλεια, δεν μετράει.»',
    options: [
      {
        id: 'r5_agree',
        type: 'agree',
        text: '«Αλήθεια είναι, ή τέλεια ή καθόλου.»',
        sizeDelta: 1,
        reaction: 'Η σκέψη «όλα ή τίποτα» φούσκωσε τον Κριτή λίγο παραπάνω.',
      },
      {
        id: 'r5_ignore',
        type: 'ignore',
        text: '«Δεν έχω όρεξη να το σκεφτώ αυτό τώρα.»',
        sizeDelta: 0,
        reaction: 'Ο Κριτής έμεινε στο ίδιο μέγεθος.',
      },
      {
        id: 'r5_evidence',
        type: 'evidence',
        text: '«Είναι αλήθεια; Πόσα πράγματα που χαίρομαι σήμερα ξεκίνησαν ατελώς;»',
        sizeDelta: -1,
        reaction: 'Ο έλεγχος της πραγματικότητας έκανε τον Κριτή να μικρύνει κι άλλο!',
      },
      {
        id: 'r5_not_yet',
        type: 'not_yet',
        text: '«Δεν χρειάζεται να είμαι τέλεια. Μαθαίνω ακόμα και η πρόοδός μου μετράει.»',
        sizeDelta: -1,
        reaction: 'Ο Κριτής μίκρυνε! Η πρόοδος μετράει πολύ περισσότερο από την τελειότητα.',
      },
    ],
  },
];

export function getShuffledCriticOptions(
  roundId: number,
  options: CriticChoiceOption[]
): CriticChoiceOption[] {
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (roundId * 7 + i * 3) % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
