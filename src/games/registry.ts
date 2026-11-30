import { HelpStep } from '../components/help/HelpModal';
import { XP_CONFIG } from '../config/xpConfig';
import { MY_CRITERIA_HELP } from './my-criteria/data';
import { MIRROR_OR_WARNING_HELP } from './mirror-or-warning/data';
import { SAY_NO_HELP } from './say-no-keep-friendship/data';
import { TEAM_HELP } from './whos-on-my-team/data';
import { JAR_OF_ROCKS_HELP } from './jar-of-rocks/data';
import { EISENHOWER_HELP } from './eisenhower-matrix/data';
import { PARETO_HELP } from './pareto-80-20/data';
import { HOURS_168_HELP } from './hours-168/data';
import { TWO_GOOD_THINGS_HELP } from './two-good-things/data';
import { SUCCESS_CYCLE_HELP } from './success-cycle/data';
import { INNER_CRITIC_HELP } from './inner-critic/data';
import { FAILURE_LAB_HELP } from './failure-lab/data';
import { HOW_TO_TELL_BAD_NEWS_HELP } from './how-to-tell-bad-news/data';
import {
  BARS_DASHBOARD_HELP,
  ENERGY_BARS_HELP,
  RELATIONSHIP_ACCOUNTS_HELP,
  WHAT_IF_SIMULATOR_HELP,
} from './my-bars/data';
import { THREE_CIRCLES_HELP } from './three-circles/data';
import { STATE_BREAKER_HELP } from './state-breaker/data';
import { WHAT_DO_I_NEED_HELP } from './what-do-i-need/data';

export type PlayableGameId =
  | 'my_criteria'
  | 'mirror_or_warning'
  | 'say_no_keep_friendship'
  | 'whos_on_my_team'
  | 'jar_of_rocks'
  | 'eisenhower_matrix'
  | 'pareto_80_20'
  | 'hours_168'
  | 'two_good_things'
  | 'success_cycle'
  | 'inner_critic'
  | 'failure_lab'
  | 'how_to_tell_bad_news'
  | 'relationship_accounts'
  | 'energy_bars'
  | 'bars_dashboard'
  | 'what_if_simulator'
  | 'three_circles'
  | 'state_breaker'
  | 'what_do_i_need';

export interface GameModuleDefinition {
  id: PlayableGameId;
  chapterId: string;
  orderInChapter: number;
  orderLabel?: string;
  title: string;
  subtitle: string;
  themeTag: string;
  estimatedMinutes: number;
  xpReward: number;
  available: boolean;
  help: {
    gameTitle: string;
    steps: HelpStep[];
    exampleText: string;
  };
}

export interface ChapterDefinition {
  id: string;
  title: string;
  subtitle: string;
  suggestedOrderNote?: string;
  available: boolean;
  games: GameModuleDefinition[];
}

export const GAME_MODULES: GameModuleDefinition[] = [
  {
    id: 'my_criteria',
    chapterId: 'friends',
    orderInChapter: 1,
    title: 'Τα κριτήριά μου',
    subtitle:
      'Ανακάλυψε ποιες αξίες μετρούν πραγματικά για σένα στις φιλίες σου και πού ταιριάζετε ή διαφέρετε.',
    themeTag: 'Αυτογνωσία & Αξίες',
    estimatedMinutes: XP_CONFIG.GAMES.my_criteria.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.my_criteria.displayTotalXp,
    available: true,
    help: MY_CRITERIA_HELP,
  },
  {
    id: 'mirror_or_warning',
    chapterId: 'friends',
    orderInChapter: 2,
    title: 'Καθρέφτης ή προειδοποίηση',
    subtitle:
      'Παρατήρησε 6 συμπεριφορές φίλων, δες τι συμβαίνει με τον καιρό και διάλεξε τι θέλεις να μιμείσαι εσύ.',
    themeTag: 'Παρατήρηση & Επιλογές',
    estimatedMinutes: XP_CONFIG.GAMES.mirror_or_warning.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.mirror_or_warning.displayTotalXp,
    available: true,
    help: MIRROR_OR_WARNING_HELP,
  },
  {
    id: 'say_no_keep_friendship',
    chapterId: 'friends',
    orderInChapter: 3,
    title: 'Πες όχι, κράτα τη φιλία',
    subtitle:
      'Εξασκήσου σε 3 δύσκολες συζητήσεις για να λες «όχι» με ηρεμία, κρατώντας και τη φιλία και όσα μετρούν για σένα.',
    themeTag: 'Όρια & Επικοινωνία',
    estimatedMinutes: XP_CONFIG.GAMES.say_no_keep_friendship.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.say_no_keep_friendship.displayTotalXp,
    available: true,
    help: SAY_NO_HELP,
  },
  {
    id: 'whos_on_my_team',
    chapterId: 'friends',
    orderInChapter: 4,
    title: 'Ποιος είναι στην ομάδα μου;',
    subtitle:
      'Διάλεξε 5 φίλες από 12 χαρακτήρες και δες το πορτρέτο των αξιών που προσελκύεις γύρω σου.',
    themeTag: 'Ομάδα & Μαγκνητισμός',
    estimatedMinutes: XP_CONFIG.GAMES.whos_on_my_team.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.whos_on_my_team.displayTotalXp,
    available: true,
    help: TEAM_HELP,
  },
  // Chapter: Προτεραιότητες
  {
    id: 'jar_of_rocks',
    chapterId: 'priorities',
    orderInChapter: 1,
    orderLabel: 'Α',
    title: 'Το βάζο με τις πέτρες',
    subtitle:
      'Διάλεξε τις 4 μεγάλες πέτρες σου και δες στην πράξη πώς χωράνε όλα στο βάζο όταν μπαίνουν πρώτες.',
    themeTag: 'Μεγάλες Πέτρες',
    estimatedMinutes: XP_CONFIG.GAMES.jar_of_rocks.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.jar_of_rocks.displayTotalXp,
    available: true,
    help: JAR_OF_ROCKS_HELP,
  },
  {
    id: 'eisenhower_matrix',
    chapterId: 'priorities',
    orderInChapter: 2,
    orderLabel: 'Β',
    title: 'Μήτρα Επείγοντος / Σημαντικού',
    subtitle:
      'Κατέβασε 20 κάρτες σε 4 κουτιά με τον δικό σου ρυθμό — χωρίς «σωστό» και «λάθος», μόνο επίγνωση.',
    themeTag: 'Επείγον vs Σημαντικό',
    estimatedMinutes: XP_CONFIG.GAMES.eisenhower_matrix.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.eisenhower_matrix.displayTotalXp,
    available: true,
    help: EISENHOWER_HELP,
  },
  {
    id: 'pareto_80_20',
    chapterId: 'priorities',
    orderInChapter: 3,
    orderLabel: 'Γ',
    title: 'Ο κανόνας 80/20',
    subtitle:
      'Διάλεξε 1 στόχο και ξεχώρισε τις 3 κινήσεις που φέρνουν τη μεγαλύτερη διαφορά μέσα στην εβδομάδα.',
    themeTag: 'Εστίαση & Επιλογή',
    estimatedMinutes: XP_CONFIG.GAMES.pareto_80_20.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.pareto_80_20.displayTotalXp,
    available: true,
    help: PARETO_HELP,
  },
  {
    id: 'hours_168',
    chapterId: 'priorities',
    orderInChapter: 4,
    orderLabel: 'Δ',
    title: '168 ώρες',
    subtitle:
      'Χαρτογράφησε τις 168 ώρες της εβδομάδας σου και δοκίμασε να μετακινήσεις μόλις 2 ώρες εκεί που θες.',
    themeTag: 'Χάρτης Εβδομάδας',
    estimatedMinutes: XP_CONFIG.GAMES.hours_168.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.hours_168.displayTotalXp,
    available: true,
    help: HOURS_168_HELP,
  },
  {
    id: 'two_good_things',
    chapterId: 'priorities',
    orderInChapter: 5,
    orderLabel: 'Ε',
    title: 'Δύο καλά πράγματα, μία ώρα',
    subtitle:
      'Έξι αληθινά διλήμματα όπου συγκρούονται δύο καλά πράγματα — τι κερδίζεις, τι χάνεις και ποιες αξίες σε οδηγούν.',
    themeTag: 'Διλήμματα & Αξίες',
    estimatedMinutes: XP_CONFIG.GAMES.two_good_things.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.two_good_things.displayTotalXp,
    available: true,
    help: TWO_GOOD_THINGS_HELP,
  },
  // Chapter: Φόβος αποτυχίας και γονείς
  {
    id: 'success_cycle',
    chapterId: 'fear_of_failure',
    orderInChapter: 1,
    orderLabel: 'Α',
    title: 'Ο κύκλος της επιτυχίας',
    subtitle:
      'Δες πώς συνδέονται Πεποίθηση → Δράση → Αποτέλεσμα σε 3 ιστορίες και άλλαξε έναν κρίκο για να δεις τι αλλάζει.',
    themeTag: 'Πεποίθηση & Δράση',
    estimatedMinutes: XP_CONFIG.GAMES.success_cycle.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.success_cycle.displayTotalXp,
    available: true,
    help: SUCCESS_CYCLE_HELP,
  },
  {
    id: 'inner_critic',
    chapterId: 'fear_of_failure',
    orderInChapter: 2,
    orderLabel: 'Β',
    title: 'Ο Εσωτερικός Κριτής',
    subtitle:
      'Απάντησε σε 5 γνώριμες εσωτερικές φράσεις και δες πώς η φωνούλα μικραίνει όταν της μιλάς με ρεαλισμό και καλοσύνη.',
    themeTag: 'Εσωτερικός Διάλογος',
    estimatedMinutes: XP_CONFIG.GAMES.inner_critic.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.inner_critic.displayTotalXp,
    available: true,
    help: INNER_CRITIC_HELP,
  },
  {
    id: 'failure_lab',
    chapterId: 'fear_of_failure',
    orderInChapter: 3,
    orderLabel: 'Γ',
    title: 'Εργαστήριο αποτυχιών',
    subtitle:
      'Ξεχώρισε τα γεγονότα από τις κρίσεις, βρες τι ελέγχεις και κράτα τα δικά σου μαθήματα στη Βιβλιοθήκη.',
    themeTag: 'Μάθηση & Έλεγχος',
    estimatedMinutes: XP_CONFIG.GAMES.failure_lab.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.failure_lab.displayTotalXp,
    available: true,
    help: FAILURE_LAB_HELP,
  },
  {
    id: 'how_to_tell_bad_news',
    chapterId: 'fear_of_failure',
    orderInChapter: 4,
    orderLabel: 'Δ',
    title: 'Πώς να πω τα άσχημα νέα',
    subtitle:
      'Εξασκήσου σε 3 ρεαλιστικές συζητήσεις με NPC γονιό για να εκφράζεσαι καθαρά, με σεβασμό και σχέδιο.',
    themeTag: 'Ειλικρινής Επικοινωνία',
    estimatedMinutes: XP_CONFIG.GAMES.how_to_tell_bad_news.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.how_to_tell_bad_news.displayTotalXp,
    available: true,
    help: HOW_TO_TELL_BAD_NEWS_HELP,
  },
  // Chapter: Οι μπάρες μου
  {
    id: 'relationship_accounts',
    chapterId: 'bars',
    orderInChapter: 1,
    orderLabel: 'Α',
    title: 'Ο λογαριασμός των σχέσεων',
    subtitle:
      'Κατέγραψε τι προσφέρεις εσύ σε NPC πρόσωπα από τη ζωή σου (χωρίς κανένας να βλέπει), με mini κουίζ και πορεία 8 εβδομάδων.',
    themeTag: 'Σχέσεις & Φροντίδα',
    estimatedMinutes: XP_CONFIG.GAMES.relationship_accounts.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.relationship_accounts.displayTotalXp,
    available: true,
    help: RELATIONSHIP_ACCOUNTS_HELP,
  },
  {
    id: 'energy_bars',
    chapterId: 'bars',
    orderInChapter: 2,
    orderLabel: 'Β',
    title: 'Οι μπάρες ενέργειας',
    subtitle:
      'Πρωινό check-in ύπνου, δραστηριότητες μέσα στη μέρα για Σώμα, Νου, Συναισθήματα, Νόημα και ήρεμος απολογισμός.',
    themeTag: 'Ενέργεια & Ξεκούραση',
    estimatedMinutes: XP_CONFIG.GAMES.energy_bars.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.energy_bars.displayTotalXp,
    available: true,
    help: ENERGY_BARS_HELP,
  },
  {
    id: 'bars_dashboard',
    chapterId: 'bars',
    orderInChapter: 3,
    orderLabel: 'Γ',
    title: 'Όλες οι μπάρες μαζί',
    subtitle:
      'Μία καθαρή, ήρεμη οθόνη με όλη την πορεία σου στις σχέσεις, τη σημερινή ενέργεια, τον μ.ό. 7 ημερών και τις 5 τελευταίες κινήσεις.',
    themeTag: 'Συνολική Εικόνα',
    estimatedMinutes: XP_CONFIG.GAMES.bars_dashboard.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.bars_dashboard.displayTotalXp,
    available: true,
    help: BARS_DASHBOARD_HELP,
  },
  {
    id: 'what_if_simulator',
    chapterId: 'bars',
    orderInChapter: 4,
    orderLabel: 'Δ',
    title: 'Τι θα γινόταν αν;',
    subtitle:
      'Δοκίμασε εκτιμήσεις με αχνές μπάρες πριν αποφασίσεις: «Το έκανα», «Θα το κάνω αργότερα» ή «Δεν θα το κάνω».',
    themeTag: 'Προσομοίωση & Πλάνο',
    estimatedMinutes: XP_CONFIG.GAMES.what_if_simulator.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.what_if_simulator.displayTotalXp,
    available: true,
    help: WHAT_IF_SIMULATOR_HELP,
  },
  // Chapter: Ηρεμία και αυτογνωσία
  {
    id: 'three_circles',
    chapterId: 'calm',
    orderInChapter: 1,
    orderLabel: 'Α',
    title: 'Τρεις κύκλοι',
    subtitle:
      'Βάλε 20 καθημερινές ανησυχίες στο «Ελέγχω εγώ», στο «Μπορώ να επηρεάσω» ή στο «Απλά με απασχολεί» και βρες ένα μικρό βήμα.',
    themeTag: 'Έλεγχος & Ενέργεια',
    estimatedMinutes: XP_CONFIG.GAMES.three_circles.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.three_circles.displayTotalXp,
    available: true,
    help: THREE_CIRCLES_HELP,
  },
  {
    id: 'state_breaker',
    chapterId: 'calm',
    orderInChapter: 2,
    orderLabel: 'Β',
    title: 'State Breaker',
    subtitle:
      'Ένα ήπιο mini-game 2–3 λεπτών με αναπνοή (4″/6″), στάση σώματος και ερώτηση εστίασης — συνδέεται και με την Ενέργεια Ε10.',
    themeTag: 'Παύση & Ηρεμία',
    estimatedMinutes: XP_CONFIG.GAMES.state_breaker.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.state_breaker.displayTotalXp,
    available: true,
    help: STATE_BREAKER_HELP,
  },
  {
    id: 'what_do_i_need',
    chapterId: 'calm',
    orderInChapter: 3,
    orderLabel: 'Γ',
    title: 'Τι χρειάζομαι;',
    subtitle:
      'Δες ποιες από τις 6 ανθρώπινες ανάγκες φαίνονται πιο έντονες τώρα μέσα από 12 καταστάσεις και ένα γράφημα σκέψης.',
    themeTag: '6 Ανάγκες',
    estimatedMinutes: XP_CONFIG.GAMES.what_do_i_need.estimatedMinutes,
    xpReward: XP_CONFIG.GAMES.what_do_i_need.displayTotalXp,
    available: true,
    help: WHAT_DO_I_NEED_HELP,
  },
];

/**
 * Chapter-based modular registry.
 * Future chapters can be enabled by adding their game modules and setting available: true.
 */
export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'friends',
    title: 'Φίλοι',
    subtitle:
      'Τέσσερις σύντομες προκλήσεις για τις αξίες, τα όρια και τους ανθρώπους γύρω σου.',
    available: true,
    games: GAME_MODULES.filter((g) => g.chapterId === 'friends'),
  },
  {
    id: 'priorities',
    title: 'Προτεραιότητες',
    subtitle:
      'Όλα χωράνε στο βάζο αν μπουν πρώτες οι μεγάλες πέτρες — χωρίς ενοχές για τον ελεύθερο χρόνο.',
    suggestedOrderNote:
      'Προτεινόμενη σειρά: Α → Β → Γ → Δ → Ε (μπορείς να ξεκινήσεις από όποιο παιχνίδι θέλεις)',
    available: true,
    games: GAME_MODULES.filter((g) => g.chapterId === 'priorities'),
  },
  {
    id: 'fear_of_failure',
    title: 'Φόβος αποτυχίας και γονείς',
    subtitle:
      'Τι ελέγχεις εσύ όταν φοβάσαι το λάθος, πώς μιλάς στην εσωτερική φωνούλα και πώς λες δύσκολα νέα με ειλικρίνεια.',
    suggestedOrderNote:
      'Προτεινόμενη σειρά: Α → Β → Γ → Δ (μπορείς να ξεκινήσεις από όποιο παιχνίδι θέλεις)',
    available: true,
    games: GAME_MODULES.filter((g) => g.chapterId === 'fear_of_failure'),
  },
  {
    id: 'bars',
    title: 'Οι μπάρες μου',
    subtitle:
      'Οι μπάρες είναι ένα εργαλείο σκέψης, όχι μέτρηση της πραγματικότητας.',
    available: true,
    games: GAME_MODULES.filter((g) => g.chapterId === 'bars'),
  },
  {
    id: 'calm',
    title: 'Ηρεμία και αυτογνωσία',
    subtitle:
      'Απλά εργαλεία για το τι ελέγχεις, πώς παίρνεις μια γρήγορη ανάσα και τι χρειάζεσαι αυτή τη στιγμή.',
    available: true,
    games: GAME_MODULES.filter((g) => g.chapterId === 'calm'),
  },
];

export function getGameModule(gameId: string): GameModuleDefinition | undefined {
  return GAME_MODULES.find((g) => g.id === gameId);
}

