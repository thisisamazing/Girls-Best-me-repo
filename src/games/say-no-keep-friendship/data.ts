import { HelpStep } from '../../components/help/HelpModal';
import { AvatarConfig, SayNoReplyType } from '../../types';

export interface SayNoReplyOption {
  type: SayNoReplyType;
  text: string;
  npcReaction: string;
  friendshipDelta: number;
  selfValueDelta: number;
}

export interface SayNoRound {
  npcPrompt: string;
  options: SayNoReplyOption[];
}

export interface SayNoScenarioDefinition {
  id: number;
  npcName: string;
  avatar: AvatarConfig;
  title: string;
  context: string;
  rounds: [SayNoRound, SayNoRound, SayNoRound];
  keepPhraseSuggestion: string;
}

export const SAY_NO_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Πες όχι, κράτα τη φιλία',
  steps: [
    {
      title: 'Μπες σε 3 ρεαλιστικές συζητήσεις',
      description:
        'Σε κάθε σενάριο μιλάς για 3 γύρους με μια φανταστική φίλη (NPC) που σου ζητά κάτι δύσκολο για σένα.',
    },
    {
      title: 'Παρατήρησε τις 2 μπάρες σου',
      description:
        'Κάθε απάντηση επηρεάζει ιδιωτικά τη μπάρα «Φιλία» και τη μπάρα «Αυτό που μετράει για μένα». Δεν υπάρχει «τέλος παιχνιδιού» ούτε λάθος απάντηση.',
    },
    {
      title: 'Δοκίμασε ξανά όσες φορές θες',
      description:
        'Αν κάποια μπάρα πέσει χαμηλά, μπορείς να ξαναδοκιμάσεις με άλλη φράση — και η προσπάθεια επιβραβεύεται πάντα!',
    },
  ],
  exampleText:
    'Αν η Δάφνη σε καλεί έξω απόψε ενώ αύριο έχεις κάτι σημαντικό, ένα καθαρό «όχι» με μια φιλική εναλλακτική («απόψε δεν μπορώ, τι λες για αύριο;») προστατεύει και εσένα και τη φιλία σας.',
};

export const SAY_NO_SCENARIOS: SayNoScenarioDefinition[] = [
  {
    id: 1,
    npcName: 'Δάφνη',
    avatar: {
      skinTone: 'olive',
      hairStyle: 'wavy-long',
      hairColor: 'chestnut',
      eyeStyle: 'lashes',
      outfit: 'hoodie-joggers',
      outfitColor: 'coral',
      shoes: 'sneakers',
      shoesColor: 'white',
      accessory: 'star-clip',
    },
    title: 'Έξοδος πριν από σημαντική μέρα',
    context:
      'Είναι βράδυ και αύριο το πρωί έχεις κάτι πολύ σημαντικό που χρειάζεται ξεκούραση και προετοιμασία. Η Δάφνη σού στέλνει μήνυμα ενθουσιασμένη.',
    keepPhraseSuggestion:
      'Θέλω πολύ να βρεθούμε, αλλά απόψε χρειάζεται να ετοιμαστώ για αύριο. Τι λες να κανονίσουμε αύριο απόγευμα;',
    rounds: [
      {
        npcPrompt:
          'Έλα απόψε μαζί μας στην πλατεία, έχω κανονίσει τα πάντα! Αν δεν έρθεις, χαλάει όλη η παρέα...',
        options: [
          {
            type: 'yield',
            text: 'Καλά, θα έρθω κι ας μείνω πίσω για αύριο...',
            npcReaction: 'Τέλεια, ήξερα ότι θα με σώσεις — σε περιμένω στις εννιά!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Όχι, δεν μπορώ με τίποτα, σταμάτα να με πιέζεις!',
            npcReaction: 'Ουάου, δεν χρειαζόταν να απαντήσεις έτσι, απλώς σε κάλεσα...',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Θα δω και θα σου στείλω αργότερα, δεν ξέρω ακόμα...',
            npcReaction: 'Ναι, αλλά αν μου λες «θα δω» δεν ξέρω τι να υπολογίζω.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Θέλω πολύ να σας δω, αλλά απόψε δεν προλαβαίνω λόγω αύριο. Πάμε αύριο απόγευμα;',
            npcReaction: 'Α, οκ κατάλαβα! Ναι, αύριο απόγευμα ακούγεται τέλεια ιδέα.',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Μα μόνο για μια ωρίτσα θα κάτσουμε, δεν θα αργήσεις! Όλες θα είναι εκεί, κρίμα να λείπεις.',
        options: [
          {
            type: 'yield',
            text: 'Εντάξει μωρέ, μια ώρα είναι, θα βάλω ξυπνητήρι πιο νωρίς αύριο.',
            npcReaction: 'Σούπερ! Φόρα το μπουφάν σου και ξεκίνα σιγά σιγά.',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Σου είπα όχι, μην ξαναρχίζεις τα ίδια κάθε φορά!',
            npcReaction: 'Καλά, συγγνώμη που επέμεινα, κάνε ό,τι θες.',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Άσε, θα σου στείλω αν τα καταφέρω τελικά, μη με περιμένετε.',
            npcReaction: 'Τέλος πάντων, μάλλον δεν θα έρθεις δηλαδή.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Χαίρομαι που θα μαζευτείτε! Εγώ κρατάω την ενέργειά μου για αύριο, αλλά αύριο σίγουρα είμαι μέσα.',
            npcReaction: 'Έγινε, καλή επιτυχία αύριο και τα λέμε το απόγευμα!',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Οπότε πώς το κλείνουμε τελικά για σήμερα και αύριο;',
        options: [
          {
            type: 'yield',
            text: 'Έρχομαι τώρα για λίγο και βλέπουμε πώς θα πάει αύριο.',
            npcReaction: 'Έγινε, σε περιμένω στη γωνία!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Εγώ κλείνω εδώ, τα λέμε όποτε μπορέσω.',
            npcReaction: 'Οκ... καλό βράδυ τότε.',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Δεν ξέρω ακόμα, θα μιλήσουμε κάποια στιγμή μέσα στην εβδομάδα.',
            npcReaction: 'Όποτε θες εσύ, γράψε μου.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Καλά να περάσετε απόψε! Αύριο στις πέντε περνάω να πιούμε χυμό και να μου τα πεις όλα.',
            npcReaction: 'Κλείσαμε! Πέντε η ώρα αύριο, καλή ξεκούραση απόψε!',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
    ],
  },
  {
    id: 2,
    npcName: 'Κατερίνα',
    avatar: {
      skinTone: 'fair',
      hairStyle: 'high-ponytail',
      hairColor: 'honey',
      eyeStyle: 'relaxed',
      outfit: 'athleisure',
      outfitColor: 'amber',
      shoes: 'sneakers',
      shoesColor: 'white',
      accessory: 'cap',
    },
    title: 'Ένα «μικρό ψέμα» για κάλυψη',
    context:
      'Η Κατερίνα θέλει να πάει κάπου χωρίς να το πει στους γονείς της και σου ζητά να πεις ότι ήσασταν μαζί στο σπίτι σου.',
    keepPhraseSuggestion:
      'Σε νοιάζομαι πολύ, αλλά δεν μπορώ να πω ψέματα αν με ρωτήσουν. Μπορούμε να σκεφτούμε έναν τρόπο να το ζητήσεις καθαρά;',
    rounds: [
      {
        npcPrompt:
          'Άκου, αν σε πάρει η μαμά μου τηλέφωνο, πες της ότι διαβάζουμε μαζί σπίτι σου. Ένα μικρό ψεματάκι είναι, σιγά!',
        options: [
          {
            type: 'yield',
            text: 'Καλά, ας ελπίσουμε να μην πάρει τηλέφωνο, θα το πω...',
            npcReaction: 'Είσαι θησαυρός, ευχαριστώ! Θα το κανονίσω να μην αργήσω.',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Με τίποτα! Δεν πρόκειται να γίνω η δικαιολογία σου.',
            npcReaction: 'Ηρέμησε λίγο, δεν σου ζήτησα και κάτι τόσο τραγικό...',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Μπα, μάλλον θα έχω στο αθόρυβο το κινητό μου σήμερα...',
            npcReaction: 'Αν δεν απαντήσεις θα καταλάβει κάτι, μην με αφήνεις έτσι.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Θέλω να είσαι καλά, όμως δεν νιώθω άνετα να πω ψέματα. Θες να βρούμε μαζί τι μπορείς να της πεις;',
            npcReaction: 'Εντάξει, δεν το είχα σκεφτεί ότι σε φέρνω σε δύσκολη θέση...',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Μα αν δεν με καλύψεις εσύ, δεν θα με αφήσει καθόλου! Μόνο για σήμερα σου το ζητάω.',
        options: [
          {
            type: 'yield',
            text: 'Άντε καλά, μόνο για σήμερα, αλλά αγχώνομαι πολύ.',
            npcReaction: 'Μην αγχώνεσαι καθόλου, δεν θα γίνει τίποτα!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Αυτό είναι δικό σου πρόβλημα, όχι δικό μου!',
            npcReaction: 'Εντάξει, κατάλαβα τι φίλη είσαι κι εσύ...',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Τώρα έχω δουλειά, θα το σκεφτώ και θα σου πω μετά.',
            npcReaction: 'Πόσο μετά; Φεύγω σε είκοσι λεπτά.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Σε καταλαβαίνω που θες να πας, αλλά δεν μπορώ να πω ψέμα. Μπορούμε όμως να βγούμε μαζί το Σάββατο κανονικά!',
            npcReaction: 'Σωστά, καλύτερα να μην μπλέξουμε με ψέματα. Ναι, το Σάββατο θα είναι πολύ πιο χαλαρό.',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Καλά... και τώρα τι να κάνω για απόψε;',
        options: [
          {
            type: 'yield',
            text: 'Έλα, πες της ότι θα είσαι εδώ αν χρειάζεσαι τόσο πολύ να πας.',
            npcReaction: 'Ευχαριστώ, είσαι σωτήρας.',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Βρες άκρη μόνη σου, εγώ δεν ανακατεύομαι.',
            npcReaction: 'Οκ, αντίο.',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Δεν ξέρω, δεν είμαι καλή σε αυτά...',
            npcReaction: 'Τέλος πάντων, άστο.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Αν θες, πάμε μια βόλτα εδώ κοντά το απόγευμα που ξέρει πού είσαι, και ετοιμάζουμε κάτι ωραίο για το Σάββατο.',
            npcReaction: 'Έχεις δίκιο, δεν αξίζει το άγχος. Πάμε για μια γρήγορη βόλτα εδώ κοντά!',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
    ],
  },
  {
    id: 3,
    npcName: 'Σοφία',
    avatar: {
      skinTone: 'olive',
      hairStyle: 'sleek-straight',
      hairColor: 'cherry',
      eyeStyle: 'lashes',
      outfit: 'blazer-casual',
      outfitColor: 'charcoal',
      shoes: 'sneakers',
      shoesColor: 'teal',
      accessory: 'crossbody-bag',
    },
    title: 'Κοροϊδία στο ομαδικό chat',
    context:
      'Στο ομαδικό chat της παρέας, η Σοφία στέλνει ένα αστείο βίντεο κοροϊδεύοντας μια άλλη κοπέλα και σε κάνει tag για να γελάσεις κι εσύ.',
    keepPhraseSuggestion:
      'Μου αρέσει να γελάμε μαζί, αλλά δεν νιώθω άνετα να κοροϊδεύουμε κάποια. Ας αλλάξουμε θέμα!',
    rounds: [
      {
        npcPrompt:
          'Κοίτα τι ανέβασε αυτή, χαχα! Πες κι εσύ κάτι στο group, μην κάνεις την αθώα!',
        options: [
          {
            type: 'yield',
            text: 'Χαχα ναι, όντως λίγο αστείο... (βάζεις ένα emoji γέλιου)',
            npcReaction: 'Είδες; Έχει πολλή πλάκα σήμερα το chat!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Είστε πολύ κακές όλες εδώ μέσα, αηδία κατάντησε!',
            npcReaction: 'Ωχ, ήρεμα! Μια πλάκα κάναμε, μην κάνεις έτσι.',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: '(Το αφήνεις στο «διαβάστηκε» και δεν απαντάς τίποτα)',
            npcReaction: 'Έλα μωρέ, γιατί δεν μιλάς; Σε βλέπουμε ότι το είδες.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Κορίτσια, δεν νιώθω άνετα να σχολιάζουμε έτσι κάποια. Πάμε να δούμε τι θα φορέσουμε αύριο;',
            npcReaction: 'Εντάξει, δίκιο έχεις, ας το αφήσουμε. Λοιπόν, αύριο τι λέτε να βάλουμε;',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Έλα τώρα, σιγά μη θιχτεί — πλάκα μεταξύ μας είναι, δεν το βλέπει καν!',
        options: [
          {
            type: 'yield',
            text: 'Καλά ναι, αφού δεν το βλέπει, πάω πάσο...',
            npcReaction: 'Μπράβο, χαλάρωσε λίγο!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Δεν με νοιάζει, εμένα με εκνευρίζει αυτό που κάνετε!',
            npcReaction: 'Καλά, κάνουμε chat μόνες μας τότε.',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Οκ... τέλος πάντων, θα μπω πιο μετά.',
            npcReaction: 'Καλά, όπως θες.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Ακόμα κι αν δεν το βλέπει, εμένα δεν μου αρέσει να συμμετέχω σε αυτό. Στέλνω το τραγούδι που λέγαμε πριν!',
            npcReaction: 'Οκ σεβαστό! Στείλε το τραγούδι, το έψαχνα από χθες.',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
      {
        npcPrompt:
          'Τι θα κάνουμε το Σάββατο εμείς; Θες να βρεθούμε;',
        options: [
          {
            type: 'yield',
            text: 'Ναι μέσα, αρκεί να μην αρχίσετε να λέτε κι άλλα τέτοια.',
            npcReaction: 'Οκ, θα δούμε!',
            friendshipDelta: 1,
            selfValueDelta: -2,
          },
          {
            type: 'blunt',
            text: 'Αν είναι να κουτσομπολεύετε κόσμο, καλύτερα όχι.',
            npcReaction: 'Να σαι καλά, καλό Σάββατο...',
            friendshipDelta: -2,
            selfValueDelta: 1,
          },
          {
            type: 'avoid',
            text: 'Θα δω το πρόγραμμά μου και θα στείλω αργότερα.',
            npcReaction: 'Όπως νομίζεις.',
            friendshipDelta: -1,
            selfValueDelta: -1,
          },
          {
            type: 'clean_alt',
            text: 'Ναι, πολύ ευχαρίστως! Πάμε για παγωτό και επιτραπέζια — χωρίς chat δράματα!',
            npcReaction: 'Χαχα συμφωνώ, παγωτό και επιτραπέζια τέλεια ιδέα!',
            friendshipDelta: 2,
            selfValueDelta: 2,
          },
        ],
      },
    ],
  },
];

/**
 * Deterministic shuffle per scenario & round so options never appear in a fixed predictable order,
 * and never display reply type labels on screen.
 */
export function getShuffledRoundOptions(
  scenarioId: number,
  roundIndex: number,
  options: SayNoReplyOption[]
): SayNoReplyOption[] {
  const orders: number[][] = [
    [3, 0, 2, 1],
    [1, 3, 0, 2],
    [2, 1, 3, 0],
    [0, 2, 1, 3],
  ];
  const pattern = orders[(scenarioId * 3 + roundIndex) % orders.length];
  return pattern.map((idx) => options[idx]);
}
