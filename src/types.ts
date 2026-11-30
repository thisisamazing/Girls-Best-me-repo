export type AvatarExpression =
  | 'neutral'
  | 'happy'
  | 'dance'
  | 'crown-funny-1'
  | 'crown-funny-2'
  | 'crown-funny-3';

export interface AvatarConfig {
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  eyeStyle: string;
  outfit: string;
  outfitColor: string;
  shoes: string;
  shoesColor: string;
  accessory: string;
}

export interface PlayerProfile {
  uid: string;
  displayName: string;
  xp: number;
  level: number;
  avatar: AvatarConfig;
  helpSeenGames: string[];
  completedGames: string[];
  closingCommitment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ValueRating {
  valueId: string;
  score: number | null; // 1..5 or null for "Δεν ξέρω"
}

export type SituationFrequency = 'Συχνά' | 'Μερικές φορές' | 'Σπάνια' | 'Δεν ξέρω';
export type SituationFeeling =
  | 'Με ενοχλεί πολύ'
  | 'Κάπως'
  | 'Μου είναι αδιάφορο'
  | 'Μου αρέσει';

export interface SituationAnswer {
  situationId: number;
  frequency: SituationFrequency;
  feeling: SituationFeeling;
}

export interface NpcFriend {
  uid: string;
  id: string;
  name: string;
  note: string;
  avatar: AvatarConfig;
  ratings: ValueRating[];
  situations: SituationAnswer[];
  ratedComplete: boolean;
  situationsComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MyCriteriaReflections {
  q1: string;
  q2: string;
  q3: string;
}

export interface MyCriteriaState {
  uid: string;
  step: number; // 1..7 (1=Help/Intro, 2=Pick 5 Values, 3=NPC Friends, 4=Rate Method A, 5=Situations Method B, 6=Results & Reflections, 7=Closing)
  selectedValues: string[];
  reflections: MyCriteriaReflections;
  closingCommitment: string;
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

export type QuoteConfidence = 'Α' | 'Β' | 'Ω';

export interface QuoteItem {
  id: number;
  theme: string;
  text: string;
  author: string;
  source: string;
  confidence: QuoteConfidence;
}

export interface PlayerQuotesState {
  uid: string;
  seenQuoteIds: number[];
  cycleSeenQuoteIds: number[];
  favoriteQuoteIds: number[];
  updatedAt?: unknown;
}

export interface LibraryCard {
  uid: string;
  id: string;
  gameId: string;
  title: string;
  subtitle: string;
  commitmentText: string;
  xpAwarded: number;
  avatar: AvatarConfig;
  expression: string;
  quoteId?: number;
  quoteText?: string;
  quoteAuthor?: string;
  quoteConfidence?: QuoteConfidence;
  createdAt?: unknown;
}

export interface InvitedEmailEntry {
  email: string;
  label: string;
  addedBy: string;
  createdAt?: unknown;
}

export type CelebrationLevel = 'small' | 'medium' | 'big';

export interface CelebrationPayload {
  level: CelebrationLevel;
  title: string;
  message: string;
  xpEarned: number;
  gameId?: string;
  quote?: QuoteItem;
  saveToLibrary?: {
    gameId: string;
    title: string;
    subtitle: string;
    commitmentText: string;
  };
}

// --- Game 2: Mirror or Warning ("Καθρέφτης ή προειδοποίηση") ---

export type MirrorChoice = 'mimoumai' | 'apofeugo' | 'exartatai';

export interface MirrorStoryEntry {
  storyId: number;
  choice: MirrorChoice | '';
  dependsOnNote: string; // max 200 chars ("Από τι εξαρτάται;")
  reflectionNote: string; // max 300 chars
  revealed: boolean;
  completed: boolean;
}

export interface MirrorOrWarningState {
  uid: string;
  step: number; // 1 = stories, 2 = summary, 3 = closing
  currentStoryIndex: number; // 0..5
  stories: MirrorStoryEntry[];
  closingChoice: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// --- Game 3: Say No, Keep the Friendship ("Πες όχι, κράτα τη φιλία") ---

export type SayNoReplyType =
  | 'yield' // Παραχωρώ: Φιλία +1, Αξίες -2
  | 'blunt' // Αρνούμαι απότομα: Φιλία -2, Αξίες +1
  | 'avoid' // Αγνοώ / αποφεύγω: Φιλία -1, Αξίες -1
  | 'clean_alt'; // Καθαρό όχι + εναλλακτική: Φιλία +2, Αξίες +2

export interface SayNoScenarioProgress {
  scenarioId: number; // 1..3
  currentRound: number; // 0..2 (3 rounds), 3 = scenario end reflection
  friendshipScore: number; // 0..10
  selfValueScore: number; // 0..10
  selectedReplies: SayNoReplyType[]; // length 0..3
  reflectionNote: string; // max 300 chars
  completed: boolean;
  retriedCount: number;
}

export interface SayNoKeepFriendshipState {
  uid: string;
  step: number; // 1 = scenarios, 2 = summary, 3 = closing
  activeScenarioIndex: number; // 0..2
  scenarios: SayNoScenarioProgress[];
  closingPhrase: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// --- Game 4: Who's on My Team? ("Ποιος είναι στην ομάδα μου;") ---

export interface WhosOnMyTeamReflections {
  q1: string; // max 400
  q2: string; // max 400
  q3: string; // max 400
}

export interface WhosOnMyTeamState {
  uid: string;
  step: number; // 1 = pick 5 NPCs, 2 = team portrait & reflections, 3 = closing
  selectedNpcIds: string[]; // max 5
  fallbackValues: string[]; // max 5 (used only if Game 1 has < 5 values)
  reflections: WhosOnMyTeamReflections;
  closingCommitment: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// --- Chapter: Προτεραιότητες (5 Games) ---

// Game A: "Το βάζο με τις πέτρες"
export interface JarOfRocksState {
  uid: string;
  step: number; // 1 = pick 4 rocks, 2 = round 1, 3 = round 2 + reveal, 4 = closing
  bigRocks: string[]; // up to 4 labels, max 40 chars each
  customRock: string; // max 40 chars
  round1Order: string[]; // up to 13 item IDs
  round1OverflowCount: number; // 0..13
  round2Order: string[]; // up to 13 item IDs
  round2AllFit: boolean;
  rarestRock: string; // max 40 chars
  closingNote: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game B: "Μήτρα Επείγοντος / Σημαντικού"
export interface EisenhowerPlacement {
  cardId: number; // 1..20
  box: number; // 1..4
  reason: string; // max 60 chars
  dependsNote: string; // max 150 chars
}

export interface EisenhowerMatrixState {
  uid: string;
  step: number; // 1 = sort 20 cards, 2 = summary + box 2 idea, 3 = closing
  placements: EisenhowerPlacement[];
  desiredBox: number; // 0..4
  closingNote: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game C: "Ο κανόνας 80/20"
export interface Pareto8020State {
  uid: string;
  step: number; // 1 = pick goal, 2 = pick 3 cards, 3 = reveal bars, 4 = reflection & closing
  selectedGoalId: string; // max 40 chars
  selectedCardIds: string[]; // up to 3, max 40 chars each
  revealedImpact: boolean;
  weeklyExperiment: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game D: "168 ώρες"
export interface Hours168FixedBlocks {
  sleep: number; // default 56
  school: number; // default 35
  commute: number; // default 5
  mealsCare: number; // default 14
  activities: number; // default 0
}

export interface Hours168FlexibleBlocks {
  study: number;
  friends: number;
  socialMedia: number;
  family: number;
  hobby: number;
  rest: number;
}

export interface Hours168State {
  uid: string;
  step: number; // 1 = week puzzle, 2 = 2h experiment + concrete step, 3 = done
  fixedHours: Hours168FixedBlocks;
  flexibleHours: Hours168FlexibleBlocks;
  moveFrom: string; // max 40 chars
  moveTo: string; // max 40 chars
  experimentSimulated: boolean;
  concreteStep: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game E: "Δύο καλά πράγματα, μία ώρα"
export interface TwoGoodDilemmaEntry {
  dilemmaId: number; // 1..6
  chosenOptionId: string; // max 30 chars
  servedValueId: string; // max 40 chars
  note: string; // max 200 chars
  completed: boolean;
}

export interface TwoGoodThingsState {
  uid: string;
  step: number; // 1 = 6 dilemmas, 2 = summary, 3 = closing
  currentDilemmaIndex: number; // 0..5
  dilemmas: TwoGoodDilemmaEntry[];
  closingCommitment: string; // max 200 chars
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// --- Chapter: Φόβος αποτυχίας και γονείς (Games A, B, C, D) ---

// Game A: "Ο κύκλος της επιτυχίας"
export interface SuccessCycleStoryEntry {
  storyId: number; // 1..3
  beliefFound: boolean;
  actionFound: boolean;
  chosenBeliefId: string; // max 30 chars
  completed: boolean;
}

export interface SuccessCycleState {
  uid: string;
  step: number; // 1 = 3 stories, 2 = personal cycle & closing, 3 = completed
  currentStoryIndex: number; // 0..2
  stories: SuccessCycleStoryEntry[];
  ownSituation: string; // max 150
  ownBelief: string; // max 150
  ownAction: string; // max 150
  ownResult: string; // max 150
  ownCycleSaved: boolean;
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game B: "Ο Εσωτερικός Κριτής"
export interface InnerCriticState {
  uid: string;
  step: number; // 1 = 5 rounds, 2 = closing reflection, 3 = completed
  currentRound: number; // 0..4
  criticSize: number; // 1..10 (starts at 5)
  roundChoices: string[]; // length <= 5, choice ids
  completedRounds: number[]; // indices 0..4
  mostFrequentPhraseId: string; // max 20
  friendReplyNote: string; // max 200
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// Game C: "Εργαστήριο αποτυχιών"
export interface FailureLabState {
  uid: string;
  totalDebriefs: number; // 0..500
  dailyDebriefDate: string; // YYYY-MM-DD (max 12)
  dailyDebriefCount: number; // 0..50
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

export interface FailureLabLesson {
  uid: string;
  id: string;
  mode: 'custom' | 'scenario';
  situation: string; // max 200
  facts: string; // max 250
  controlNote: string; // max 250
  nextStep: string; // max 250
  createdAt?: unknown;
}

// Game D: "Πώς να πω τα άσχημα νέα"
export type BadNewsParentPersonality = 'calm' | 'strict' | 'anxious';

export type BadNewsReplyType =
  | 'hide_lie' // Κρύβω / λέω ψέμα: Εμπιστοσύνη -2, Πώς νιώθω +1 τώρα, -1 μετά
  | 'defend_attack' // Αμύνομαι / επιτίθεμαι: Εμπιστοσύνη -1, Πώς νιώθω -1
  | 'blunt_sudden' // Αλήθεια ξαφνικά, χωρίς πλαίσιο: Εμπιστοσύνη 0, Πώς νιώθω 0
  | 'honest_ack_plan'; // Ειλικρινής + αναγνώριση + σχέδιο: Εμπιστοσύνη +2, Πώς νιώθω +2

export interface BadNewsScenarioProgress {
  scenarioId: number; // 1..3
  currentRound: number; // 0..3 (3 = end reflection)
  trustScore: number; // 0..10
  feelingScore: number; // 0..10
  delayedFeelingDebt: number; // 0..3
  selectedReplies: BadNewsReplyType[]; // length <= 3
  hardestPartChoice: string; // max 60
  reflectionNote: string; // max 250
  completed: boolean;
  retriedCount: number; // 0..50
}

export interface HowToTellBadNewsState {
  uid: string;
  step: number; // 1 = 3 scenarios, 2 = summary, 3 = closing
  parentPersonality: BadNewsParentPersonality | ''; // max 20
  activeScenarioIndex: number; // 0..2
  scenarios: BadNewsScenarioProgress[];
  closingNote: string; // max 200
  celebrationsEarned: string[];
  updatedAt?: unknown;
}

// --- Chapter: Οι μπάρες μου (Features A, B, C, D) ---

export type BarPersonRole =
  | 'Μαμά'
  | 'Μπαμπάς'
  | 'Αδερφός/Αδερφή'
  | 'Φίλη'
  | 'Άλλος';

export interface BarPerson {
  uid: string;
  id: string;
  name: string; // 1..50
  role: BarPersonRole;
  avatar: AvatarConfig;
  score: number; // 0..100, starts at 50
  importedFromFriendId: string; // max 128, '' if created directly
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EnergyDeltas {
  body: number;
  mind: number;
  emotion: number;
  meaning: number;
}

export interface BarLogEntry {
  uid: string;
  id: string;
  kind: 'relationship' | 'energy';
  date: string; // YYYY-MM-DD, max 12
  personId: string; // max 128, '' for energy
  personName: string; // max 50, '' for energy
  actionId: string; // 'R1'..'R18', 'R_CUSTOM', 'E1'..'E16' (max 20)
  actionTitle: string; // max 120
  points: number; // relationship points delta (-20..20) or 0
  energyDeltas: EnergyDeltas;
  presenceChoice: string; // max 40
  feelingChoice: string; // max 30
  note: string; // max 200
  createdAt?: unknown;
}

export type SleepCheckInOption = '' | '8plus' | '6to7' | 'under6';
export type EnergyBarDimension = 'body' | 'mind' | 'emotion' | 'meaning';

export interface EnergyDayState {
  uid: string;
  date: string; // YYYY-MM-DD (doc id)
  sleepChoice: SleepCheckInOption; // max 20
  body: number; // 0..100
  mind: number; // 0..100
  emotion: number; // 0..100
  meaning: number; // 0..100
  tomorrowFocus: EnergyBarDimension | ''; // max 20
  eodCompleted: boolean;
  updatedAt?: unknown;
}

export interface BarPlanItem {
  uid: string;
  id: string;
  kind: 'relationship' | 'energy';
  actionId: string; // max 20
  actionTitle: string; // max 120
  personId: string; // max 128
  personName: string; // max 50
  whyText: string; // max 200
  done: boolean;
  createdAt?: unknown;
}

export interface WeeklyBarSnapshot {
  weekKey: string; // YYYY-Www, max 12
  avgScore: number; // 0..100
}

export interface RelationshipAccountsState {
  uid: string;
  firstUsed: boolean;
  totalActionsLogged: number; // 0..10000
  bestOverallScore: number; // 0..100
  apologyOrHonestDone: boolean;
  weeklySnapshots: WeeklyBarSnapshot[]; // <= 8
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}

export interface EnergyBarsState {
  uid: string;
  firstUsed: boolean;
  completedDaysCount: number; // 0..1000
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}

export interface BarsDashboardState {
  uid: string;
  firstUsed: boolean;
  reflectionNote: string; // max 200
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}

export interface WhatIfSimulatorState {
  uid: string;
  firstUsed: boolean;
  triedCount: number; // 0..1000
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}

export interface RelationshipActionDef {
  id: string; // R1..R18
  title: string;
  points: number;
  why: string;
  group: 'covey_primary' | 'deposit' | 'withdrawal';
  keywords: string[];
}

export interface EnergyActivityDef {
  id: string; // E1..E16
  title: string;
  deltas: EnergyDeltas;
  why: string;
  isSleepOption?: boolean;
  keywords: string[];
}

// --- Chapter: Ηρεμία και αυτογνωσία (Games A, B, C) ---

export type CircleZone = 'control' | 'influence' | 'concern';

export interface ThreeCirclesPlacement {
  cardId: number; // 1..20
  zone: CircleZone;
}

export interface ThreeCirclesState {
  uid: string;
  step: number; // 1 = sort 20 cards, 2 = summary + 1 small step, 3 = closing
  placements: ThreeCirclesPlacement[]; // <= 20
  pickedConcernCardId: number; // 0..20
  smallStepNote: string; // max 200
  celebrationsEarned: string[]; // <= 10
  updatedAt?: unknown;
}

export type StateBreakerToolId =
  | 'breath_2m'
  | 'breath_3m_e10'
  | 'posture_30s'
  | 'focus_question'
  | 'all_three';

export interface StateBreakerRun {
  uid: string;
  id: string;
  date: string; // YYYY-MM-DD, max 12
  tool: StateBreakerToolId;
  beforeScore: number; // 0..10
  afterScore: number; // 0..10
  focusNote: string; // max 150
  createdAt?: unknown;
}

export interface StateBreakerState {
  uid: string;
  totalRuns: number; // 0..1000
  dailyDate: string; // max 12
  dailyXpRuns: number; // 0..50
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}

export type HumanNeedId =
  | 'certainty'
  | 'variety'
  | 'significance'
  | 'connection'
  | 'growth'
  | 'contribution';

export interface NeedScoresMap {
  certainty: number;
  variety: number;
  significance: number;
  connection: number;
  growth: number;
  contribution: number;
}

export interface WhatDoINeedResultSnapshot {
  date: string; // YYYY-MM-DD, max 12
  topNeeds: HumanNeedId[]; // length 2
  scores: NeedScoresMap;
  reflectionNote: string; // max 200
}

export interface WhatDoINeedReflections {
  q1Choice: string; // max 120
  q1Note: string; // max 200
  q2Choice: string; // max 120
  q2Note: string; // max 200
  q3Choice: string; // max 120
  q3Note: string; // max 200
}

export interface WhatDoINeedState {
  uid: string;
  step: number; // 1 = 12 situations, 2 = radar + reflection, 3 = closing
  currentQuestionIndex: number; // 0..11
  answers: string[]; // selected HumanNeedId for 0..11 (length <= 12)
  reflections: WhatDoINeedReflections;
  recentResults: WhatDoINeedResultSnapshot[]; // max 3
  celebrationsEarned: string[]; // <= 15
  updatedAt?: unknown;
}
