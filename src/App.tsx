import React, { useEffect, useState } from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  ArrowRight,
  Award,
  BookMarked,
  Check,
  Compass,
  HeartHandshake,
  HelpCircle,
  Lock,
  Palette,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  AvatarConfig,
  BarLogEntry,
  BarPerson,
  BarPlanItem,
  BarsDashboardState,
  CelebrationPayload,
  EisenhowerMatrixState,
  EnergyBarsState,
  EnergyDayState,
  FailureLabLesson,
  FailureLabState,
  Hours168State,
  HowToTellBadNewsState,
  InnerCriticState,
  InvitedEmailEntry,
  JarOfRocksState,
  LibraryCard,
  MirrorOrWarningState,
  MyCriteriaState,
  NpcFriend,
  Pareto8020State,
  PlayerProfile,
  PlayerQuotesState,
  RelationshipAccountsState,
  SayNoKeepFriendshipState,
  StateBreakerRun,
  StateBreakerState,
  SuccessCycleState,
  ThreeCirclesState,
  TwoGoodThingsState,
  WhatDoINeedState,
  WhatIfSimulatorState,
  WhosOnMyTeamState,
} from './types';
import { BestMeThemeId, applyBestMeTheme, loadSavedThemeId } from './config/themes';
import { XP_CONFIG } from './config/xpConfig';
import { AvatarCanvas } from './components/avatar/AvatarCanvas';
import { AvatarEditor } from './components/avatar/AvatarEditor';
import { DEFAULT_AVATAR } from './components/avatar/avatarOptions';
import { CelebrationModal } from './components/celebrations/CelebrationModal';
import { HelpModal } from './components/help/HelpModal';
import { LibraryView } from './components/library/LibraryView';
import { ProfileView } from './components/profile/ProfileView';
import { PWAInstallButton } from './components/pwa/PWAInstallButton';
import { SupportModal } from './components/support/SupportModal';
import { ThemePickerModal } from './components/theme/ThemePickerModal';
import { CHAPTERS, PlayableGameId, getGameModule } from './games/registry';
import { MyCriteriaGame } from './games/my-criteria/MyCriteriaGame';
import { MirrorOrWarningGame } from './games/mirror-or-warning/MirrorOrWarningGame';
import { SayNoGame } from './games/say-no-keep-friendship/SayNoGame';
import { WhosOnMyTeamGame } from './games/whos-on-my-team/WhosOnMyTeamGame';
import { JarOfRocksGame } from './games/jar-of-rocks/JarOfRocksGame';
import { EisenhowerMatrixGame } from './games/eisenhower-matrix/EisenhowerMatrixGame';
import { ParetoGame } from './games/pareto-80-20/ParetoGame';
import { Hours168Game } from './games/hours-168/Hours168Game';
import { TwoGoodThingsGame } from './games/two-good-things/TwoGoodThingsGame';
import { SuccessCycleGame } from './games/success-cycle/SuccessCycleGame';
import { InnerCriticGame } from './games/inner-critic/InnerCriticGame';
import { FailureLabGame } from './games/failure-lab/FailureLabGame';
import { HowToTellBadNewsGame } from './games/how-to-tell-bad-news/HowToTellBadNewsGame';
import { RelationshipAccountsView } from './games/my-bars/RelationshipAccountsView';
import { EnergyBarsView } from './games/my-bars/EnergyBarsView';
import { BarsDashboardView } from './games/my-bars/BarsDashboardView';
import { WhatIfSimulatorView } from './games/my-bars/WhatIfSimulatorView';
import { ENERGY_ACTIVITIES, getTodayDateKey } from './games/my-bars/data';
import { ThreeCirclesGame } from './games/three-circles/ThreeCirclesGame';
import { StateBreakerGame } from './games/state-breaker/StateBreakerGame';
import { WhatDoINeedGame } from './games/what-do-i-need/WhatDoINeedGame';
import { pickNextQuoteForGame } from './utils/quotes';
import {
  addInvitedEmail,
  checkIsUserInvited,
  createBarLog,
  createBarPerson,
  createBarPlan,
  createFailureLesson,
  createLibraryCard,
  createNpcFriend,
  createStateBreakerRun,
  deleteBarPerson,
  deleteBarPlan,
  deleteFailureLesson,
  deleteNpcFriend,
  ensureBarsDashboardState,
  ensureEisenhowerState,
  ensureEnergyBarsState,
  ensureEnergyDay,
  ensureFailureLabState,
  ensureHours168State,
  ensureHowToTellBadNewsState,
  ensureInnerCriticState,
  ensureJarOfRocksState,
  ensureMirrorOrWarningState,
  ensureMyCriteriaState,
  ensureParetoState,
  ensurePlayerProfile,
  ensureQuotesState,
  ensureRelationshipAccountsState,
  ensureSayNoState,
  ensureStateBreakerState,
  ensureSuccessCycleState,
  ensureThreeCirclesState,
  ensureTwoGoodThingsState,
  ensureWhatDoINeedState,
  ensureWhatIfSimulatorState,
  ensureWhosOnMyTeamState,
  fetchInvitedEmails,
  isOrganizerEmail,
  markGameHelpSeen,
  removeInvitedEmail,
  saveBarsDashboardState,
  saveEisenhowerState,
  saveEnergyBarsState,
  saveEnergyDay,
  saveFailureLabState,
  saveFavoriteQuotes,
  saveHours168State,
  saveHowToTellBadNewsState,
  saveInnerCriticState,
  saveJarOfRocksState,
  saveMirrorOrWarningState,
  saveMyCriteriaState,
  saveNpcFriendRatings,
  saveNpcFriendSituations,
  saveParetoState,
  saveRelationshipAccountsState,
  saveSayNoState,
  saveSeenQuotes,
  saveStateBreakerState,
  saveSuccessCycleState,
  saveThreeCirclesState,
  saveTwoGoodThingsState,
  saveWhatDoINeedState,
  saveWhatIfSimulatorState,
  saveWhosOnMyTeamState,
  subscribeBarLogs,
  subscribeBarPeople,
  subscribeBarPlans,
  subscribeBarsDashboardState,
  subscribeEisenhowerState,
  subscribeEnergyBarsState,
  subscribeEnergyDays,
  subscribeFailureLabState,
  subscribeFailureLessons,
  subscribeHours168State,
  subscribeHowToTellBadNewsState,
  subscribeInnerCriticState,
  subscribeJarOfRocksState,
  subscribeLibraryCards,
  subscribeMirrorOrWarningState,
  subscribeMyCriteriaState,
  subscribeNpcFriends,
  subscribeParetoState,
  subscribePlayerProfile,
  subscribeQuotesState,
  subscribeRelationshipAccountsState,
  subscribeSayNoState,
  subscribeStateBreakerRuns,
  subscribeStateBreakerState,
  subscribeSuccessCycleState,
  subscribeThreeCirclesState,
  subscribeTwoGoodThingsState,
  subscribeWhatDoINeedState,
  subscribeWhatIfSimulatorState,
  subscribeWhosOnMyTeamState,
  toggleBarPlanDone,
  updateBarPersonScore,
  updateNpcFriendDetails,
  updatePlayerAvatar,
  updatePlayerProgress,
} from './services/playerData';

type AppTab = 'games' | 'avatar' | 'library' | 'profile' | 'play';

const GLOBAL_HELP = {
  gameTitle: 'Καλώς ήρθες στο BestMe',
  steps: [
    {
      title: 'Φτιάξε το δικό σου Avatar',
      description:
        'Διάλεξε μαλλιά, μάτια, ρούχα και αξεσουάρ που σε εκφράζουν. Το avatar σου γιορτάζει μαζί σου κάθε μικρή και μεγάλη νίκη.',
    },
    {
      title: 'Παίξε σύντομες προκλήσεις αυτογνωσίας',
      description:
        'Κάθε παιχνίδι σε βοηθά να ανακαλύψεις τι έχει αξία για σένα — χωρίς σωστές ή λάθος απαντήσεις.',
    },
    {
      title: 'Κράτα τις κάρτες στη Βιβλιοθήκη σου',
      description:
        'Σε κάθε μεγάλο ορόσημο αποθηκεύεται μια ιδιωτική κάρτα επιτεύγματος μόνο για εσένα.',
    },
  ],
  exampleText:
    'Ξεκίνα από το παιχνίδι «Τα κριτήριά μου» για να δεις ποιες 5 αξίες μετρούν περισσότερο για σένα στις φιλίες σου!',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [inviteStatus, setInviteStatus] = useState<
    'checking' | 'invited' | 'denied' | 'none'
  >('none');
  const [authError, setAuthError] = useState('');
  const [bootstrapError, setBootstrapError] = useState('');
  const [bootstrapRetryKey, setBootstrapRetryKey] = useState(0);

  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [myCriteria, setMyCriteria] = useState<MyCriteriaState | null>(null);
  const [mirrorOrWarning, setMirrorOrWarning] = useState<MirrorOrWarningState | null>(null);
  const [sayNoGame, setSayNoGame] = useState<SayNoKeepFriendshipState | null>(null);
  const [whosOnMyTeam, setWhosOnMyTeam] = useState<WhosOnMyTeamState | null>(null);
  const [jarOfRocks, setJarOfRocks] = useState<JarOfRocksState | null>(null);
  const [eisenhowerMatrix, setEisenhowerMatrix] = useState<EisenhowerMatrixState | null>(null);
  const [paretoGame, setParetoGame] = useState<Pareto8020State | null>(null);
  const [hours168, setHours168] = useState<Hours168State | null>(null);
  const [twoGoodThings, setTwoGoodThings] = useState<TwoGoodThingsState | null>(null);
  const [successCycle, setSuccessCycle] = useState<SuccessCycleState | null>(null);
  const [innerCritic, setInnerCritic] = useState<InnerCriticState | null>(null);
  const [failureLab, setFailureLab] = useState<FailureLabState | null>(null);
  const [howToTellBadNews, setHowToTellBadNews] = useState<HowToTellBadNewsState | null>(null);
  const [relAccounts, setRelAccounts] = useState<RelationshipAccountsState | null>(null);
  const [energyBars, setEnergyBars] = useState<EnergyBarsState | null>(null);
  const [barsDashboard, setBarsDashboard] = useState<BarsDashboardState | null>(null);
  const [whatIfSim, setWhatIfSim] = useState<WhatIfSimulatorState | null>(null);
  const [threeCircles, setThreeCircles] = useState<ThreeCirclesState | null>(null);
  const [stateBreaker, setStateBreaker] = useState<StateBreakerState | null>(null);
  const [whatDoINeed, setWhatDoINeed] = useState<WhatDoINeedState | null>(null);
  const [quotesState, setQuotesState] = useState<PlayerQuotesState | null>(null);
  const [npcFriends, setNpcFriends] = useState<NpcFriend[]>([]);
  const [libraryCards, setLibraryCards] = useState<LibraryCard[]>([]);
  const [failureLessons, setFailureLessons] = useState<FailureLabLesson[]>([]);
  const [barPeople, setBarPeople] = useState<BarPerson[]>([]);
  const [barLogs, setBarLogs] = useState<BarLogEntry[]>([]);
  const [energyDays, setEnergyDays] = useState<EnergyDayState[]>([]);
  const [barPlans, setBarPlans] = useState<BarPlanItem[]>([]);
  const [stateBreakerRuns, setStateBreakerRuns] = useState<StateBreakerRun[]>([]);
  const [invitedEmails, setInvitedEmails] = useState<InvitedEmailEntry[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('games');
  const [activeGameId, setActiveGameId] = useState<PlayableGameId>('my_criteria');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [selectedThemeId, setSelectedThemeId] = useState<BestMeThemeId>(loadSavedThemeId);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [activeCelebration, setActiveCelebration] =
    useState<CelebrationPayload | null>(null);

  const isOrganizer = isOrganizerEmail(user?.email);

  useEffect(() => {
    applyBestMeTheme(selectedThemeId);
  }, [selectedThemeId]);

  const handleSelectTheme = (id: BestMeThemeId) => {
    setSelectedThemeId(id);
    applyBestMeTheme(id);
  };

  // Auth listener & invite verification
  useEffect(() => {
    getRedirectResult(auth).catch((err: unknown) => {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Αυτό το domain (${window.location.hostname}) δεν έχει προστεθεί ακόμη στα Authorized domains του Firebase.`
        );
      } else if (code) {
        setAuthError(`Σφάλμα σύνδεσης (${code}). Δοκίμασε στον Chrome ή στον Safari.`);
      }
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setAuthError('');
      setBootstrapError('');
      if (!nextUser) {
        setUser(null);
        setInviteStatus('none');
        setProfile(null);
        setMyCriteria(null);
        setMirrorOrWarning(null);
        setSayNoGame(null);
        setWhosOnMyTeam(null);
        setJarOfRocks(null);
        setEisenhowerMatrix(null);
        setParetoGame(null);
        setHours168(null);
        setTwoGoodThings(null);
        setSuccessCycle(null);
        setInnerCritic(null);
        setFailureLab(null);
        setHowToTellBadNews(null);
        setRelAccounts(null);
        setEnergyBars(null);
        setBarsDashboard(null);
        setWhatIfSim(null);
        setThreeCircles(null);
        setStateBreaker(null);
        setWhatDoINeed(null);
        setQuotesState(null);
        setNpcFriends([]);
        setLibraryCards([]);
        setFailureLessons([]);
        setBarPeople([]);
        setBarLogs([]);
        setEnergyDays([]);
        setBarPlans([]);
        setStateBreakerRuns([]);
        setInvitedEmails([]);
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      setInviteStatus('checking');
      const allowed = await checkIsUserInvited(nextUser);
      if (!allowed) {
        setInviteStatus('denied');
        setAuthReady(true);
        return;
      }

      setInviteStatus('invited');
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Firestore private listeners (only attached once authenticated & invited)
  useEffect(() => {
    if (!user || inviteStatus !== 'invited') return;

    let unsubProfile: (() => void) | undefined;
    let unsubCriteria: (() => void) | undefined;
    let unsubMirror: (() => void) | undefined;
    let unsubSayNo: (() => void) | undefined;
    let unsubTeam: (() => void) | undefined;
    let unsubJar: (() => void) | undefined;
    let unsubEisenhower: (() => void) | undefined;
    let unsubPareto: (() => void) | undefined;
    let unsubHours: (() => void) | undefined;
    let unsubTwoGood: (() => void) | undefined;
    let unsubSuccessCycle: (() => void) | undefined;
    let unsubInnerCritic: (() => void) | undefined;
    let unsubFailureLab: (() => void) | undefined;
    let unsubBadNews: (() => void) | undefined;
    let unsubRelAccounts: (() => void) | undefined;
    let unsubEnergyBars: (() => void) | undefined;
    let unsubBarsDashboard: (() => void) | undefined;
    let unsubWhatIf: (() => void) | undefined;
    let unsubThreeCircles: (() => void) | undefined;
    let unsubStateBreaker: (() => void) | undefined;
    let unsubWhatDoINeed: (() => void) | undefined;
    let unsubQuotes: (() => void) | undefined;
    let unsubFriends: (() => void) | undefined;
    let unsubLibrary: (() => void) | undefined;
    let unsubLessons: (() => void) | undefined;
    let unsubBarPeople: (() => void) | undefined;
    let unsubBarLogs: (() => void) | undefined;
    let unsubEnergyDays: (() => void) | undefined;
    let unsubBarPlans: (() => void) | undefined;
    let unsubSbRuns: (() => void) | undefined;
    let cancelled = false;

    const bootstrap = async () => {
      try {
        setBootstrapError('');
        // Ensure parent /players/{uid} exists on Firestore before creating subcollection docs,
        // because subcollection security rules check ownsParentPlayer(uid).
        const p = await ensurePlayerProfile(user);
        if (cancelled) return;
        setProfile(p);

        const [
          c,
          m,
          s,
          t,
          j,
          e,
          pa,
          h,
          tw,
          sc,
          ic,
          fl,
          bn,
          ra,
          eb,
          bd,
          wi,
          tc,
          sb,
          wn,
          q,
        ] = await Promise.all([
          ensureMyCriteriaState(user.uid),
          ensureMirrorOrWarningState(user.uid),
          ensureSayNoState(user.uid),
          ensureWhosOnMyTeamState(user.uid),
          ensureJarOfRocksState(user.uid),
          ensureEisenhowerState(user.uid),
          ensureParetoState(user.uid),
          ensureHours168State(user.uid),
          ensureTwoGoodThingsState(user.uid),
          ensureSuccessCycleState(user.uid),
          ensureInnerCriticState(user.uid),
          ensureFailureLabState(user.uid),
          ensureHowToTellBadNewsState(user.uid),
          ensureRelationshipAccountsState(user.uid),
          ensureEnergyBarsState(user.uid),
          ensureBarsDashboardState(user.uid),
          ensureWhatIfSimulatorState(user.uid),
          ensureThreeCirclesState(user.uid),
          ensureStateBreakerState(user.uid),
          ensureWhatDoINeedState(user.uid),
          ensureQuotesState(user.uid),
        ]);
        if (cancelled) return;

        setMyCriteria(c);
        setMirrorOrWarning(m);
        setSayNoGame(s);
        setWhosOnMyTeam(t);
        setJarOfRocks(j);
        setEisenhowerMatrix(e);
        setParetoGame(pa);
        setHours168(h);
        setTwoGoodThings(tw);
        setSuccessCycle(sc);
        setInnerCritic(ic);
        setFailureLab(fl);
        setHowToTellBadNews(bn);
        setRelAccounts(ra);
        setEnergyBars(eb);
        setBarsDashboard(bd);
        setWhatIfSim(wi);
        setThreeCircles(tc);
        setStateBreaker(sb);
        setWhatDoINeed(wn);
        setQuotesState(q);

        unsubProfile = subscribePlayerProfile(user.uid, setProfile);
        unsubCriteria = subscribeMyCriteriaState(user.uid, setMyCriteria);
        unsubMirror = subscribeMirrorOrWarningState(user.uid, setMirrorOrWarning);
        unsubSayNo = subscribeSayNoState(user.uid, setSayNoGame);
        unsubTeam = subscribeWhosOnMyTeamState(user.uid, setWhosOnMyTeam);
        unsubJar = subscribeJarOfRocksState(user.uid, setJarOfRocks);
        unsubEisenhower = subscribeEisenhowerState(user.uid, setEisenhowerMatrix);
        unsubPareto = subscribeParetoState(user.uid, setParetoGame);
        unsubHours = subscribeHours168State(user.uid, setHours168);
        unsubTwoGood = subscribeTwoGoodThingsState(user.uid, setTwoGoodThings);
        unsubSuccessCycle = subscribeSuccessCycleState(user.uid, setSuccessCycle);
        unsubInnerCritic = subscribeInnerCriticState(user.uid, setInnerCritic);
        unsubFailureLab = subscribeFailureLabState(user.uid, setFailureLab);
        unsubBadNews = subscribeHowToTellBadNewsState(user.uid, setHowToTellBadNews);
        unsubRelAccounts = subscribeRelationshipAccountsState(user.uid, setRelAccounts);
        unsubEnergyBars = subscribeEnergyBarsState(user.uid, setEnergyBars);
        unsubBarsDashboard = subscribeBarsDashboardState(user.uid, setBarsDashboard);
        unsubWhatIf = subscribeWhatIfSimulatorState(user.uid, setWhatIfSim);
        unsubThreeCircles = subscribeThreeCirclesState(user.uid, setThreeCircles);
        unsubStateBreaker = subscribeStateBreakerState(user.uid, setStateBreaker);
        unsubWhatDoINeed = subscribeWhatDoINeedState(user.uid, setWhatDoINeed);
        unsubQuotes = subscribeQuotesState(user.uid, setQuotesState);
        unsubFriends = subscribeNpcFriends(user.uid, setNpcFriends);
        unsubLibrary = subscribeLibraryCards(user.uid, setLibraryCards);
        unsubLessons = subscribeFailureLessons(user.uid, setFailureLessons);
        unsubBarPeople = subscribeBarPeople(user.uid, setBarPeople);
        unsubBarLogs = subscribeBarLogs(user.uid, setBarLogs);
        unsubEnergyDays = subscribeEnergyDays(user.uid, setEnergyDays);
        unsubBarPlans = subscribeBarPlans(user.uid, setBarPlans);
        unsubSbRuns = subscribeStateBreakerRuns(user.uid, setStateBreakerRuns);

        if (isOrganizerEmail(user.email)) {
          const list = await fetchInvitedEmails();
          if (!cancelled) setInvitedEmails(list);
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const rawMsg = err instanceof Error ? err.message : String(err);
        console.error('BestMe bootstrap failed:', rawMsg);
        setBootstrapError(
          'Δεν ολοκληρώθηκε η αρχική φόρτωση του λογαριασμού σου. Έλεγξε τη σύνδεσή σου και πάτησε «Δοκίμασε ξανά».'
        );
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubCriteria?.();
      unsubMirror?.();
      unsubSayNo?.();
      unsubTeam?.();
      unsubJar?.();
      unsubEisenhower?.();
      unsubPareto?.();
      unsubHours?.();
      unsubTwoGood?.();
      unsubSuccessCycle?.();
      unsubInnerCritic?.();
      unsubFailureLab?.();
      unsubBadNews?.();
      unsubRelAccounts?.();
      unsubEnergyBars?.();
      unsubBarsDashboard?.();
      unsubWhatIf?.();
      unsubThreeCircles?.();
      unsubStateBreaker?.();
      unsubWhatDoINeed?.();
      unsubQuotes?.();
      unsubFriends?.();
      unsubLibrary?.();
      unsubLessons?.();
      unsubBarPeople?.();
      unsubBarLogs?.();
      unsubEnergyDays?.();
      unsubBarPlans?.();
      unsubSbRuns?.();
    };
  }, [user, inviteStatus, bootstrapRetryKey]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      const code = firebaseErr?.code || 'unknown';
      const isTopWindow = (() => {
        try {
          return window.self === window.top;
        } catch {
          return false;
        }
      })();

      if (
        isTopWindow &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          const rCode = (redirectErr as { code?: string })?.code || code;
          setAuthError(
            `Ο browser μπλόκαρε το παράθυρο σύνδεσης (${rCode}). Άνοιξε τη σελίδα στον Chrome ή στον Safari.`
          );
          return;
        }
      }

      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Το domain «${window.location.hostname}» δεν είναι στα Authorized domains του Firebase (Authentication → Settings → Authorized domains).`
        );
        return;
      }

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          'Το παράθυρο σύνδεσης έκλεισε πριν ολοκληρωθεί. Δοκίμασε ξανά στον Chrome ή στον Safari.'
        );
        return;
      }

      setAuthError(
        `Δεν ολοκληρώθηκε η σύνδεση (${code}). Αν άνοιξες τον σύνδεσμο μέσα από WhatsApp/Viber, άνοιξέ τον στον Chrome ή στον Safari.`
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('games');
  };

  const handleOpenGame = async (gameId: PlayableGameId) => {
    const mod = getGameModule(gameId);
    if (!mod || !mod.available) return;
    setActiveGameId(gameId);
    setActiveTab('play');
    if (user && profile && !profile.helpSeenGames.includes(gameId)) {
      setHelpOpen(true);
      await markGameHelpSeen(user.uid, profile.helpSeenGames, gameId);
    }
  };

  const handleTriggerCelebration = async (payload: CelebrationPayload) => {
    if (!user || !profile) return;
    const nextXp = profile.xp + payload.xpEarned;
    const completed = payload.saveToLibrary
      ? Array.from(new Set([...profile.completedGames, payload.saveToLibrary.gameId]))
      : profile.completedGames;

    const quoteContextGameId =
      payload.gameId ||
      payload.saveToLibrary?.gameId ||
      (activeTab === 'play' ? activeGameId : 'general');

    const { quote, nextSeenQuoteIds, nextCycleSeenQuoteIds } = pickNextQuoteForGame(
      quoteContextGameId,
      quotesState?.seenQuoteIds || [],
      quotesState?.cycleSeenQuoteIds || []
    );

    setQuotesState((prev) =>
      prev
        ? {
            ...prev,
            seenQuoteIds: nextSeenQuoteIds,
            cycleSeenQuoteIds: nextCycleSeenQuoteIds,
          }
        : prev
    );

    await Promise.all([
      updatePlayerProgress(
        user.uid,
        nextXp,
        completed,
        payload.saveToLibrary?.commitmentText || profile.closingCommitment
      ),
      saveSeenQuotes(user.uid, nextSeenQuoteIds, nextCycleSeenQuoteIds),
    ]);

    if (payload.saveToLibrary) {
      await createLibraryCard(user.uid, {
        gameId: payload.saveToLibrary.gameId,
        title: payload.saveToLibrary.title,
        subtitle: payload.saveToLibrary.subtitle,
        commitmentText: payload.saveToLibrary.commitmentText,
        xpAwarded: payload.xpEarned,
        avatar: profile.avatar,
        quote,
      });
    }

    setActiveCelebration({
      ...payload,
      quote,
    });
  };

  const handleToggleFavoriteQuote = async (quoteId: number) => {
    if (!user || !quotesState) return;
    const exists = quotesState.favoriteQuoteIds.includes(quoteId);
    const nextFavs = exists
      ? quotesState.favoriteQuoteIds.filter((id) => id !== quoteId)
      : [...quotesState.favoriteQuoteIds, quoteId];

    setQuotesState((prev) =>
      prev ? { ...prev, favoriteQuoteIds: nextFavs } : prev
    );
    await saveFavoriteQuotes(user.uid, nextFavs);
  };

  const handleAwardXp = async (delta: number) => {
    if (!user || !profile || delta <= 0) return;
    await updatePlayerProgress(
      user.uid,
      profile.xp + delta,
      profile.completedGames,
      profile.closingCommitment
    );
  };

  const handleLogEnergyE10 = async () => {
    if (!user) return;
    const e10 = ENERGY_ACTIVITIES.find((a) => a.id === 'E10');
    if (!e10) return;
    const todayKey = getTodayDateKey();
    const todayDay = await ensureEnergyDay(user.uid, todayKey);
    await saveEnergyDay(user.uid, todayKey, {
      body: Math.max(0, Math.min(100, todayDay.body + e10.deltas.body)),
      mind: Math.max(0, Math.min(100, todayDay.mind + e10.deltas.mind)),
      emotion: Math.max(0, Math.min(100, todayDay.emotion + e10.deltas.emotion)),
      meaning: Math.max(0, Math.min(100, todayDay.meaning + e10.deltas.meaning)),
    });
    await createBarLog(user.uid, {
      kind: 'energy',
      date: todayKey,
      actionId: e10.id,
      actionTitle: e10.title,
      energyDeltas: e10.deltas,
    });
    await handleAwardXp(XP_CONFIG.BARS.LOGGED_ACTION);
  };

  // Determine contextual Help content ("?" button is always visible)
  const activeHelp =
    activeTab === 'play'
      ? getGameModule(activeGameId)?.help || GLOBAL_HELP
      : GLOBAL_HELP;

  // Loading state
  if (!authReady || inviteStatus === 'checking') {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-bm-canvas px-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-bm-primary animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Φόρτωση BestMe...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome / Sign-In Gate (Invite-Only)
  if (!user) {
    return (
      <div
        className="min-h-[100dvh] flex items-center justify-center px-4 py-8"
        style={{
          background:
            'linear-gradient(155deg, var(--bm-hero-glow-a) 0%, var(--bm-canvas) 52%, var(--bm-hero-glow-b) 100%)',
        }}
      >
        <div className="max-w-md w-full bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 sm:p-9 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.12)] text-center">
          <div className="flex justify-center mb-4">
            <div
              className="border border-slate-200/80 rounded-2xl px-3 pt-2 pb-1"
              style={{
                background:
                  'linear-gradient(180deg, var(--bm-hero-glow-b) 0%, var(--bm-hero-glow-a) 100%)',
              }}
            >
              <AvatarCanvas avatar={DEFAULT_AVATAR} expression="happy" size={112} interactive />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">BestMe</h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
            Ένας ιδιωτικός χώρος παιχνιδιού και αυτογνωσίας για να ανακαλύπτεις τις αξίες σου, να φτιάχνεις το avatar σου και να γίνεσαι η καλύτερη εκδοχή του εαυτού σου.
          </p>

          <div className="bg-bm-canvas border border-slate-200/80 rounded-2xl p-3.5 mb-5 text-left flex items-start gap-3">
            <Lock className="w-5 h-5 text-bm-secondary shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Η είσοδος γίνεται μόνο με πρόσκληση. Ό,τι γράφεις και φτιάχνεις μένει απολύτως ιδιωτικό στον δικό σου λογαριασμό.
            </p>
          </div>

          {authError && (
            <p className="text-xs font-medium text-amber-700 mb-4">{authError}</p>
          )}

          <button
            type="button"
            onClick={() => void handleSignIn()}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
            Σύνδεση με Google (Μόνο με πρόσκληση)
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setThemePickerOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Palette className="w-4 h-4 text-bm-primary" />
              <span>Χρώματα & Στυλ</span>
            </button>
            <PWAInstallButton variant="secondary" />
          </div>
        </div>

        <ThemePickerModal
          isOpen={themePickerOpen}
          selectedThemeId={selectedThemeId}
          onSelectTheme={handleSelectTheme}
          onClose={() => setThemePickerOpen(false)}
        />
      </div>
    );
  }

  // Authenticated but NOT on the invite allow-list
  if (inviteStatus === 'denied') {
    return (
      <div className="min-h-[100dvh] bg-bm-canvas flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-7 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            Ιδιωτική εφαρμογή με πρόσκληση
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Ο λογαριασμός <strong>{user.email}</strong> δεν βρίσκεται ακόμη στη λίστα προσκεκλημένων του BestMe.
          </p>
          <p className="text-xs text-slate-500 leading-relaxed mb-6">
            Ζήτησε από το άτομο που σε προσκάλεσε να προσθέσει αυτό το email στη διαχείριση προσκλήσεων και έπειτα δοκίμασε ξανά.
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full min-h-[44px] py-2.5 px-5 rounded-2xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Αλλαγή λογαριασμού
          </button>
        </div>
      </div>
    );
  }

  // Wait for initial profile & game state hydration
  if (
    !profile ||
    !myCriteria ||
    !mirrorOrWarning ||
    !sayNoGame ||
    !whosOnMyTeam ||
    !jarOfRocks ||
    !eisenhowerMatrix ||
    !paretoGame ||
    !hours168 ||
    !twoGoodThings ||
    !successCycle ||
    !innerCritic ||
    !failureLab ||
    !howToTellBadNews ||
    !relAccounts ||
    !energyBars ||
    !barsDashboard ||
    !whatIfSim ||
    !threeCircles ||
    !stateBreaker ||
    !whatDoINeed ||
    !quotesState
  ) {
    if (bootstrapError) {
      return (
        <div className="min-h-[100dvh] bg-bm-canvas flex items-center justify-center px-4 py-10">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Κάτι καθυστέρησε στη φόρτωση</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{bootstrapError}</p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setBootstrapError('');
                  setBootstrapRetryKey((k) => k + 1);
                }}
                className="w-full min-h-[44px] py-2.5 px-5 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.98] transition-all cursor-pointer"
              >
                Δοκίμασε ξανά
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full min-h-[44px] py-2.5 px-5 rounded-2xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Αλλαγή λογαριασμού
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-bm-canvas px-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-bm-primary animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Ετοιμάζουμε τον χώρο σου...</p>
        </div>
      </div>
    );
  }

  const getGameStatusLabel = (gameId: PlayableGameId): string => {
    if (profile.completedGames.includes(gameId)) {
      return 'Ολοκληρώθηκε — παίξε ξανά όποτε θες';
    }
    if (gameId === 'my_criteria') {
      return myCriteria.selectedValues.length > 0
        ? `Σε εξέλιξη (Βήμα ${Math.max(1, myCriteria.step - 1)}/6)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'mirror_or_warning') {
      const done = mirrorOrWarning.stories.filter((s) => s.completed).length;
      return done > 0 ? `Σε εξέλιξη (${done}/6 ιστορίες)` : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'say_no_keep_friendship') {
      const done = sayNoGame.scenarios.filter((s) => s.completed).length;
      return done > 0 ? `Σε εξέλιξη (${done}/3 σενάρια)` : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'whos_on_my_team') {
      return whosOnMyTeam.selectedNpcIds.length > 0
        ? `Σε εξέλιξη (Βήμα ${whosOnMyTeam.step}/3)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'jar_of_rocks') {
      return jarOfRocks.bigRocks.length > 0
        ? `Σε εξέλιξη (Βήμα ${jarOfRocks.step}/4)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'eisenhower_matrix') {
      return eisenhowerMatrix.placements.length > 0
        ? `Σε εξέλιξη (${eisenhowerMatrix.placements.length}/20 κάρτες)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'pareto_80_20') {
      return paretoGame.selectedGoalId
        ? `Σε εξέλιξη (Βήμα ${paretoGame.step}/4)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'hours_168') {
      const flexSum =
        hours168.flexibleHours.study +
        hours168.flexibleHours.friends +
        hours168.flexibleHours.socialMedia +
        hours168.flexibleHours.family +
        hours168.flexibleHours.hobby +
        hours168.flexibleHours.rest;
      return flexSum > 0
        ? `Σε εξέλιξη (Βήμα ${hours168.step}/2)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'two_good_things') {
      const done = twoGoodThings.dilemmas.filter((d) => d.completed).length;
      return done > 0 ? `Σε εξέλιξη (${done}/6 διλήμματα)` : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'success_cycle') {
      const done = successCycle.stories.filter((s) => s.completed).length;
      return done > 0 ? `Σε εξέλιξη (${done}/3 ιστορίες)` : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'inner_critic') {
      return innerCritic.completedRounds.length > 0
        ? `Σε εξέλιξη (${innerCritic.completedRounds.length}/5 γύροι)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'failure_lab') {
      return failureLab.totalDebriefs > 0
        ? `${failureLab.totalDebriefs}/3 αναλύσεις για ορόσημο`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'how_to_tell_bad_news') {
      const done = howToTellBadNews.scenarios.filter((s) => s.completed).length;
      return done > 0 ? `Σε εξέλιξη (${done}/3 σενάρια)` : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'relationship_accounts') {
      return relAccounts.totalActionsLogged > 0
        ? `${relAccounts.totalActionsLogged} καταγραφές`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'energy_bars') {
      return energyBars.completedDaysCount > 0
        ? `${energyBars.completedDaysCount} ημέρες απολογισμού`
        : energyBars.firstUsed
        ? 'Σε εξέλιξη'
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'bars_dashboard') {
      return barsDashboard.firstUsed ? 'Ενεργό ταμπλό' : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'what_if_simulator') {
      return whatIfSim.triedCount > 0
        ? `${whatIfSim.triedCount} δοκιμές`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'three_circles') {
      return threeCircles.placements.length > 0
        ? `Σε εξέλιξη (${threeCircles.placements.length}/20 κάρτες)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'state_breaker') {
      return stateBreaker.totalRuns > 0
        ? `${stateBreaker.totalRuns}/10 γύροι για ορόσημο`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    if (gameId === 'what_do_i_need') {
      const answered = whatDoINeed.answers.filter(Boolean).length;
      return answered > 0
        ? `Σε εξέλιξη (${answered}/12 καταστάσεις)`
        : 'Έτοιμο για να ξεκινήσεις';
    }
    return 'Έτοιμο για να ξεκινήσεις';
  };

  const hasGameProgress = (gameId: PlayableGameId): boolean => {
    if (gameId === 'my_criteria') return myCriteria.selectedValues.length > 0;
    if (gameId === 'mirror_or_warning') {
      return mirrorOrWarning.stories.some((s) => Boolean(s.choice));
    }
    if (gameId === 'say_no_keep_friendship') {
      return sayNoGame.scenarios.some((s) => s.selectedReplies.length > 0 || s.completed);
    }
    if (gameId === 'whos_on_my_team') {
      return whosOnMyTeam.selectedNpcIds.length > 0;
    }
    if (gameId === 'jar_of_rocks') return jarOfRocks.bigRocks.length > 0;
    if (gameId === 'eisenhower_matrix') return eisenhowerMatrix.placements.length > 0;
    if (gameId === 'pareto_80_20') return Boolean(paretoGame.selectedGoalId);
    if (gameId === 'hours_168') {
      return (
        hours168.flexibleHours.study +
          hours168.flexibleHours.friends +
          hours168.flexibleHours.socialMedia +
          hours168.flexibleHours.family +
          hours168.flexibleHours.hobby +
          hours168.flexibleHours.rest >
        0
      );
    }
    if (gameId === 'two_good_things') {
      return twoGoodThings.dilemmas.some((d) => Boolean(d.chosenOptionId));
    }
    if (gameId === 'success_cycle') {
      return successCycle.stories.some((s) => s.beliefFound || s.actionFound);
    }
    if (gameId === 'inner_critic') {
      return innerCritic.completedRounds.length > 0;
    }
    if (gameId === 'failure_lab') {
      return failureLab.totalDebriefs > 0;
    }
    if (gameId === 'how_to_tell_bad_news') {
      return Boolean(howToTellBadNews.parentPersonality);
    }
    if (gameId === 'relationship_accounts') {
      return relAccounts.firstUsed || relAccounts.totalActionsLogged > 0;
    }
    if (gameId === 'energy_bars') {
      return energyBars.firstUsed || energyBars.completedDaysCount > 0;
    }
    if (gameId === 'bars_dashboard') {
      return barsDashboard.firstUsed;
    }
    if (gameId === 'what_if_simulator') {
      return whatIfSim.firstUsed || whatIfSim.triedCount > 0;
    }
    if (gameId === 'three_circles') {
      return threeCircles.placements.length > 0;
    }
    if (gameId === 'state_breaker') {
      return stateBreaker.totalRuns > 0;
    }
    if (gameId === 'what_do_i_need') {
      return whatDoINeed.answers.some(Boolean);
    }
    return false;
  };

  const availableChapters = CHAPTERS.filter((ch) => ch.available);
  const visibleChapters =
    selectedChapterId === 'all'
      ? availableChapters
      : availableChapters.filter((ch) => ch.id === selectedChapterId);
  const xpInCurrentLevel = profile.xp % 100;

  return (
    <div className="min-h-[100dvh] bg-bm-canvas flex flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      {/* Top Bar Contract: [Brand title] — [4 clean nav links] — [1 primary action (? Help)] */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            BestMe
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('games')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'games' || activeTab === 'play'
                  ? 'border-bm-primary text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Παιχνίδια
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('avatar')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'avatar'
                  ? 'border-bm-primary text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Avatar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'library'
                  ? 'border-bm-primary text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Βιβλιοθήκη
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-bm-primary text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Προφίλ
            </button>
          </nav>

          {/* Always-visible "?" Help button */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Βοήθεια: Τι κάνω εδώ;"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>? Βοήθεια</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-8">
        {/* GAMES HUB */}
        {activeTab === 'games' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Phone-First Bright Hero Card */}
            <section
              className="border border-slate-200/80 rounded-3xl p-4 sm:p-7 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 sm:gap-6 shadow-[0_8px_28px_-10px_rgba(15,23,42,0.09)]"
              style={{
                background:
                  'linear-gradient(135deg, var(--bm-hero-glow-a) 0%, #FFFFFF 52%, var(--bm-hero-glow-b) 100%)',
              }}
            >
              <div className="flex items-center gap-3.5 sm:gap-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('avatar')}
                  aria-label="Επεξεργασία Avatar"
                  className="bg-white/90 border border-slate-200/80 rounded-2xl px-1.5 pt-1 pb-0.5 shrink-0 shadow-2xs active:scale-[0.97] transition-transform cursor-pointer"
                >
                  <AvatarCanvas
                    avatar={profile.avatar}
                    expression="happy"
                    size={88}
                    interactive
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 mb-1">
                    <span className="font-semibold text-slate-800">Επίπεδο {profile.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-bold text-bm-secondary-dark tabular-nums">
                      {profile.xp} XP
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden sm:inline">Ιδιωτικός χώρος</span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-bold text-slate-900 truncate">
                    Γεια σου, {profile.displayName}!
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-snug line-clamp-2 sm:line-clamp-none">
                    Διάλεξε μια σύντομη πρόκληση — όσα γράφεις μένουν μόνο δικά σου.
                  </p>
                  <div className="mt-2.5 max-w-xs">
                    <div className="w-full h-2 bg-white/80 border border-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-bm-primary rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(8, xpInCurrentLevel)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleOpenGame('bars_dashboard')}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-2xl bg-bm-primary text-xs font-semibold text-white hover:bg-bm-primary-hover active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span className="truncate">Όλες οι μπάρες</span>
                </button>
                <button
                  type="button"
                  onClick={() => setThemePickerOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-4 h-4 text-bm-primary shrink-0" />
                  <span className="truncate">Χρώματα & Στυλ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupportOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border text-xs font-semibold text-bm-secondary-dark hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <HeartHandshake className="w-4 h-4 shrink-0" />
                  <span className="truncate">Θέλω να μιλήσω</span>
                </button>
                <PWAInstallButton variant="secondary" />
              </div>
            </section>

            {/* Mobile & Desktop Quick Chapter Filter Strip */}
            <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
              <div
                role="tablist"
                aria-label="Επιλογή ενότητας"
                className="inline-flex items-center gap-2 p-1.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedChapterId === 'all'}
                  onClick={() => setSelectedChapterId('all')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedChapterId === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  Όλες ({availableChapters.reduce((sum, c) => sum + c.games.length, 0)})
                </button>
                {availableChapters.map((ch) => {
                  const active = selectedChapterId === ch.id;
                  const doneCount = ch.games.filter((g) =>
                    profile.completedGames.includes(g.id)
                  ).length;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedChapterId(ch.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        active
                          ? 'bg-bm-primary text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                      }`}
                    >
                      {ch.title} ({doneCount}/{ch.games.length})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CHAPTERS & GAMES MENU (HUB) */}
            {visibleChapters.map((chapter) => (
              <section key={chapter.id} className="space-y-3.5 sm:space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
                  <div>
                    <p className="text-xs font-bold text-bm-secondary-dark mb-0.5">
                      Ενότητα
                    </p>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                      {chapter.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                      {chapter.subtitle}
                    </p>
                    {chapter.suggestedOrderNote && (
                      <p className="text-xs font-medium text-bm-secondary-dark mt-1">
                        {chapter.suggestedOrderNote}
                      </p>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-500 tabular-nums">
                    {
                      chapter.games.filter((g) =>
                        profile.completedGames.includes(g.id)
                      ).length
                    }
                    /{chapter.games.length} ολοκληρωμένα
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  {chapter.games.map((game) => {
                    const isCompleted = profile.completedGames.includes(game.id);
                    const inProgress = hasGameProgress(game.id);
                    return (
                      <article
                        key={game.id}
                        className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 flex flex-col justify-between shadow-[0_6px_24px_-10px_rgba(15,23,42,0.08)]"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className="font-semibold text-bm-primary">
                                Παιχνίδι {game.orderLabel || game.orderInChapter} · {game.themeTag}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                ~{game.estimatedMinutes} λ.
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold text-bm-secondary-dark tabular-nums">
                                +{game.xpReward} XP
                              </span>
                            </div>

                            {isCompleted && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-bm-secondary-dark">
                                <Check className="w-3.5 h-3.5" />
                                Ολοκληρώθηκε
                              </span>
                            )}
                          </div>

                          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1.5">
                            {game.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4 sm:mb-6">
                            {game.subtitle}
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3.5 border-t border-slate-100">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Award className="w-4 h-4 text-bm-secondary shrink-0" />
                            <span>{getGameStatusLabel(game.id)}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleOpenGame(game.id)}
                            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-xs"
                          >
                            <Sparkles className="w-4 h-4" />
                            {isCompleted
                              ? 'Παίξε ξανά'
                              : inProgress
                              ? 'Συνέχεια'
                              : 'Ξεκίνα τώρα'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}

            {/* Library Quick Card */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
              {CHAPTERS.some((ch) => !ch.available) && (
                <div className="lg:col-span-8 bg-slate-100/80 border border-slate-200 rounded-3xl p-5 sm:p-6">
                  <p className="text-xs font-semibold text-slate-500 mb-1">
                    Επόμενες ενότητες (έρχονται σταδιακά)
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">
                    Το BestMe μεγαλώνει μαζί σου
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CHAPTERS.filter((ch) => !ch.available).map((ch) => (
                      <div
                        key={ch.id}
                        className="bg-white/80 border border-slate-200/90 rounded-2xl p-3.5"
                      >
                        <p className="text-sm font-bold text-slate-800">{ch.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{ch.subtitle}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <aside
                className={`${
                  CHAPTERS.some((ch) => !ch.available)
                    ? 'lg:col-span-4'
                    : 'lg:col-span-12'
                } bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_24px_-10px_rgba(15,23,42,0.06)]`}
              >
                <div>
                  <p className="text-xs font-semibold text-bm-secondary-dark mb-1">
                    Ιδιωτικό άλμπουμ
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">
                    Η Βιβλιοθήκη σου
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Κάθε μεγάλο ορόσημο αποθηκεύει μια κάρτα με το avatar σου, τη φράση που διάλεξες και τα μαθήματά σου.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl border border-slate-200 bg-bm-canvas text-xs font-semibold text-slate-900 hover:border-bm-primary hover:text-bm-primary active:scale-[0.98] transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <BookMarked className="w-4 h-4" />
                  Άνοιξε τη Βιβλιοθήκη ({libraryCards.length})
                </button>
              </aside>
            </section>
          </div>
        )}

        {/* ACTIVE GAME VIEW */}
        {activeTab === 'play' && activeGameId === 'my_criteria' && (
          <MyCriteriaGame
            profile={profile}
            gameState={myCriteria}
            friends={npcFriends}
            onSaveGameState={(patch) => saveMyCriteriaState(user.uid, patch)}
            onCreateFriend={(name, note, avatar) =>
              createNpcFriend(user.uid, name, note, avatar)
            }
            onUpdateFriendDetails={(friendId, name, note, avatar) =>
              updateNpcFriendDetails(user.uid, friendId, name, note, avatar)
            }
            onSaveFriendRatings={(friendId, ratings, ratedComplete) =>
              saveNpcFriendRatings(user.uid, friendId, ratings, ratedComplete)
            }
            onSaveFriendSituations={(friendId, situations, situationsComplete) =>
              saveNpcFriendSituations(user.uid, friendId, situations, situationsComplete)
            }
            onDeleteFriend={(friendId) => deleteNpcFriend(user.uid, friendId)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'mirror_or_warning' && (
          <MirrorOrWarningGame
            gameState={mirrorOrWarning}
            onSaveGameState={(patch) => saveMirrorOrWarningState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'say_no_keep_friendship' && (
          <SayNoGame
            gameState={sayNoGame}
            onSaveGameState={(patch) => saveSayNoState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'whos_on_my_team' && (
          <WhosOnMyTeamGame
            gameState={whosOnMyTeam}
            game1SelectedValues={myCriteria.selectedValues}
            onSaveGameState={(patch) => saveWhosOnMyTeamState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'jar_of_rocks' && (
          <JarOfRocksGame
            gameState={jarOfRocks}
            onSaveGameState={(patch) => saveJarOfRocksState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'eisenhower_matrix' && (
          <EisenhowerMatrixGame
            gameState={eisenhowerMatrix}
            onSaveGameState={(patch) => saveEisenhowerState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'pareto_80_20' && (
          <ParetoGame
            gameState={paretoGame}
            onSaveGameState={(patch) => saveParetoState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'hours_168' && (
          <Hours168Game
            gameState={hours168}
            jarBigRocks={jarOfRocks.bigRocks}
            onSaveGameState={(patch) => saveHours168State(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'two_good_things' && (
          <TwoGoodThingsGame
            gameState={twoGoodThings}
            game1SelectedValues={myCriteria.selectedValues}
            onSaveGameState={(patch) => saveTwoGoodThingsState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'success_cycle' && (
          <SuccessCycleGame
            gameState={successCycle}
            onSaveGameState={(patch) => saveSuccessCycleState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'inner_critic' && (
          <InnerCriticGame
            gameState={innerCritic}
            onSaveGameState={(patch) => saveInnerCriticState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'failure_lab' && (
          <FailureLabGame
            gameState={failureLab}
            lessons={failureLessons}
            onSaveGameState={(patch) => saveFailureLabState(user.uid, patch)}
            onCreateLesson={(data) => createFailureLesson(user.uid, data)}
            onTriggerCelebration={handleTriggerCelebration}
            onOpenSupport={() => setSupportOpen(true)}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'how_to_tell_bad_news' && (
          <HowToTellBadNewsGame
            gameState={howToTellBadNews}
            onSaveGameState={(patch) => saveHowToTellBadNewsState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onOpenSupport={() => setSupportOpen(true)}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'relationship_accounts' && (
          <RelationshipAccountsView
            gameState={relAccounts}
            people={barPeople}
            logs={barLogs}
            npcFriends={npcFriends}
            onCreatePerson={(name, role, avatar, importedId) =>
              createBarPerson(user.uid, name, role, avatar, importedId)
            }
            onUpdatePersonScore={(personId, score) =>
              updateBarPersonScore(user.uid, personId, score)
            }
            onDeletePerson={(personId) => deleteBarPerson(user.uid, personId)}
            onCreateLog={(data) => createBarLog(user.uid, data)}
            onSaveGameState={(patch) => saveRelationshipAccountsState(user.uid, patch)}
            onAwardXp={handleAwardXp}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'energy_bars' && (
          <EnergyBarsView
            gameState={energyBars}
            energyDays={energyDays}
            logs={barLogs}
            onSaveEnergyDay={(dateId, patch) => saveEnergyDay(user.uid, dateId, patch)}
            onCreateLog={(data) => createBarLog(user.uid, data)}
            onSaveGameState={(patch) => saveEnergyBarsState(user.uid, patch)}
            onAwardXp={handleAwardXp}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'bars_dashboard' && (
          <BarsDashboardView
            gameState={barsDashboard}
            relState={relAccounts}
            people={barPeople}
            energyDays={energyDays}
            logs={barLogs}
            onSaveGameState={(patch) => saveBarsDashboardState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onOpenRelationships={() => void handleOpenGame('relationship_accounts')}
            onOpenEnergy={() => void handleOpenGame('energy_bars')}
            onOpenSimulator={() => void handleOpenGame('what_if_simulator')}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'what_if_simulator' && (
          <WhatIfSimulatorView
            gameState={whatIfSim}
            relState={relAccounts}
            people={barPeople}
            energyDays={energyDays}
            plans={barPlans}
            onSaveGameState={(patch) => saveWhatIfSimulatorState(user.uid, patch)}
            onSaveRelState={(patch) => saveRelationshipAccountsState(user.uid, patch)}
            onUpdatePersonScore={(personId, score) =>
              updateBarPersonScore(user.uid, personId, score)
            }
            onSaveEnergyDay={(dateId, patch) => saveEnergyDay(user.uid, dateId, patch)}
            onCreateLog={(data) => createBarLog(user.uid, data)}
            onCreatePlan={(data) => createBarPlan(user.uid, data)}
            onTogglePlanDone={(planId, done) => toggleBarPlanDone(user.uid, planId, done)}
            onDeletePlan={(planId) => deleteBarPlan(user.uid, planId)}
            onTriggerCelebration={handleTriggerCelebration}
            onOpenRelationships={() => void handleOpenGame('relationship_accounts')}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'three_circles' && (
          <ThreeCirclesGame
            gameState={threeCircles}
            onSaveGameState={(patch) => saveThreeCirclesState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'state_breaker' && (
          <StateBreakerGame
            gameState={stateBreaker}
            runs={stateBreakerRuns}
            onSaveGameState={(patch) => saveStateBreakerState(user.uid, patch)}
            onCreateRun={(data) => createStateBreakerRun(user.uid, data)}
            onLogEnergyE10={handleLogEnergyE10}
            onTriggerCelebration={handleTriggerCelebration}
            onOpenSupport={() => setSupportOpen(true)}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'play' && activeGameId === 'what_do_i_need' && (
          <WhatDoINeedGame
            gameState={whatDoINeed}
            onSaveGameState={(patch) => saveWhatDoINeedState(user.uid, patch)}
            onTriggerCelebration={handleTriggerCelebration}
            onExitToHub={() => setActiveTab('games')}
          />
        )}

        {/* AVATAR EDITOR VIEW */}
        {activeTab === 'avatar' && (
          <div className="space-y-6">
            <div className="border-b border-stone-200 pb-5">
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
                Στούντιο Avatar
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                Προσαρμόζεις το avatar σου όσες φορές θέλεις.
              </p>
            </div>
            <AvatarEditor
              initialAvatar={profile.avatar}
              initialDisplayName={profile.displayName}
              onSave={(name, avatar: AvatarConfig) =>
                updatePlayerAvatar(user.uid, name, avatar)
              }
            />
          </div>
        )}

        {/* LIBRARY VIEW */}
        {activeTab === 'library' && (
          <LibraryView
            cards={libraryCards}
            quotesState={quotesState}
            lessons={failureLessons}
            onToggleFavoriteQuote={(quoteId) => void handleToggleFavoriteQuote(quoteId)}
            onDeleteLesson={(lessonId) => void deleteFailureLesson(user.uid, lessonId)}
            onPlayGame={() => void handleOpenGame('my_criteria')}
            onPlayFailureLab={() => void handleOpenGame('failure_lab')}
          />
        )}

        {/* PROFILE & ALLOW-LIST VIEW */}
        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            userEmail={user.email || ''}
            isOrganizer={isOrganizer}
            invitedEmails={invitedEmails}
            selectedThemeId={selectedThemeId}
            onSelectTheme={handleSelectTheme}
            onInviteEmail={async (email, label) => {
              await addInvitedEmail(user.uid, email, label);
              const list = await fetchInvitedEmails();
              setInvitedEmails(list);
            }}
            onRemoveInvite={async (email) => {
              await removeInvitedEmail(email);
              const list = await fetchInvitedEmails();
              setInvitedEmails(list);
            }}
            onEditAvatar={() => setActiveTab('avatar')}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (within 15% sticky height cap) */}
      <nav
        aria-label="Κύρια πλοήγηση"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-4 min-h-[60px] pb-[env(safe-area-inset-bottom)]"
      >
        <button
          type="button"
          onClick={() => setActiveTab('games')}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium cursor-pointer active:scale-95 transition-transform ${
            activeTab === 'games' || activeTab === 'play'
              ? 'text-bm-primary font-bold'
              : 'text-slate-500'
          }`}
        >
          {(activeTab === 'games' || activeTab === 'play') && (
            <span className="absolute top-0 w-8 h-1 rounded-b-full bg-bm-primary" />
          )}
          <Compass className="w-5 h-5" />
          <span>Παιχνίδια</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('avatar')}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium cursor-pointer active:scale-95 transition-transform ${
            activeTab === 'avatar' ? 'text-bm-primary font-bold' : 'text-slate-500'
          }`}
        >
          {activeTab === 'avatar' && (
            <span className="absolute top-0 w-8 h-1 rounded-b-full bg-bm-primary" />
          )}
          <Sparkles className="w-5 h-5" />
          <span>Avatar</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium cursor-pointer active:scale-95 transition-transform ${
            activeTab === 'library' ? 'text-bm-primary font-bold' : 'text-slate-500'
          }`}
        >
          {activeTab === 'library' && (
            <span className="absolute top-0 w-8 h-1 rounded-b-full bg-bm-primary" />
          )}
          <BookMarked className="w-5 h-5" />
          <span>Βιβλιοθήκη</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium cursor-pointer active:scale-95 transition-transform ${
            activeTab === 'profile' ? 'text-bm-primary font-bold' : 'text-slate-500'
          }`}
        >
          {activeTab === 'profile' && (
            <span className="absolute top-0 w-8 h-1 rounded-b-full bg-bm-primary" />
          )}
          <UserIcon className="w-5 h-5" />
          <span>Προφίλ</span>
        </button>
      </nav>

      {/* Modals */}
      <HelpModal
        isOpen={helpOpen}
        gameTitle={activeHelp.gameTitle}
        steps={activeHelp.steps}
        exampleText={activeHelp.exampleText}
        onClose={() => setHelpOpen(false)}
      />

      <CelebrationModal
        celebration={activeCelebration}
        avatar={profile.avatar}
        favoriteQuoteIds={quotesState.favoriteQuoteIds}
        onToggleFavoriteQuote={(quoteId) => void handleToggleFavoriteQuote(quoteId)}
        onClose={() => setActiveCelebration(null)}
      />

      <SupportModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
      />

      <ThemePickerModal
        isOpen={themePickerOpen}
        selectedThemeId={selectedThemeId}
        onSelectTheme={handleSelectTheme}
        onClose={() => setThemePickerOpen(false)}
      />
    </div>
  );
}
