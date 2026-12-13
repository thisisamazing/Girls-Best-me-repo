import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ORGANIZER_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  DEFAULT_AVATAR,
  normalizeAvatar,
} from '../components/avatar/avatarOptions';
import {
  AvatarConfig,
  BadNewsParentPersonality,
  BadNewsScenarioProgress,
  BarLogEntry,
  BarPerson,
  BarPersonRole,
  BarPlanItem,
  BarsDashboardState,
  CircleZone,
  EisenhowerMatrixState,
  EisenhowerPlacement,
  EnergyBarDimension,
  EnergyBarsState,
  EnergyDayState,
  EnergyDeltas,
  FailureLabLesson,
  FailureLabState,
  Hours168FixedBlocks,
  Hours168FlexibleBlocks,
  Hours168State,
  HowToTellBadNewsState,
  HumanNeedId,
  InnerCriticState,
  InvitedEmailEntry,
  JarOfRocksState,
  LibraryCard,
  MirrorOrWarningState,
  MirrorStoryEntry,
  MyCriteriaState,
  NeedScoresMap,
  NpcFriend,
  Pareto8020State,
  PlayerProfile,
  PlayerQuotesState,
  QuoteItem,
  RelationshipAccountsState,
  SayNoKeepFriendshipState,
  SayNoScenarioProgress,
  SituationAnswer,
  SleepCheckInOption,
  StateBreakerRun,
  StateBreakerState,
  StateBreakerToolId,
  SuccessCycleState,
  SuccessCycleStoryEntry,
  ThreeCirclesPlacement,
  ThreeCirclesState,
  TwoGoodDilemmaEntry,
  TwoGoodThingsState,
  ValueRating,
  WeeklyBarSnapshot,
  WhatDoINeedReflections,
  WhatDoINeedResultSnapshot,
  WhatDoINeedState,
  WhatIfSimulatorState,
  WhosOnMyTeamState,
} from '../types';
import { formatQuoteAuthor } from '../utils/quotes';
import { getTodayDateKey } from '../games/my-bars/data';

export function isOrganizerEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === ORGANIZER_EMAIL);
}

export async function checkIsUserInvited(user: User): Promise<boolean> {
  const email = user.email?.trim().toLowerCase();
  if (!email || !user.emailVerified) return false;
  if (email === ORGANIZER_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'invitedEmails', email));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensurePlayerProfile(user: User): Promise<PlayerProfile> {
  const path = `players/${user.uid}`;
  const ref = doc(db, 'players', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as PlayerProfile;
    }
    const initialName = (user.displayName || 'Εξερευνήτρια').trim().slice(0, 60) || 'Εξερευνήτρια';
    const newProfile: PlayerProfile = {
      uid: user.uid,
      displayName: initialName,
      xp: 0,
      level: 1,
      avatar: DEFAULT_AVATAR,
      helpSeenGames: [],
      completedGames: [],
      closingCommitment: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, newProfile);
      const createdSnap = await getDoc(ref);
      return (createdSnap.data() as PlayerProfile) || newProfile;
    } catch (writeError) {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        return existingSnap.data() as PlayerProfile;
      }
      throw writeError;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePlayerProfile(
  uid: string,
  onData: (profile: PlayerProfile) => void
): () => void {
  const path = `players/${uid}`;
  return onSnapshot(
    doc(db, 'players', uid),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PlayerProfile);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function updatePlayerAvatar(
  uid: string,
  displayName: string,
  avatar: AvatarConfig
): Promise<void> {
  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      displayName: displayName.trim().slice(0, 60),
      avatar: normalizeAvatar(avatar),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markGameHelpSeen(
  uid: string,
  currentSeen: string[],
  gameId: string
): Promise<void> {
  if (currentSeen.includes(gameId)) return;
  const path = `players/${uid}`;
  try {
    const next = [...currentSeen, gameId].slice(0, 20);
    await updateDoc(doc(db, 'players', uid), {
      helpSeenGames: next,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePlayerProgress(
  uid: string,
  xp: number,
  completedGames: string[],
  closingCommitment: string
): Promise<void> {
  const path = `players/${uid}`;
  const clampedXp = Math.max(0, Math.min(100000, Math.floor(xp)));
  const level = Math.max(1, Math.min(100, Math.floor(clampedXp / 100) + 1));
  try {
    await updateDoc(doc(db, 'players', uid), {
      xp: clampedXp,
      level,
      completedGames: completedGames.slice(0, 20),
      closingCommitment: closingCommitment.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game 1: My Criteria ---

export async function ensureMyCriteriaState(uid: string): Promise<MyCriteriaState> {
  const path = `players/${uid}/games/my_criteria`;
  const ref = doc(db, 'players', uid, 'games', 'my_criteria');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as MyCriteriaState;
    }
    const initial: MyCriteriaState = {
      uid,
      step: 2,
      selectedValues: [],
      reflections: { q1: '', q2: '', q3: '' },
      closingCommitment: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMyCriteriaState(
  uid: string,
  onData: (state: MyCriteriaState) => void
): () => void {
  const path = `players/${uid}/games/my_criteria`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'my_criteria'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as MyCriteriaState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveMyCriteriaState(
  uid: string,
  patch: Partial<MyCriteriaState>
): Promise<void> {
  const path = `players/${uid}/games/my_criteria`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') cleanPatch.step = patch.step;
  if (Array.isArray(patch.selectedValues)) {
    cleanPatch.selectedValues = patch.selectedValues.slice(0, 5);
  }
  if (patch.reflections) {
    cleanPatch.reflections = {
      q1: (patch.reflections.q1 || '').slice(0, 600),
      q2: (patch.reflections.q2 || '').slice(0, 600),
      q3: (patch.reflections.q3 || '').slice(0, 600),
    };
  }
  if (typeof patch.closingCommitment === 'string') {
    cleanPatch.closingCommitment = patch.closingCommitment.slice(0, 500);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned.slice(0, 10);
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'my_criteria'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- NPC Friends ---

export function subscribeNpcFriends(
  uid: string,
  onData: (friends: NpcFriend[]) => void
): () => void {
  const path = `players/${uid}/npcFriends`;
  const q = query(collection(db, 'players', uid, 'npcFriends'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as NpcFriend);
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createNpcFriend(
  uid: string,
  name: string,
  note: string,
  avatar: AvatarConfig
): Promise<NpcFriend> {
  const friendId = `friend_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/npcFriends/${friendId}`;
  const friendDoc: NpcFriend = {
    uid,
    id: friendId,
    name: name.trim().slice(0, 50),
    note: note.trim().slice(0, 240),
    avatar: normalizeAvatar(avatar),
    ratings: [],
    situations: [],
    ratedComplete: false,
    situationsComplete: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'npcFriends', friendId), friendDoc);
    return friendDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNpcFriendDetails(
  uid: string,
  friendId: string,
  name: string,
  note: string,
  avatar: AvatarConfig
): Promise<void> {
  const path = `players/${uid}/npcFriends/${friendId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'npcFriends', friendId), {
      name: name.trim().slice(0, 50),
      note: note.trim().slice(0, 240),
      avatar: normalizeAvatar(avatar),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveNpcFriendRatings(
  uid: string,
  friendId: string,
  ratings: ValueRating[],
  ratedComplete: boolean
): Promise<void> {
  const path = `players/${uid}/npcFriends/${friendId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'npcFriends', friendId), {
      ratings: ratings.slice(0, 5),
      ratedComplete,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveNpcFriendSituations(
  uid: string,
  friendId: string,
  situations: SituationAnswer[],
  situationsComplete: boolean
): Promise<void> {
  const path = `players/${uid}/npcFriends/${friendId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'npcFriends', friendId), {
      situations: situations.slice(0, 6),
      situationsComplete,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNpcFriend(uid: string, friendId: string): Promise<void> {
  const path = `players/${uid}/npcFriends/${friendId}`;
  try {
    await deleteDoc(doc(db, 'players', uid, 'npcFriends', friendId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Library Snapshot Cards ---

export function subscribeLibraryCards(
  uid: string,
  onData: (cards: LibraryCard[]) => void
): () => void {
  const path = `players/${uid}/library`;
  const q = query(collection(db, 'players', uid, 'library'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as LibraryCard)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tB - tA;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createLibraryCard(
  uid: string,
  data: {
    gameId: string;
    title: string;
    subtitle: string;
    commitmentText: string;
    xpAwarded: number;
    avatar: AvatarConfig;
    quote?: QuoteItem;
  }
): Promise<void> {
  const cardId = `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/library/${cardId}`;
  const card: LibraryCard = {
    uid,
    id: cardId,
    gameId: data.gameId.slice(0, 40),
    title: data.title.slice(0, 100),
    subtitle: data.subtitle.slice(0, 240),
    commitmentText: data.commitmentText.slice(0, 500),
    xpAwarded: Math.max(0, Math.min(1000, Math.floor(data.xpAwarded))),
    avatar: normalizeAvatar(data.avatar),
    expression: 'crown-funny-2',
    ...(data.quote
      ? {
          quoteId: Math.max(1, Math.min(1000, Math.floor(data.quote.id))),
          quoteText: data.quote.text.slice(0, 500),
          quoteAuthor: formatQuoteAuthor(data.quote.author, data.quote.confidence).slice(0, 140),
          quoteConfidence: data.quote.confidence,
        }
      : {}),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'library', cardId), card);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Organizer Allow-List Management ---

export async function fetchInvitedEmails(): Promise<InvitedEmailEntry[]> {
  const path = 'invitedEmails';
  try {
    const snap = await getDocs(collection(db, 'invitedEmails'));
    return snap.docs.map((d) => d.data() as InvitedEmailEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addInvitedEmail(
  organizerUid: string,
  email: string,
  label: string
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const path = `invitedEmails/${normalized}`;
  try {
    await setDoc(doc(db, 'invitedEmails', normalized), {
      email: normalized,
      label: (label.trim() || 'Παίκτρια').slice(0, 60),
      addedBy: organizerUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeInvitedEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const path = `invitedEmails/${normalized}`;
  try {
    await deleteDoc(doc(db, 'invitedEmails', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Game 2: Mirror or Warning ("Καθρέφτης ή προειδοποίηση") ---

export function createDefaultMirrorStories(): MirrorStoryEntry[] {
  return [1, 2, 3, 4, 5, 6].map((storyId) => ({
    storyId,
    choice: '',
    dependsOnNote: '',
    reflectionNote: '',
    revealed: false,
    completed: false,
  }));
}

function sanitizeMirrorStories(stories: MirrorStoryEntry[]): MirrorStoryEntry[] {
  return stories.slice(0, 6).map((s, idx) => ({
    storyId: Math.max(1, Math.min(6, Math.floor(s.storyId || idx + 1))),
    choice: (s.choice || '').slice(0, 20) as MirrorStoryEntry['choice'],
    dependsOnNote: (s.dependsOnNote || '').slice(0, 200),
    reflectionNote: (s.reflectionNote || '').slice(0, 300),
    revealed: Boolean(s.revealed),
    completed: Boolean(s.completed),
  }));
}

export async function ensureMirrorOrWarningState(uid: string): Promise<MirrorOrWarningState> {
  const path = `players/${uid}/games/mirror_or_warning`;
  const ref = doc(db, 'players', uid, 'games', 'mirror_or_warning');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as MirrorOrWarningState;
    }
    const initial: MirrorOrWarningState = {
      uid,
      step: 1,
      currentStoryIndex: 0,
      stories: createDefaultMirrorStories(),
      closingChoice: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMirrorOrWarningState(
  uid: string,
  onData: (state: MirrorOrWarningState) => void
): () => void {
  const path = `players/${uid}/games/mirror_or_warning`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'mirror_or_warning'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as MirrorOrWarningState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveMirrorOrWarningState(
  uid: string,
  patch: Partial<MirrorOrWarningState>
): Promise<void> {
  const path = `players/${uid}/games/mirror_or_warning`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.currentStoryIndex === 'number') {
    cleanPatch.currentStoryIndex = Math.max(0, Math.min(5, Math.floor(patch.currentStoryIndex)));
  }
  if (Array.isArray(patch.stories)) {
    cleanPatch.stories = sanitizeMirrorStories(patch.stories);
  }
  if (typeof patch.closingChoice === 'string') {
    cleanPatch.closingChoice = patch.closingChoice.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'mirror_or_warning'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game 3: Say No, Keep the Friendship ("Πες όχι, κράτα τη φιλία") ---

export function createDefaultSayNoScenarios(): SayNoScenarioProgress[] {
  return [1, 2, 3].map((scenarioId) => ({
    scenarioId,
    currentRound: 0,
    friendshipScore: 5,
    selfValueScore: 5,
    selectedReplies: [],
    reflectionNote: '',
    completed: false,
    retriedCount: 0,
  }));
}

function sanitizeSayNoScenarios(
  scenarios: SayNoScenarioProgress[]
): SayNoScenarioProgress[] {
  return scenarios.slice(0, 3).map((s, idx) => ({
    scenarioId: Math.max(1, Math.min(3, Math.floor(s.scenarioId || idx + 1))),
    currentRound: Math.max(0, Math.min(3, Math.floor(s.currentRound || 0))),
    friendshipScore: Math.max(0, Math.min(10, Math.floor(s.friendshipScore ?? 5))),
    selfValueScore: Math.max(0, Math.min(10, Math.floor(s.selfValueScore ?? 5))),
    selectedReplies: Array.isArray(s.selectedReplies)
      ? s.selectedReplies.slice(0, 3).map((r) => String(r).slice(0, 20) as SayNoScenarioProgress['selectedReplies'][number])
      : [],
    reflectionNote: (s.reflectionNote || '').slice(0, 300),
    completed: Boolean(s.completed),
    retriedCount: Math.max(0, Math.min(50, Math.floor(s.retriedCount || 0))),
  }));
}

export async function ensureSayNoState(uid: string): Promise<SayNoKeepFriendshipState> {
  const path = `players/${uid}/games/say_no_keep_friendship`;
  const ref = doc(db, 'players', uid, 'games', 'say_no_keep_friendship');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as SayNoKeepFriendshipState;
    }
    const initial: SayNoKeepFriendshipState = {
      uid,
      step: 1,
      activeScenarioIndex: 0,
      scenarios: createDefaultSayNoScenarios(),
      closingPhrase: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSayNoState(
  uid: string,
  onData: (state: SayNoKeepFriendshipState) => void
): () => void {
  const path = `players/${uid}/games/say_no_keep_friendship`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'say_no_keep_friendship'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as SayNoKeepFriendshipState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveSayNoState(
  uid: string,
  patch: Partial<SayNoKeepFriendshipState>
): Promise<void> {
  const path = `players/${uid}/games/say_no_keep_friendship`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.activeScenarioIndex === 'number') {
    cleanPatch.activeScenarioIndex = Math.max(0, Math.min(2, Math.floor(patch.activeScenarioIndex)));
  }
  if (Array.isArray(patch.scenarios)) {
    cleanPatch.scenarios = sanitizeSayNoScenarios(patch.scenarios);
  }
  if (typeof patch.closingPhrase === 'string') {
    cleanPatch.closingPhrase = patch.closingPhrase.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'say_no_keep_friendship'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game 4: Who's on My Team? ("Ποιος είναι στην ομάδα μου;") ---

export async function ensureWhosOnMyTeamState(uid: string): Promise<WhosOnMyTeamState> {
  const path = `players/${uid}/games/whos_on_my_team`;
  const ref = doc(db, 'players', uid, 'games', 'whos_on_my_team');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as WhosOnMyTeamState;
    }
    const initial: WhosOnMyTeamState = {
      uid,
      step: 1,
      selectedNpcIds: [],
      fallbackValues: [],
      reflections: { q1: '', q2: '', q3: '' },
      closingCommitment: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeWhosOnMyTeamState(
  uid: string,
  onData: (state: WhosOnMyTeamState) => void
): () => void {
  const path = `players/${uid}/games/whos_on_my_team`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'whos_on_my_team'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as WhosOnMyTeamState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveWhosOnMyTeamState(
  uid: string,
  patch: Partial<WhosOnMyTeamState>
): Promise<void> {
  const path = `players/${uid}/games/whos_on_my_team`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (Array.isArray(patch.selectedNpcIds)) {
    cleanPatch.selectedNpcIds = patch.selectedNpcIds
      .slice(0, 5)
      .map((item) => String(item).slice(0, 40));
  }
  if (Array.isArray(patch.fallbackValues)) {
    cleanPatch.fallbackValues = patch.fallbackValues
      .slice(0, 5)
      .map((item) => String(item).slice(0, 40));
  }
  if (patch.reflections) {
    cleanPatch.reflections = {
      q1: (patch.reflections.q1 || '').slice(0, 400),
      q2: (patch.reflections.q2 || '').slice(0, 400),
      q3: (patch.reflections.q3 || '').slice(0, 400),
    };
  }
  if (typeof patch.closingCommitment === 'string') {
    cleanPatch.closingCommitment = patch.closingCommitment.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'whos_on_my_team'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Private Quotes History & Favorites ---

function sanitizeQuoteIdList(ids: number[]): number[] {
  return Array.from(
    new Set(
      ids
        .map((id) => Math.floor(Number(id)))
        .filter((id) => Number.isFinite(id) && id >= 1 && id <= 1000)
    )
  ).slice(0, 200);
}

export async function ensureQuotesState(uid: string): Promise<PlayerQuotesState> {
  const path = `players/${uid}/games/quotes_state`;
  const ref = doc(db, 'players', uid, 'games', 'quotes_state');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as PlayerQuotesState;
    }
    const initial: PlayerQuotesState = {
      uid,
      seenQuoteIds: [],
      cycleSeenQuoteIds: [],
      favoriteQuoteIds: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeQuotesState(
  uid: string,
  onData: (state: PlayerQuotesState) => void
): () => void {
  const path = `players/${uid}/games/quotes_state`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'quotes_state'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PlayerQuotesState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveSeenQuotes(
  uid: string,
  seenQuoteIds: number[],
  cycleSeenQuoteIds: number[]
): Promise<void> {
  const path = `players/${uid}/games/quotes_state`;
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'quotes_state'), {
      seenQuoteIds: sanitizeQuoteIdList(seenQuoteIds),
      cycleSeenQuoteIds: sanitizeQuoteIdList(cycleSeenQuoteIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveFavoriteQuotes(
  uid: string,
  favoriteQuoteIds: number[]
): Promise<void> {
  const path = `players/${uid}/games/quotes_state`;
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'quotes_state'), {
      favoriteQuoteIds: sanitizeQuoteIdList(favoriteQuoteIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Chapter: Προτεραιότητες (Games A, B, C, D, E)
// ============================================================================

// --- Game A: Jar of Rocks ("Το βάζο με τις πέτρες") ---

export async function ensureJarOfRocksState(uid: string): Promise<JarOfRocksState> {
  const path = `players/${uid}/games/jar_of_rocks`;
  const ref = doc(db, 'players', uid, 'games', 'jar_of_rocks');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as JarOfRocksState;
    }
    const initial: JarOfRocksState = {
      uid,
      step: 1,
      bigRocks: [],
      customRock: '',
      round1Order: [],
      round1OverflowCount: 0,
      round2Order: [],
      round2AllFit: false,
      rarestRock: '',
      closingNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeJarOfRocksState(
  uid: string,
  onData: (state: JarOfRocksState) => void
): () => void {
  const path = `players/${uid}/games/jar_of_rocks`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'jar_of_rocks'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as JarOfRocksState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveJarOfRocksState(
  uid: string,
  patch: Partial<JarOfRocksState>
): Promise<void> {
  const path = `players/${uid}/games/jar_of_rocks`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(4, Math.floor(patch.step)));
  }
  if (Array.isArray(patch.bigRocks)) {
    cleanPatch.bigRocks = patch.bigRocks
      .slice(0, 4)
      .map((r) => String(r).trim().slice(0, 40))
      .filter((r) => r.length > 0);
  }
  if (typeof patch.customRock === 'string') {
    cleanPatch.customRock = patch.customRock.slice(0, 40);
  }
  if (Array.isArray(patch.round1Order)) {
    cleanPatch.round1Order = patch.round1Order
      .slice(0, 13)
      .map((id) => String(id).slice(0, 50));
  }
  if (typeof patch.round1OverflowCount === 'number') {
    cleanPatch.round1OverflowCount = Math.max(
      0,
      Math.min(13, Math.floor(patch.round1OverflowCount))
    );
  }
  if (Array.isArray(patch.round2Order)) {
    cleanPatch.round2Order = patch.round2Order
      .slice(0, 13)
      .map((id) => String(id).slice(0, 50));
  }
  if (typeof patch.round2AllFit === 'boolean') {
    cleanPatch.round2AllFit = patch.round2AllFit;
  }
  if (typeof patch.rarestRock === 'string') {
    cleanPatch.rarestRock = patch.rarestRock.slice(0, 40);
  }
  if (typeof patch.closingNote === 'string') {
    cleanPatch.closingNote = patch.closingNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'jar_of_rocks'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game B: Eisenhower Matrix ("Μήτρα Επείγοντος / Σημαντικού") ---

function sanitizeEisenhowerPlacements(
  placements: EisenhowerPlacement[]
): EisenhowerPlacement[] {
  return placements.slice(0, 20).map((p) => ({
    cardId: Math.max(1, Math.min(20, Math.floor(p.cardId))),
    box: Math.max(1, Math.min(4, Math.floor(p.box))),
    reason: String(p.reason || '').slice(0, 60),
    dependsNote: String(p.dependsNote || '').slice(0, 150),
  }));
}

export async function ensureEisenhowerState(
  uid: string
): Promise<EisenhowerMatrixState> {
  const path = `players/${uid}/games/eisenhower_matrix`;
  const ref = doc(db, 'players', uid, 'games', 'eisenhower_matrix');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as EisenhowerMatrixState;
    }
    const initial: EisenhowerMatrixState = {
      uid,
      step: 1,
      placements: [],
      desiredBox: 0,
      closingNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeEisenhowerState(
  uid: string,
  onData: (state: EisenhowerMatrixState) => void
): () => void {
  const path = `players/${uid}/games/eisenhower_matrix`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'eisenhower_matrix'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as EisenhowerMatrixState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveEisenhowerState(
  uid: string,
  patch: Partial<EisenhowerMatrixState>
): Promise<void> {
  const path = `players/${uid}/games/eisenhower_matrix`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (Array.isArray(patch.placements)) {
    cleanPatch.placements = sanitizeEisenhowerPlacements(patch.placements);
  }
  if (typeof patch.desiredBox === 'number') {
    cleanPatch.desiredBox = Math.max(0, Math.min(4, Math.floor(patch.desiredBox)));
  }
  if (typeof patch.closingNote === 'string') {
    cleanPatch.closingNote = patch.closingNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'eisenhower_matrix'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game C: Pareto 80/20 ("Ο κανόνας 80/20") ---

export async function ensureParetoState(uid: string): Promise<Pareto8020State> {
  const path = `players/${uid}/games/pareto_80_20`;
  const ref = doc(db, 'players', uid, 'games', 'pareto_80_20');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as Pareto8020State;
    }
    const initial: Pareto8020State = {
      uid,
      step: 1,
      selectedGoalId: '',
      selectedCardIds: [],
      revealedImpact: false,
      weeklyExperiment: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeParetoState(
  uid: string,
  onData: (state: Pareto8020State) => void
): () => void {
  const path = `players/${uid}/games/pareto_80_20`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'pareto_80_20'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as Pareto8020State);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveParetoState(
  uid: string,
  patch: Partial<Pareto8020State>
): Promise<void> {
  const path = `players/${uid}/games/pareto_80_20`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(4, Math.floor(patch.step)));
  }
  if (typeof patch.selectedGoalId === 'string') {
    cleanPatch.selectedGoalId = patch.selectedGoalId.slice(0, 40);
  }
  if (Array.isArray(patch.selectedCardIds)) {
    cleanPatch.selectedCardIds = patch.selectedCardIds
      .slice(0, 3)
      .map((id) => String(id).slice(0, 40));
  }
  if (typeof patch.revealedImpact === 'boolean') {
    cleanPatch.revealedImpact = patch.revealedImpact;
  }
  if (typeof patch.weeklyExperiment === 'string') {
    cleanPatch.weeklyExperiment = patch.weeklyExperiment.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'pareto_80_20'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game D: 168 Hours ("168 ώρες") ---

export const DEFAULT_HOURS_168_FIXED: Hours168FixedBlocks = {
  sleep: 56,
  school: 35,
  commute: 5,
  mealsCare: 14,
  activities: 0,
};

export const DEFAULT_HOURS_168_FLEXIBLE: Hours168FlexibleBlocks = {
  study: 0,
  friends: 0,
  socialMedia: 0,
  family: 0,
  hobby: 0,
  rest: 0,
};

function clampHours(val: unknown): number {
  const n = Math.round(Number(val) || 0);
  return Math.max(0, Math.min(168, n));
}

export async function ensureHours168State(uid: string): Promise<Hours168State> {
  const path = `players/${uid}/games/hours_168`;
  const ref = doc(db, 'players', uid, 'games', 'hours_168');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as Hours168State;
    }
    const initial: Hours168State = {
      uid,
      step: 1,
      fixedHours: { ...DEFAULT_HOURS_168_FIXED },
      flexibleHours: { ...DEFAULT_HOURS_168_FLEXIBLE },
      moveFrom: '',
      moveTo: '',
      experimentSimulated: false,
      concreteStep: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeHours168State(
  uid: string,
  onData: (state: Hours168State) => void
): () => void {
  const path = `players/${uid}/games/hours_168`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'hours_168'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as Hours168State);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveHours168State(
  uid: string,
  patch: Partial<Hours168State>
): Promise<void> {
  const path = `players/${uid}/games/hours_168`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (patch.fixedHours) {
    cleanPatch.fixedHours = {
      sleep: clampHours(patch.fixedHours.sleep),
      school: clampHours(patch.fixedHours.school),
      commute: clampHours(patch.fixedHours.commute),
      mealsCare: clampHours(patch.fixedHours.mealsCare),
      activities: clampHours(patch.fixedHours.activities),
    };
  }
  if (patch.flexibleHours) {
    cleanPatch.flexibleHours = {
      study: clampHours(patch.flexibleHours.study),
      friends: clampHours(patch.flexibleHours.friends),
      socialMedia: clampHours(patch.flexibleHours.socialMedia),
      family: clampHours(patch.flexibleHours.family),
      hobby: clampHours(patch.flexibleHours.hobby),
      rest: clampHours(patch.flexibleHours.rest),
    };
  }
  if (typeof patch.moveFrom === 'string') {
    cleanPatch.moveFrom = patch.moveFrom.slice(0, 40);
  }
  if (typeof patch.moveTo === 'string') {
    cleanPatch.moveTo = patch.moveTo.slice(0, 40);
  }
  if (typeof patch.experimentSimulated === 'boolean') {
    cleanPatch.experimentSimulated = patch.experimentSimulated;
  }
  if (typeof patch.concreteStep === 'string') {
    cleanPatch.concreteStep = patch.concreteStep.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'hours_168'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game E: Two Good Things, One Hour ("Δύο καλά πράγματα, μία ώρα") ---

export function createDefaultTwoGoodDilemmas(): TwoGoodDilemmaEntry[] {
  return [1, 2, 3, 4, 5, 6].map((dilemmaId) => ({
    dilemmaId,
    chosenOptionId: '',
    servedValueId: '',
    note: '',
    completed: false,
  }));
}

function sanitizeTwoGoodDilemmas(
  dilemmas: TwoGoodDilemmaEntry[]
): TwoGoodDilemmaEntry[] {
  return dilemmas.slice(0, 6).map((d, idx) => ({
    dilemmaId: Math.max(1, Math.min(6, Math.floor(d.dilemmaId || idx + 1))),
    chosenOptionId: String(d.chosenOptionId || '').slice(0, 30),
    servedValueId: String(d.servedValueId || '').slice(0, 40),
    note: String(d.note || '').slice(0, 200),
    completed: Boolean(d.completed),
  }));
}

export async function ensureTwoGoodThingsState(
  uid: string
): Promise<TwoGoodThingsState> {
  const path = `players/${uid}/games/two_good_things`;
  const ref = doc(db, 'players', uid, 'games', 'two_good_things');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as TwoGoodThingsState;
    }
    const initial: TwoGoodThingsState = {
      uid,
      step: 1,
      currentDilemmaIndex: 0,
      dilemmas: createDefaultTwoGoodDilemmas(),
      closingCommitment: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeTwoGoodThingsState(
  uid: string,
  onData: (state: TwoGoodThingsState) => void
): () => void {
  const path = `players/${uid}/games/two_good_things`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'two_good_things'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as TwoGoodThingsState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveTwoGoodThingsState(
  uid: string,
  patch: Partial<TwoGoodThingsState>
): Promise<void> {
  const path = `players/${uid}/games/two_good_things`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.currentDilemmaIndex === 'number') {
    cleanPatch.currentDilemmaIndex = Math.max(
      0,
      Math.min(5, Math.floor(patch.currentDilemmaIndex))
    );
  }
  if (Array.isArray(patch.dilemmas)) {
    cleanPatch.dilemmas = sanitizeTwoGoodDilemmas(patch.dilemmas);
  }
  if (typeof patch.closingCommitment === 'string') {
    cleanPatch.closingCommitment = patch.closingCommitment.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'two_good_things'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Chapter: Φόβος αποτυχίας και γονείς (Games A, B, C, D)
// ============================================================================

// --- Game A: Success Cycle ("Ο κύκλος της επιτυχίας") ---

export function createDefaultSuccessCycleStories(): SuccessCycleStoryEntry[] {
  return [1, 2, 3].map((storyId) => ({
    storyId,
    beliefFound: false,
    actionFound: false,
    chosenBeliefId: '',
    completed: false,
  }));
}

function sanitizeSuccessCycleStories(
  stories: SuccessCycleStoryEntry[]
): SuccessCycleStoryEntry[] {
  return stories.slice(0, 3).map((s, idx) => ({
    storyId: Math.max(1, Math.min(3, Math.floor(s.storyId || idx + 1))),
    beliefFound: Boolean(s.beliefFound),
    actionFound: Boolean(s.actionFound),
    chosenBeliefId: String(s.chosenBeliefId || '').slice(0, 30),
    completed: Boolean(s.completed),
  }));
}

export async function ensureSuccessCycleState(uid: string): Promise<SuccessCycleState> {
  const path = `players/${uid}/games/success_cycle`;
  const ref = doc(db, 'players', uid, 'games', 'success_cycle');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as SuccessCycleState;
    }
    const initial: SuccessCycleState = {
      uid,
      step: 1,
      currentStoryIndex: 0,
      stories: createDefaultSuccessCycleStories(),
      ownSituation: '',
      ownBelief: '',
      ownAction: '',
      ownResult: '',
      ownCycleSaved: false,
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSuccessCycleState(
  uid: string,
  onData: (state: SuccessCycleState) => void
): () => void {
  const path = `players/${uid}/games/success_cycle`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'success_cycle'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as SuccessCycleState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveSuccessCycleState(
  uid: string,
  patch: Partial<SuccessCycleState>
): Promise<void> {
  const path = `players/${uid}/games/success_cycle`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.currentStoryIndex === 'number') {
    cleanPatch.currentStoryIndex = Math.max(0, Math.min(2, Math.floor(patch.currentStoryIndex)));
  }
  if (Array.isArray(patch.stories)) {
    cleanPatch.stories = sanitizeSuccessCycleStories(patch.stories);
  }
  if (typeof patch.ownSituation === 'string') {
    cleanPatch.ownSituation = patch.ownSituation.slice(0, 150);
  }
  if (typeof patch.ownBelief === 'string') {
    cleanPatch.ownBelief = patch.ownBelief.slice(0, 150);
  }
  if (typeof patch.ownAction === 'string') {
    cleanPatch.ownAction = patch.ownAction.slice(0, 150);
  }
  if (typeof patch.ownResult === 'string') {
    cleanPatch.ownResult = patch.ownResult.slice(0, 150);
  }
  if (typeof patch.ownCycleSaved === 'boolean') {
    cleanPatch.ownCycleSaved = patch.ownCycleSaved;
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'success_cycle'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game B: Inner Critic ("Ο Εσωτερικός Κριτής") ---

export async function ensureInnerCriticState(uid: string): Promise<InnerCriticState> {
  const path = `players/${uid}/games/inner_critic`;
  const ref = doc(db, 'players', uid, 'games', 'inner_critic');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as InnerCriticState;
    }
    const initial: InnerCriticState = {
      uid,
      step: 1,
      currentRound: 0,
      criticSize: 5,
      roundChoices: [],
      completedRounds: [],
      mostFrequentPhraseId: '',
      friendReplyNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeInnerCriticState(
  uid: string,
  onData: (state: InnerCriticState) => void
): () => void {
  const path = `players/${uid}/games/inner_critic`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'inner_critic'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as InnerCriticState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveInnerCriticState(
  uid: string,
  patch: Partial<InnerCriticState>
): Promise<void> {
  const path = `players/${uid}/games/inner_critic`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.currentRound === 'number') {
    cleanPatch.currentRound = Math.max(0, Math.min(4, Math.floor(patch.currentRound)));
  }
  if (typeof patch.criticSize === 'number') {
    cleanPatch.criticSize = Math.max(1, Math.min(10, Math.floor(patch.criticSize)));
  }
  if (Array.isArray(patch.roundChoices)) {
    cleanPatch.roundChoices = patch.roundChoices
      .slice(0, 5)
      .map((item) => String(item).slice(0, 30));
  }
  if (Array.isArray(patch.completedRounds)) {
    cleanPatch.completedRounds = Array.from(
      new Set(
        patch.completedRounds
          .map((n) => Math.max(0, Math.min(4, Math.floor(Number(n)))))
      )
    ).slice(0, 5);
  }
  if (typeof patch.mostFrequentPhraseId === 'string') {
    cleanPatch.mostFrequentPhraseId = patch.mostFrequentPhraseId.slice(0, 20);
  }
  if (typeof patch.friendReplyNote === 'string') {
    cleanPatch.friendReplyNote = patch.friendReplyNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'inner_critic'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game C: Failure Lab ("Εργαστήριο αποτυχιών") + Private Lessons ---

export async function ensureFailureLabState(uid: string): Promise<FailureLabState> {
  const path = `players/${uid}/games/failure_lab`;
  const ref = doc(db, 'players', uid, 'games', 'failure_lab');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as FailureLabState;
    }
    const initial: FailureLabState = {
      uid,
      totalDebriefs: 0,
      dailyDebriefDate: '',
      dailyDebriefCount: 0,
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeFailureLabState(
  uid: string,
  onData: (state: FailureLabState) => void
): () => void {
  const path = `players/${uid}/games/failure_lab`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'failure_lab'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as FailureLabState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveFailureLabState(
  uid: string,
  patch: Partial<FailureLabState>
): Promise<void> {
  const path = `players/${uid}/games/failure_lab`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.totalDebriefs === 'number') {
    cleanPatch.totalDebriefs = Math.max(0, Math.min(500, Math.floor(patch.totalDebriefs)));
  }
  if (typeof patch.dailyDebriefDate === 'string') {
    cleanPatch.dailyDebriefDate = patch.dailyDebriefDate.slice(0, 12);
  }
  if (typeof patch.dailyDebriefCount === 'number') {
    cleanPatch.dailyDebriefCount = Math.max(0, Math.min(50, Math.floor(patch.dailyDebriefCount)));
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'failure_lab'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFailureLessons(
  uid: string,
  onData: (lessons: FailureLabLesson[]) => void
): () => void {
  const path = `players/${uid}/lessons`;
  const q = query(collection(db, 'players', uid, 'lessons'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as FailureLabLesson)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tB - tA;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createFailureLesson(
  uid: string,
  data: {
    mode: 'custom' | 'scenario';
    situation: string;
    facts: string;
    controlNote: string;
    nextStep: string;
  }
): Promise<FailureLabLesson> {
  const lessonId = `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/lessons/${lessonId}`;
  const lesson: FailureLabLesson = {
    uid,
    id: lessonId,
    mode: data.mode === 'custom' ? 'custom' : 'scenario',
    situation: data.situation.trim().slice(0, 200) || 'Κατάσταση',
    facts: data.facts.trim().slice(0, 250) || '-',
    controlNote: data.controlNote.trim().slice(0, 250) || '-',
    nextStep: data.nextStep.trim().slice(0, 250) || '-',
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'lessons', lessonId), lesson);
    return lesson;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFailureLesson(uid: string, lessonId: string): Promise<void> {
  const path = `players/${uid}/lessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'players', uid, 'lessons', lessonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Game D: How to Tell Bad News ("Πώς να πω τα άσχημα νέα") ---

export function createDefaultBadNewsScenarios(): BadNewsScenarioProgress[] {
  return [1, 2, 3].map((scenarioId) => ({
    scenarioId,
    currentRound: 0,
    trustScore: 5,
    feelingScore: 5,
    delayedFeelingDebt: 0,
    selectedReplies: [],
    hardestPartChoice: '',
    reflectionNote: '',
    completed: false,
    retriedCount: 0,
  }));
}

function sanitizeBadNewsScenarios(
  scenarios: BadNewsScenarioProgress[]
): BadNewsScenarioProgress[] {
  return scenarios.slice(0, 3).map((s, idx) => ({
    scenarioId: Math.max(1, Math.min(3, Math.floor(s.scenarioId || idx + 1))),
    currentRound: Math.max(0, Math.min(3, Math.floor(s.currentRound || 0))),
    trustScore: Math.max(0, Math.min(10, Math.floor(s.trustScore ?? 5))),
    feelingScore: Math.max(0, Math.min(10, Math.floor(s.feelingScore ?? 5))),
    delayedFeelingDebt: Math.max(0, Math.min(3, Math.floor(s.delayedFeelingDebt || 0))),
    selectedReplies: Array.isArray(s.selectedReplies)
      ? s.selectedReplies
          .slice(0, 3)
          .map((r) => String(r).slice(0, 25) as BadNewsScenarioProgress['selectedReplies'][number])
      : [],
    hardestPartChoice: String(s.hardestPartChoice || '').slice(0, 60),
    reflectionNote: String(s.reflectionNote || '').slice(0, 250),
    completed: Boolean(s.completed),
    retriedCount: Math.max(0, Math.min(50, Math.floor(s.retriedCount || 0))),
  }));
}

export async function ensureHowToTellBadNewsState(
  uid: string
): Promise<HowToTellBadNewsState> {
  const path = `players/${uid}/games/how_to_tell_bad_news`;
  const ref = doc(db, 'players', uid, 'games', 'how_to_tell_bad_news');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as HowToTellBadNewsState;
    }
    const initial: HowToTellBadNewsState = {
      uid,
      step: 1,
      parentPersonality: '',
      activeScenarioIndex: 0,
      scenarios: createDefaultBadNewsScenarios(),
      closingNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeHowToTellBadNewsState(
  uid: string,
  onData: (state: HowToTellBadNewsState) => void
): () => void {
  const path = `players/${uid}/games/how_to_tell_bad_news`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'how_to_tell_bad_news'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as HowToTellBadNewsState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveHowToTellBadNewsState(
  uid: string,
  patch: Partial<HowToTellBadNewsState>
): Promise<void> {
  const path = `players/${uid}/games/how_to_tell_bad_news`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.parentPersonality === 'string') {
    const p = patch.parentPersonality.slice(0, 20);
    if (p === '' || p === 'calm' || p === 'strict' || p === 'anxious') {
      cleanPatch.parentPersonality = p as BadNewsParentPersonality | '';
    }
  }
  if (typeof patch.activeScenarioIndex === 'number') {
    cleanPatch.activeScenarioIndex = Math.max(
      0,
      Math.min(2, Math.floor(patch.activeScenarioIndex))
    );
  }
  if (Array.isArray(patch.scenarios)) {
    cleanPatch.scenarios = sanitizeBadNewsScenarios(patch.scenarios);
  }
  if (typeof patch.closingNote === 'string') {
    cleanPatch.closingNote = patch.closingNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'how_to_tell_bad_news'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Chapter: Οι μπάρες μου (Features A, B, C, D)
// ============================================================================

const VALID_BAR_ROLES: BarPersonRole[] = [
  'Μαμά',
  'Μπαμπάς',
  'Αδερφός/Αδερφή',
  'Φίλη',
  'Άλλος',
];

function sanitizeBarRole(role: string): BarPersonRole {
  return VALID_BAR_ROLES.includes(role as BarPersonRole)
    ? (role as BarPersonRole)
    : 'Φίλη';
}

function clampBarScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function clampDelta(val: unknown): number {
  const n = Math.round(Number(val) || 0);
  return Math.max(-50, Math.min(50, n));
}

function sanitizeWeeklySnapshots(list: WeeklyBarSnapshot[]): WeeklyBarSnapshot[] {
  return list.slice(-8).map((item) => ({
    weekKey: String(item.weekKey || '').slice(0, 12),
    avgScore: clampBarScore(Number(item.avgScore) || 0),
  }));
}

// --- Feature A State: Relationship Accounts ---

export async function ensureRelationshipAccountsState(
  uid: string
): Promise<RelationshipAccountsState> {
  const path = `players/${uid}/games/relationship_accounts`;
  const ref = doc(db, 'players', uid, 'games', 'relationship_accounts');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as RelationshipAccountsState;
    }
    const initial: RelationshipAccountsState = {
      uid,
      firstUsed: false,
      totalActionsLogged: 0,
      bestOverallScore: 50,
      apologyOrHonestDone: false,
      weeklySnapshots: [],
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeRelationshipAccountsState(
  uid: string,
  onData: (state: RelationshipAccountsState) => void
): () => void {
  const path = `players/${uid}/games/relationship_accounts`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'relationship_accounts'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as RelationshipAccountsState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveRelationshipAccountsState(
  uid: string,
  patch: Partial<RelationshipAccountsState>
): Promise<void> {
  const path = `players/${uid}/games/relationship_accounts`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.firstUsed === 'boolean') {
    cleanPatch.firstUsed = patch.firstUsed;
  }
  if (typeof patch.totalActionsLogged === 'number') {
    cleanPatch.totalActionsLogged = Math.max(
      0,
      Math.min(10000, Math.floor(patch.totalActionsLogged))
    );
  }
  if (typeof patch.bestOverallScore === 'number') {
    cleanPatch.bestOverallScore = clampBarScore(patch.bestOverallScore);
  }
  if (typeof patch.apologyOrHonestDone === 'boolean') {
    cleanPatch.apologyOrHonestDone = patch.apologyOrHonestDone;
  }
  if (Array.isArray(patch.weeklySnapshots)) {
    cleanPatch.weeklySnapshots = sanitizeWeeklySnapshots(patch.weeklySnapshots);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'relationship_accounts'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Feature B State: Energy Bars ---

export async function ensureEnergyBarsState(uid: string): Promise<EnergyBarsState> {
  const path = `players/${uid}/games/energy_bars`;
  const ref = doc(db, 'players', uid, 'games', 'energy_bars');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as EnergyBarsState;
    }
    const initial: EnergyBarsState = {
      uid,
      firstUsed: false,
      completedDaysCount: 0,
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeEnergyBarsState(
  uid: string,
  onData: (state: EnergyBarsState) => void
): () => void {
  const path = `players/${uid}/games/energy_bars`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'energy_bars'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as EnergyBarsState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveEnergyBarsState(
  uid: string,
  patch: Partial<EnergyBarsState>
): Promise<void> {
  const path = `players/${uid}/games/energy_bars`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.firstUsed === 'boolean') {
    cleanPatch.firstUsed = patch.firstUsed;
  }
  if (typeof patch.completedDaysCount === 'number') {
    cleanPatch.completedDaysCount = Math.max(
      0,
      Math.min(1000, Math.floor(patch.completedDaysCount))
    );
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'energy_bars'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Feature C State: Bars Dashboard ---

export async function ensureBarsDashboardState(
  uid: string
): Promise<BarsDashboardState> {
  const path = `players/${uid}/games/bars_dashboard`;
  const ref = doc(db, 'players', uid, 'games', 'bars_dashboard');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as BarsDashboardState;
    }
    const initial: BarsDashboardState = {
      uid,
      firstUsed: false,
      reflectionNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeBarsDashboardState(
  uid: string,
  onData: (state: BarsDashboardState) => void
): () => void {
  const path = `players/${uid}/games/bars_dashboard`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'bars_dashboard'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as BarsDashboardState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveBarsDashboardState(
  uid: string,
  patch: Partial<BarsDashboardState>
): Promise<void> {
  const path = `players/${uid}/games/bars_dashboard`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.firstUsed === 'boolean') {
    cleanPatch.firstUsed = patch.firstUsed;
  }
  if (typeof patch.reflectionNote === 'string') {
    cleanPatch.reflectionNote = patch.reflectionNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'bars_dashboard'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Feature D State: What-If Simulator ---

export async function ensureWhatIfSimulatorState(
  uid: string
): Promise<WhatIfSimulatorState> {
  const path = `players/${uid}/games/what_if_simulator`;
  const ref = doc(db, 'players', uid, 'games', 'what_if_simulator');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as WhatIfSimulatorState;
    }
    const initial: WhatIfSimulatorState = {
      uid,
      firstUsed: false,
      triedCount: 0,
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeWhatIfSimulatorState(
  uid: string,
  onData: (state: WhatIfSimulatorState) => void
): () => void {
  const path = `players/${uid}/games/what_if_simulator`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'what_if_simulator'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as WhatIfSimulatorState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveWhatIfSimulatorState(
  uid: string,
  patch: Partial<WhatIfSimulatorState>
): Promise<void> {
  const path = `players/${uid}/games/what_if_simulator`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.firstUsed === 'boolean') {
    cleanPatch.firstUsed = patch.firstUsed;
  }
  if (typeof patch.triedCount === 'number') {
    cleanPatch.triedCount = Math.max(0, Math.min(1000, Math.floor(patch.triedCount)));
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'what_if_simulator'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Subcollection: barPeople (Relationship Accounts NPC people) ---

export function subscribeBarPeople(
  uid: string,
  onData: (people: BarPerson[]) => void
): () => void {
  const path = `players/${uid}/barPeople`;
  const q = query(collection(db, 'players', uid, 'barPeople'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as BarPerson)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tA - tB;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createBarPerson(
  uid: string,
  name: string,
  role: BarPersonRole,
  avatar: AvatarConfig,
  importedFromFriendId = ''
): Promise<BarPerson> {
  const personId = `person_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/barPeople/${personId}`;
  const person: BarPerson = {
    uid,
    id: personId,
    name: name.trim().slice(0, 50) || 'Άτομο',
    role: sanitizeBarRole(role),
    avatar: normalizeAvatar(avatar),
    score: 50,
    importedFromFriendId: importedFromFriendId.slice(0, 128),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'barPeople', personId), person);
    return person;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBarPersonScore(
  uid: string,
  personId: string,
  score: number
): Promise<void> {
  const path = `players/${uid}/barPeople/${personId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'barPeople', personId), {
      score: clampBarScore(score),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBarPersonDetails(
  uid: string,
  personId: string,
  name: string,
  role: BarPersonRole,
  avatar: AvatarConfig
): Promise<void> {
  const path = `players/${uid}/barPeople/${personId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'barPeople', personId), {
      name: name.trim().slice(0, 50) || 'Άτομο',
      role: sanitizeBarRole(role),
      avatar: normalizeAvatar(avatar),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBarPerson(uid: string, personId: string): Promise<void> {
  const path = `players/${uid}/barPeople/${personId}`;
  try {
    await deleteDoc(doc(db, 'players', uid, 'barPeople', personId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Subcollection: barLogs (Private logged relationship & energy actions) ---

export function subscribeBarLogs(
  uid: string,
  onData: (logs: BarLogEntry[]) => void
): () => void {
  const path = `players/${uid}/barLogs`;
  const q = query(collection(db, 'players', uid, 'barLogs'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as BarLogEntry)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tB - tA;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createBarLog(
  uid: string,
  data: {
    kind: 'relationship' | 'energy';
    date?: string;
    personId?: string;
    personName?: string;
    actionId: string;
    actionTitle: string;
    points?: number;
    energyDeltas?: EnergyDeltas;
    presenceChoice?: string;
    feelingChoice?: string;
    note?: string;
  }
): Promise<BarLogEntry> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/barLogs/${logId}`;
  const entry: BarLogEntry = {
    uid,
    id: logId,
    kind: data.kind === 'relationship' ? 'relationship' : 'energy',
    date: (data.date || getTodayDateKey()).slice(0, 12),
    personId: (data.personId || '').slice(0, 128),
    personName: (data.personName || '').slice(0, 50),
    actionId: (data.actionId || 'R_CUSTOM').slice(0, 20),
    actionTitle: (data.actionTitle || 'Ενέργεια').trim().slice(0, 120) || 'Ενέργεια',
    points: Math.max(-30, Math.min(30, Math.round(data.points || 0))),
    energyDeltas: {
      body: clampDelta(data.energyDeltas?.body),
      mind: clampDelta(data.energyDeltas?.mind),
      emotion: clampDelta(data.energyDeltas?.emotion),
      meaning: clampDelta(data.energyDeltas?.meaning),
    },
    presenceChoice: (data.presenceChoice || '').slice(0, 40),
    feelingChoice: (data.feelingChoice || '').slice(0, 30),
    note: (data.note || '').trim().slice(0, 200),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'barLogs', logId), entry);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Subcollection: energyDays (Private daily 4 energy bars) ---

export function subscribeEnergyDays(
  uid: string,
  onData: (days: EnergyDayState[]) => void
): () => void {
  const path = `players/${uid}/energyDays`;
  const q = query(collection(db, 'players', uid, 'energyDays'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as EnergyDayState)
        .sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function ensureEnergyDay(
  uid: string,
  dateId: string = getTodayDateKey()
): Promise<EnergyDayState> {
  const cleanDate = dateId.slice(0, 12);
  const path = `players/${uid}/energyDays/${cleanDate}`;
  const ref = doc(db, 'players', uid, 'energyDays', cleanDate);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as EnergyDayState;
    }
    const initial: EnergyDayState = {
      uid,
      date: cleanDate,
      sleepChoice: '',
      body: 70,
      mind: 70,
      emotion: 70,
      meaning: 70,
      tomorrowFocus: '',
      eodCompleted: false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveEnergyDay(
  uid: string,
  dateId: string,
  patch: Partial<EnergyDayState>
): Promise<void> {
  const cleanDate = dateId.slice(0, 12);
  const path = `players/${uid}/energyDays/${cleanDate}`;
  await ensureEnergyDay(uid, cleanDate);
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.sleepChoice === 'string') {
    const sc = patch.sleepChoice as SleepCheckInOption;
    if (sc === '' || sc === '8plus' || sc === '6to7' || sc === 'under6') {
      cleanPatch.sleepChoice = sc;
    }
  }
  if (typeof patch.body === 'number') cleanPatch.body = clampBarScore(patch.body);
  if (typeof patch.mind === 'number') cleanPatch.mind = clampBarScore(patch.mind);
  if (typeof patch.emotion === 'number') cleanPatch.emotion = clampBarScore(patch.emotion);
  if (typeof patch.meaning === 'number') cleanPatch.meaning = clampBarScore(patch.meaning);
  if (typeof patch.tomorrowFocus === 'string') {
    const tf = patch.tomorrowFocus as EnergyBarDimension | '';
    if (tf === '' || tf === 'body' || tf === 'mind' || tf === 'emotion' || tf === 'meaning') {
      cleanPatch.tomorrowFocus = tf;
    }
  }
  if (typeof patch.eodCompleted === 'boolean') {
    cleanPatch.eodCompleted = patch.eodCompleted;
  }

  try {
    await updateDoc(doc(db, 'players', uid, 'energyDays', cleanDate), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Subcollection: barPlans (Private 'Θα το κάνω' list from What-If simulator) ---

export function subscribeBarPlans(
  uid: string,
  onData: (plans: BarPlanItem[]) => void
): () => void {
  const path = `players/${uid}/barPlans`;
  const q = query(collection(db, 'players', uid, 'barPlans'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as BarPlanItem)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tB - tA;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createBarPlan(
  uid: string,
  data: {
    kind: 'relationship' | 'energy';
    actionId: string;
    actionTitle: string;
    personId?: string;
    personName?: string;
    whyText: string;
  }
): Promise<BarPlanItem> {
  const planId = `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/barPlans/${planId}`;
  const plan: BarPlanItem = {
    uid,
    id: planId,
    kind: data.kind === 'relationship' ? 'relationship' : 'energy',
    actionId: (data.actionId || 'R1').slice(0, 20),
    actionTitle: (data.actionTitle || 'Πλάνο').trim().slice(0, 120) || 'Πλάνο',
    personId: (data.personId || '').slice(0, 128),
    personName: (data.personName || '').slice(0, 50),
    whyText: (data.whyText || '').trim().slice(0, 200),
    done: false,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'barPlans', planId), plan);
    return plan;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleBarPlanDone(
  uid: string,
  planId: string,
  done: boolean
): Promise<void> {
  const path = `players/${uid}/barPlans/${planId}`;
  try {
    await updateDoc(doc(db, 'players', uid, 'barPlans', planId), {
      done: Boolean(done),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBarPlan(uid: string, planId: string): Promise<void> {
  const path = `players/${uid}/barPlans/${planId}`;
  try {
    await deleteDoc(doc(db, 'players', uid, 'barPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Chapter: Ηρεμία και αυτογνωσία (Games A, B, C)
// ============================================================================

// --- Game A: Three Circles ("Τρεις κύκλοι") ---

function sanitizeThreeCirclesPlacements(
  placements: ThreeCirclesPlacement[]
): ThreeCirclesPlacement[] {
  const validZones: CircleZone[] = ['control', 'influence', 'concern'];
  const map = new Map<number, CircleZone>();
  for (const p of placements) {
    const cardId = Math.max(1, Math.min(20, Math.floor(Number(p.cardId) || 1)));
    const zone: CircleZone = validZones.includes(p.zone) ? p.zone : 'concern';
    map.set(cardId, zone);
  }
  return Array.from(map.entries())
    .slice(0, 20)
    .map(([cardId, zone]) => ({ cardId, zone }));
}

export async function ensureThreeCirclesState(uid: string): Promise<ThreeCirclesState> {
  const path = `players/${uid}/games/three_circles`;
  const ref = doc(db, 'players', uid, 'games', 'three_circles');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as ThreeCirclesState;
    }
    const initial: ThreeCirclesState = {
      uid,
      step: 1,
      placements: [],
      pickedConcernCardId: 0,
      smallStepNote: '',
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeThreeCirclesState(
  uid: string,
  onData: (state: ThreeCirclesState) => void
): () => void {
  const path = `players/${uid}/games/three_circles`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'three_circles'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as ThreeCirclesState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveThreeCirclesState(
  uid: string,
  patch: Partial<ThreeCirclesState>
): Promise<void> {
  const path = `players/${uid}/games/three_circles`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (Array.isArray(patch.placements)) {
    cleanPatch.placements = sanitizeThreeCirclesPlacements(patch.placements);
  }
  if (typeof patch.pickedConcernCardId === 'number') {
    cleanPatch.pickedConcernCardId = Math.max(
      0,
      Math.min(20, Math.floor(patch.pickedConcernCardId))
    );
  }
  if (typeof patch.smallStepNote === 'string') {
    cleanPatch.smallStepNote = patch.smallStepNote.slice(0, 200);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 10)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'three_circles'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Game B: State Breaker ("State Breaker") ---

const VALID_STATE_BREAKER_TOOLS: StateBreakerToolId[] = [
  'breath_2m',
  'breath_3m_e10',
  'posture_30s',
  'focus_question',
  'all_three',
];

export async function ensureStateBreakerState(uid: string): Promise<StateBreakerState> {
  const path = `players/${uid}/games/state_breaker`;
  const ref = doc(db, 'players', uid, 'games', 'state_breaker');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as StateBreakerState;
    }
    const initial: StateBreakerState = {
      uid,
      totalRuns: 0,
      dailyDate: getTodayDateKey(),
      dailyXpRuns: 0,
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeStateBreakerState(
  uid: string,
  onData: (state: StateBreakerState) => void
): () => void {
  const path = `players/${uid}/games/state_breaker`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'state_breaker'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as StateBreakerState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveStateBreakerState(
  uid: string,
  patch: Partial<StateBreakerState>
): Promise<void> {
  const path = `players/${uid}/games/state_breaker`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.totalRuns === 'number') {
    cleanPatch.totalRuns = Math.max(0, Math.min(1000, Math.floor(patch.totalRuns)));
  }
  if (typeof patch.dailyDate === 'string') {
    cleanPatch.dailyDate = patch.dailyDate.slice(0, 12);
  }
  if (typeof patch.dailyXpRuns === 'number') {
    cleanPatch.dailyXpRuns = Math.max(0, Math.min(50, Math.floor(patch.dailyXpRuns)));
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'state_breaker'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeStateBreakerRuns(
  uid: string,
  onData: (runs: StateBreakerRun[]) => void
): () => void {
  const path = `players/${uid}/stateBreakerRuns`;
  const q = query(collection(db, 'players', uid, 'stateBreakerRuns'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as StateBreakerRun)
        .sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return tB - tA;
        });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createStateBreakerRun(
  uid: string,
  data: {
    tool: StateBreakerToolId;
    beforeScore: number;
    afterScore: number;
    focusNote?: string;
    date?: string;
  }
): Promise<StateBreakerRun> {
  const runId = `sb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `players/${uid}/stateBreakerRuns/${runId}`;
  const tool: StateBreakerToolId = VALID_STATE_BREAKER_TOOLS.includes(data.tool)
    ? data.tool
    : 'breath_2m';
  const entry: StateBreakerRun = {
    uid,
    id: runId,
    date: (data.date || getTodayDateKey()).slice(0, 12),
    tool,
    beforeScore: Math.max(0, Math.min(10, Math.round(data.beforeScore))),
    afterScore: Math.max(0, Math.min(10, Math.round(data.afterScore))),
    focusNote: (data.focusNote || '').trim().slice(0, 150),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'stateBreakerRuns', runId), entry);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Game C: What Do I Need? ("Τι χρειάζομαι;") ---

const VALID_NEED_IDS: HumanNeedId[] = [
  'certainty',
  'variety',
  'significance',
  'connection',
  'growth',
  'contribution',
];

function sanitizeNeedScoresMap(s?: Partial<NeedScoresMap>): NeedScoresMap {
  const clampNeed = (val: unknown) => Math.max(0, Math.min(12, Math.floor(Number(val) || 0)));
  return {
    certainty: clampNeed(s?.certainty),
    variety: clampNeed(s?.variety),
    significance: clampNeed(s?.significance),
    connection: clampNeed(s?.connection),
    growth: clampNeed(s?.growth),
    contribution: clampNeed(s?.contribution),
  };
}

function sanitizeNeedReflections(
  r?: Partial<WhatDoINeedReflections>
): WhatDoINeedReflections {
  return {
    q1Choice: String(r?.q1Choice || '').slice(0, 120),
    q1Note: String(r?.q1Note || '').slice(0, 200),
    q2Choice: String(r?.q2Choice || '').slice(0, 120),
    q2Note: String(r?.q2Note || '').slice(0, 200),
    q3Choice: String(r?.q3Choice || '').slice(0, 120),
    q3Note: String(r?.q3Note || '').slice(0, 200),
  };
}

function sanitizeNeedRecentResults(
  list: WhatDoINeedResultSnapshot[]
): WhatDoINeedResultSnapshot[] {
  return list.slice(0, 3).map((item) => ({
    date: String(item.date || getTodayDateKey()).slice(0, 12),
    topNeeds: Array.isArray(item.topNeeds)
      ? item.topNeeds
          .filter((n): n is HumanNeedId => VALID_NEED_IDS.includes(n as HumanNeedId))
          .slice(0, 2)
      : [],
    scores: sanitizeNeedScoresMap(item.scores),
    reflectionNote: String(item.reflectionNote || '').slice(0, 200),
  }));
}

export async function ensureWhatDoINeedState(uid: string): Promise<WhatDoINeedState> {
  const path = `players/${uid}/games/what_do_i_need`;
  const ref = doc(db, 'players', uid, 'games', 'what_do_i_need');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as WhatDoINeedState;
    }
    const initial: WhatDoINeedState = {
      uid,
      step: 1,
      currentQuestionIndex: 0,
      answers: [],
      reflections: {
        q1Choice: '',
        q1Note: '',
        q2Choice: '',
        q2Note: '',
        q3Choice: '',
        q3Note: '',
      },
      recentResults: [],
      celebrationsEarned: [],
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeWhatDoINeedState(
  uid: string,
  onData: (state: WhatDoINeedState) => void
): () => void {
  const path = `players/${uid}/games/what_do_i_need`;
  return onSnapshot(
    doc(db, 'players', uid, 'games', 'what_do_i_need'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as WhatDoINeedState);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export async function saveWhatDoINeedState(
  uid: string,
  patch: Partial<WhatDoINeedState>
): Promise<void> {
  const path = `players/${uid}/games/what_do_i_need`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.step === 'number') {
    cleanPatch.step = Math.max(1, Math.min(3, Math.floor(patch.step)));
  }
  if (typeof patch.currentQuestionIndex === 'number') {
    cleanPatch.currentQuestionIndex = Math.max(
      0,
      Math.min(11, Math.floor(patch.currentQuestionIndex))
    );
  }
  if (Array.isArray(patch.answers)) {
    cleanPatch.answers = patch.answers
      .slice(0, 12)
      .map((a) => String(a || '').slice(0, 25));
  }
  if (patch.reflections) {
    cleanPatch.reflections = sanitizeNeedReflections(patch.reflections);
  }
  if (Array.isArray(patch.recentResults)) {
    cleanPatch.recentResults = sanitizeNeedRecentResults(patch.recentResults);
  }
  if (Array.isArray(patch.celebrationsEarned)) {
    cleanPatch.celebrationsEarned = patch.celebrationsEarned
      .slice(0, 15)
      .map((item) => String(item).slice(0, 40));
  }
  try {
    await updateDoc(doc(db, 'players', uid, 'games', 'what_do_i_need'), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}



