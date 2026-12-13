import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  History,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AvatarConfig,
  BarLogEntry,
  BarPerson,
  BarPersonRole,
  CelebrationPayload,
  NpcFriend,
  RelationshipAccountsState,
  RelationshipActionDef,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import {
  ACCESSORIES,
  DEFAULT_AVATAR,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../../components/avatar/avatarOptions';
import {
  BAR_PERSON_ROLES,
  FEELING_QUIZ_OPTIONS,
  PRESENCE_QUIZ_OPTIONS,
  RELATIONSHIP_ACTIONS,
  RELATIONSHIP_CONTRIBUTION_LINE,
  formatShortGreekDate,
  getIsoWeekKey,
  getTodayDateKey,
} from './data';
import {
  BarsReflectionBanner,
  EightWeekTrendChart,
  MeterBar,
} from './components/BarCharts';

interface RelationshipAccountsViewProps {
  gameState: RelationshipAccountsState;
  people: BarPerson[];
  logs: BarLogEntry[];
  npcFriends: NpcFriend[];
  onCreatePerson: (
    name: string,
    role: BarPersonRole,
    avatar: AvatarConfig,
    importedFromFriendId?: string
  ) => Promise<BarPerson>;
  onUpdatePersonScore: (personId: string, nextScore: number) => Promise<void>;
  onDeletePerson: (personId: string) => Promise<void>;
  onCreateLog: (data: {
    kind: 'relationship' | 'energy';
    date?: string;
    personId?: string;
    personName?: string;
    actionId: string;
    actionTitle: string;
    points?: number;
    presenceChoice?: string;
    feelingChoice?: string;
    note?: string;
  }) => Promise<BarLogEntry>;
  onSaveGameState: (patch: Partial<RelationshipAccountsState>) => Promise<void>;
  onAwardXp: (delta: number) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

type ActivePanel = 'log' | 'quiz' | 'history';

const PRESET_PERSON_AVATARS: AvatarConfig[] = [
  {
    ...DEFAULT_AVATAR,
    hairStyle: 'high-ponytail',
    hairColor: 'espresso',
    outfit: 'hoodie-joggers',
    outfitColor: 'teal',
  },
  {
    ...DEFAULT_AVATAR,
    skinTone: 'olive',
    hairStyle: 'bob-blunt',
    hairColor: 'black',
    outfit: 'denim-tee',
    outfitColor: 'coral',
  },
  {
    ...DEFAULT_AVATAR,
    skinTone: 'fair',
    hairStyle: 'curly-afro',
    hairColor: 'copper',
    outfit: 'sweater-skirt',
    outfitColor: 'indigo',
  },
  {
    ...DEFAULT_AVATAR,
    skinTone: 'tan',
    hairStyle: 'dutch-braids',
    hairColor: 'black',
    outfit: 'varsity',
    outfitColor: 'amber',
  },
];

export const RelationshipAccountsView: React.FC<RelationshipAccountsViewProps> = ({
  gameState,
  people,
  logs,
  npcFriends,
  onCreatePerson,
  onUpdatePersonScore,
  onDeletePerson,
  onCreateLog,
  onSaveGameState,
  onAwardXp,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const [selectedPersonId, setSelectedPersonId] = useState<string>('');
  const [activePanel, setActivePanel] = useState<ActivePanel>('log');
  const [showAddPerson, setShowAddPerson] = useState(false);

  // Add NPC Person state
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<BarPersonRole>('Φίλη');
  const [newAvatar, setNewAvatar] = useState<AvatarConfig>(PRESET_PERSON_AVATARS[0]);
  const [savingPerson, setSavingPerson] = useState(false);

  // Direct log state
  const [customMode, setCustomMode] = useState(false);
  const [customNote, setCustomNote] = useState('');
  const [selectedActionId, setSelectedActionId] = useState<string>('R1');
  const [actionNote, setActionNote] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState('');

  // Mini Quiz (3 MC questions) state
  const [quizStep, setQuizStep] = useState<1 | 2 | 3>(1);
  const [quizActionId, setQuizActionId] = useState<string>('R1');
  const [quizPresenceId, setQuizPresenceId] = useState<string>('present');
  const [quizFeeling, setQuizFeeling] = useState<string>('Καλά');

  const activePerson = useMemo(() => {
    if (people.length === 0) return null;
    return people.find((p) => p.id === selectedPersonId) || people[0];
  }, [people, selectedPersonId]);

  const overallAverage = useMemo(() => {
    if (people.length === 0) return 50;
    const sum = people.reduce((acc, p) => acc + p.score, 0);
    return Math.round(sum / people.length);
  }, [people]);

  const relationshipLogs = useMemo(
    () => logs.filter((l) => l.kind === 'relationship'),
    [logs]
  );

  const personLogs = useMemo(() => {
    if (!activePerson) return relationshipLogs;
    return relationshipLogs.filter((l) => l.personId === activePerson.id);
  }, [relationshipLogs, activePerson]);

  const importableFriends = useMemo(() => {
    const importedIds = new Set(people.map((p) => p.importedFromFriendId).filter(Boolean));
    return npcFriends.filter((f) => !importedIds.has(f.id));
  }, [npcFriends, people]);

  const currentWeekKey = getIsoWeekKey();

  const buildUpdatedSnapshots = (nextAvg: number) => {
    const existing = gameState.weeklySnapshots || [];
    const idx = existing.findIndex((s) => s.weekKey === currentWeekKey);
    if (idx >= 0) {
      const next = [...existing];
      next[idx] = { weekKey: currentWeekKey, avgScore: nextAvg };
      return next.slice(-8);
    }
    return [...existing, { weekKey: currentWeekKey, avgScore: nextAvg }].slice(-8);
  };

  const ensureFirstUseReward = async (
    nextPeople: BarPerson[],
    triggerModalIfNew: boolean
  ) => {
    const avg =
      nextPeople.length > 0
        ? Math.round(nextPeople.reduce((s, p) => s + p.score, 0) / nextPeople.length)
        : 50;
    const snapshots = buildUpdatedSnapshots(avg);

    if (!gameState.firstUsed) {
      await onSaveGameState({
        firstUsed: true,
        bestOverallScore: Math.max(gameState.bestOverallScore, avg),
        weeklySnapshots: snapshots,
        celebrationsEarned: Array.from(
          new Set([...gameState.celebrationsEarned, 'first_use'])
        ),
      });
      if (triggerModalIfNew) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Άνοιξες τον λογαριασμό σχέσεων!',
          message:
            'Έφτιαξες το πρώτο σου πρόσωπο. Κάθε μικρή πράξη φροντίδας χτίζει εμπιστοσύνη στον δικό σου ρυθμό.',
          xpEarned: XP_CONFIG.BARS.FIRST_USE,
          gameId: 'relationship_accounts',
        });
      }
      return true;
    }

    await onSaveGameState({
      weeklySnapshots: snapshots,
    });
    return false;
  };

  const handleAddCustomPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || savingPerson) return;
    setSavingPerson(true);
    try {
      const created = await onCreatePerson(trimmed, newRole, newAvatar, '');
      setSelectedPersonId(created.id);
      setNewName('');
      setShowAddPerson(false);
      await ensureFirstUseReward([...people, created], true);
    } finally {
      setSavingPerson(false);
    }
  };

  const handleImportFriend = async (friend: NpcFriend) => {
    if (savingPerson) return;
    setSavingPerson(true);
    try {
      const created = await onCreatePerson(
        friend.name,
        'Φίλη',
        friend.avatar,
        friend.id
      );
      setSelectedPersonId(created.id);
      setShowAddPerson(false);
      await ensureFirstUseReward([...people, created], true);
    } finally {
      setSavingPerson(false);
    }
  };

  const processActionLog = async (params: {
    person: BarPerson;
    actionId: string;
    actionTitle: string;
    points: number;
    presenceChoice?: string;
    feelingChoice?: string;
    note?: string;
    fromQuiz?: boolean;
  }) => {
    const nextScore = Math.max(0, Math.min(100, params.person.score + params.points));
    await onUpdatePersonScore(params.person.id, nextScore);
    await onCreateLog({
      kind: 'relationship',
      date: getTodayDateKey(),
      personId: params.person.id,
      personName: params.person.name,
      actionId: params.actionId,
      actionTitle: params.actionTitle,
      points: params.points,
      presenceChoice: params.presenceChoice || '',
      feelingChoice: params.feelingChoice || '',
      note: params.note || '',
    });

    const updatedPeople = people.map((p) =>
      p.id === params.person.id ? { ...p, score: nextScore } : p
    );
    const nextAvg =
      updatedPeople.length > 0
        ? Math.round(
            updatedPeople.reduce((acc, p) => acc + p.score, 0) / updatedPeople.length
          )
        : 50;

    const nextTotal = gameState.totalActionsLogged + 1;
    const isApologyOrHonest =
      params.actionId === 'R4' || params.actionId === 'R7';
    const shouldBigMilestone =
      isApologyOrHonest && !gameState.apologyOrHonestDone;
    const isFirstAction = nextTotal === 1;
    const isFifthAction = nextTotal > 0 && nextTotal % 5 === 0;
    const isNewPersonalBest =
      nextAvg > gameState.bestOverallScore && nextTotal >= 1;

    const needsFirstUseBonus = !gameState.firstUsed;
    const actionXp =
      XP_CONFIG.BARS.LOGGED_ACTION +
      (needsFirstUseBonus ? XP_CONFIG.BARS.FIRST_USE : 0);

    const nextCelebrations = [...gameState.celebrationsEarned];
    if (needsFirstUseBonus) nextCelebrations.push('first_use');
    if (shouldBigMilestone) nextCelebrations.push('apology_or_honest');
    if (isFirstAction) nextCelebrations.push('first_action');
    if (isFifthAction) nextCelebrations.push(`fifth_${nextTotal}`);

    await onSaveGameState({
      firstUsed: true,
      totalActionsLogged: nextTotal,
      bestOverallScore: Math.max(gameState.bestOverallScore, nextAvg),
      apologyOrHonestDone: gameState.apologyOrHonestDone || isApologyOrHonest,
      weeklySnapshots: buildUpdatedSnapshots(nextAvg),
      celebrationsEarned: Array.from(new Set(nextCelebrations)).slice(0, 15),
    });

    if (shouldBigMilestone) {
      await onTriggerCelebration({
        level: 'big',
        title:
          params.actionId === 'R4'
            ? 'Ζήτησες ειλικρινά συγγνώμη!'
            : 'Είπες την αλήθεια με ευγένεια!',
        message:
          'Αυτές οι κινήσεις θέλουν αληθινό θάρρος και φροντίζουν τη σχέση σε βάθος.',
        xpEarned: actionXp + XP_CONFIG.BARS.BIG_MILESTONE,
        gameId: 'relationship_accounts',
        saveToLibrary: {
          gameId: 'relationship_accounts',
          title: 'Ο λογαριασμός των σχέσεων',
          subtitle: `${params.person.name} (${params.person.role})`,
          commitmentText: `${params.actionTitle}${params.note ? ` — «${params.note}»` : ''}`,
        },
      });
    } else if (isFirstAction) {
      await onTriggerCelebration({
        level: 'small',
        title: 'Πρώτη καταγραφή σχέσης!',
        message:
          'Έκανες την αρχή. Η μπάρα δείχνει μόνο τις δικές σου πράξεις — συνέχισε ήρεμα.',
        xpEarned: actionXp,
        gameId: 'relationship_accounts',
      });
    } else if (isFifthAction) {
      await onTriggerCelebration({
        level: 'small',
        title: `${nextTotal} καταγραφές φροντίδας!`,
        message: 'Η συνέπεια στις μικρές πράξεις χτίζει γερά θεμέλια.',
        xpEarned: actionXp,
        gameId: 'relationship_accounts',
      });
    } else if (isNewPersonalBest) {
      await onTriggerCelebration({
        level: 'small',
        title: 'Νέο ρεκόρ συνολικής προόδου!',
        message: `Ο μέσος όρος σου έφτασε το ${nextAvg}/100 χάρη σε όσα προσφέρεις.`,
        xpEarned: actionXp,
        gameId: 'relationship_accounts',
      });
    } else if (params.fromQuiz) {
      await onTriggerCelebration({
        level: 'small',
        title: 'Ολοκλήρωσες το mini κουίζ!',
        message: 'Κατέγραψες τι έκανες, πόσο παρούσα ήσουν και πώς ένιωσες.',
        xpEarned: actionXp,
        gameId: 'relationship_accounts',
      });
    } else {
      await onAwardXp(actionXp);
      setFeedbackToast(
        `Καταγράφηκε για ${params.person.name} (+${actionXp} XP).`
      );
      setTimeout(() => setFeedbackToast(''), 3500);
    }
  };

  const handleSubmitDirectLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePerson || savingAction) return;

    if (customMode) {
      const noteTrim = customNote.trim();
      if (!noteTrim) return;
      setSavingAction(true);
      try {
        await processActionLog({
          person: activePerson,
          actionId: 'R_CUSTOM',
          actionTitle: 'Άλλη ενέργεια',
          points: 0,
          note: noteTrim.slice(0, 200),
        });
        setCustomNote('');
        setCustomMode(false);
      } finally {
        setSavingAction(false);
      }
      return;
    }

    const action = RELATIONSHIP_ACTIONS.find((a) => a.id === selectedActionId);
    if (!action) return;
    setSavingAction(true);
    try {
      await processActionLog({
        person: activePerson,
        actionId: action.id,
        actionTitle: action.title,
        points: action.points,
        note: actionNote.trim().slice(0, 200),
      });
      setActionNote('');
    } finally {
      setSavingAction(false);
    }
  };

  const handleSubmitMiniQuiz = async () => {
    if (!activePerson || savingAction) return;
    const action = RELATIONSHIP_ACTIONS.find((a) => a.id === quizActionId);
    const presence =
      PRESENCE_QUIZ_OPTIONS.find((p) => p.id === quizPresenceId) ||
      PRESENCE_QUIZ_OPTIONS[0];
    if (!action) return;

    setSavingAction(true);
    try {
      await processActionLog({
        person: activePerson,
        actionId: action.id,
        actionTitle: action.title,
        points: action.points + presence.delta,
        presenceChoice: presence.label,
        feelingChoice: quizFeeling,
        fromQuiz: true,
      });
      setQuizStep(1);
    } finally {
      setSavingAction(false);
    }
  };

  const coveyPrimary = RELATIONSHIP_ACTIONS.filter((a) => a.group === 'covey_primary');
  const otherDeposits = RELATIONSHIP_ACTIONS.filter((a) => a.group === 'deposit');
  const withdrawals = RELATIONSHIP_ACTIONS.filter((a) => a.group === 'withdrawal');

  const selectedActionDef: RelationshipActionDef | undefined =
    RELATIONSHIP_ACTIONS.find((a) => a.id === selectedActionId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <button
            type="button"
            onClick={onExitToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Πίσω στο μενού
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
            Ο λογαριασμός των σχέσεων
          </h1>
          <p className="text-sm font-medium text-bm-secondary mt-1">
            {RELATIONSHIP_CONTRIBUTION_LINE}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddPerson((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs sm:text-sm font-semibold hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          Πρόσθεσε NPC άτομο
        </button>
      </div>

      <BarsReflectionBanner />

      {/* Overall progress bar + 8-week chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6">
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary mb-1">
              Συνολική πρόοδος
            </p>
            <h2 className="text-lg font-bold text-stone-900">
              Μέσος όρος των όσων προσφέρεις
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Κάθε άτομο ξεκινά από το 50 και δεν πέφτει αυτόματα με τον χρόνο. Όλα είναι NPC χαρακτήρες μέσα στο παιχνίδι.
            </p>
          </div>
          <MeterBar
            label="Συνολική πρόοδος"
            value={overallAverage}
            color="#0D9488"
          />
          <div className="flex flex-wrap gap-4 text-xs text-stone-600">
            <span>
              Πρόσωπα: <strong className="font-mono">{people.length}</strong>
            </span>
            <span>
              Καταγραφές:{' '}
              <strong className="font-mono">{gameState.totalActionsLogged}</strong>
            </span>
            <span>
              Καλύτερος μ.ό.:{' '}
              <strong className="font-mono">{gameState.bestOverallScore}/100</strong>
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <EightWeekTrendChart
            snapshots={gameState.weeklySnapshots}
            currentAverage={overallAverage}
            currentWeekKey={currentWeekKey}
          />
        </div>
      </section>

      {/* Add / Import NPC Person panel */}
      {(showAddPerson || people.length === 0) && (
        <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                {people.length === 0
                  ? 'Πρόσθεσε το πρώτο σου NPC πρόσωπο'
                  : 'Νέο NPC πρόσωπο'}
              </h2>
              <p className="text-xs text-stone-500">
                Φανταστικοί χαρακτήρες μέσα στο παιχνίδι. Κανένα αληθινό άτομο δεν ειδοποιείται.
              </p>
            </div>
            {people.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAddPerson(false)}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Κλείσιμο
              </button>
            )}
          </div>

          {importableFriends.length > 0 && (
            <div className="rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-bm-secondary-dark">
                <Users className="w-4 h-4" />
                <span>Φέρε φίλες από τα παιχνίδια «Φίλοι»</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {importableFriends.map((friend) => (
                  <button
                    key={friend.id}
                    type="button"
                    disabled={savingPerson}
                    onClick={() => void handleImportFriend(friend)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-bm-secondary-border text-xs font-semibold text-stone-800 hover:bg-bm-secondary-soft/40 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-bm-secondary" />
                    {friend.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleAddCustomPerson} className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-bm-canvas border border-stone-200 p-4">
              <AvatarCanvas avatar={newAvatar} expression="happy" size={120} />
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {PRESET_PERSON_AVATARS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setNewAvatar(preset)}
                    className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-[11px] font-medium text-stone-700 hover:border-bm-secondary cursor-pointer"
                  >
                    Στυλ {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Όνομα ή ψευδώνυμο (NPC)
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={50}
                    required
                    placeholder="π.χ. Μαμά, Ελένη..."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Ρόλος
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as BarPersonRole)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 bg-white focus:outline-none focus:border-bm-secondary"
                  >
                    {BAR_PERSON_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Simple avatar details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Μαλλιά
                  </label>
                  <select
                    value={newAvatar.hairStyle}
                    onChange={(e) =>
                      setNewAvatar((prev) => ({ ...prev, hairStyle: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    {HAIR_STYLES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Ρούχο
                  </label>
                  <select
                    value={newAvatar.outfit}
                    onChange={(e) =>
                      setNewAvatar((prev) => ({ ...prev, outfit: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    {OUTFITS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Αξεσουάρ
                  </label>
                  <select
                    value={newAvatar.accessory}
                    onChange={(e) =>
                      setNewAvatar((prev) => ({ ...prev, accessory: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    {ACCESSORIES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-stone-500">Δέρμα:</span>
                  {SKIN_TONES.slice(0, 4).map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      aria-label={tone.label}
                      onClick={() =>
                        setNewAvatar((prev) => ({ ...prev, skinTone: tone.id }))
                      }
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        newAvatar.skinTone === tone.id
                          ? 'ring-2 ring-bm-secondary'
                          : 'border-stone-300'
                      }`}
                      style={{ backgroundColor: tone.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-stone-500">Χρώμα μαλλιών:</span>
                  {HAIR_COLORS.slice(0, 4).map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      aria-label={col.label}
                      onClick={() =>
                        setNewAvatar((prev) => ({ ...prev, hairColor: col.id }))
                      }
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        newAvatar.hairColor === col.id
                          ? 'ring-2 ring-bm-secondary'
                          : 'border-stone-300'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-stone-500">Ρούχο:</span>
                  {OUTFIT_COLORS.slice(0, 4).map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      aria-label={col.label}
                      onClick={() =>
                        setNewAvatar((prev) => ({ ...prev, outfitColor: col.id }))
                      }
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        newAvatar.outfitColor === col.id
                          ? 'ring-2 ring-bm-secondary'
                          : 'border-stone-300'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPerson || !newName.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Αποθήκευση NPC (+40 XP την 1η φορά)
              </button>
            </div>
          </form>
        </section>
      )}

      {/* People grid + Active Workspace */}
      {people.length > 0 && activePerson && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* People List (no ranking, calm neutral display) */}
          <aside className="lg:col-span-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-stone-600">
              Τα NPC πρόσωπά σου
            </h2>
            <div className="space-y-3">
              {people.map((person) => {
                const isSelected = person.id === activePerson.id;
                return (
                  <div
                    key={person.id}
                    className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white border-bm-secondary ring-1 ring-bm-secondary/30'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                    onClick={() => setSelectedPersonId(person.id)}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="bg-bm-canvas border border-stone-200 rounded-xl px-1.5 pt-1 shrink-0">
                        <AvatarCanvas avatar={person.avatar} size={56} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="truncate">
                            <span className="font-bold text-stone-900 text-sm">
                              {person.name}
                            </span>
                            <span className="ml-2 text-xs text-stone-500">
                              {person.role}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              void onDeletePerson(person.id);
                            }}
                            aria-label={`Αφαίρεση ${person.name}`}
                            className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <MeterBar
                          label="Η συμβολή σου"
                          value={person.score}
                          color="#0D9488"
                          compact
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Active Person Workspace: Log Action / Mini Quiz / History */}
          <section className="lg:col-span-7 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-bm-secondary">
                  Επιλεγμένο πρόσωπο
                </p>
                <h2 className="text-xl font-bold text-stone-900">
                  {activePerson.name}{' '}
                  <span className="text-sm font-normal text-stone-500">
                    ({activePerson.role})
                  </span>
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5 bg-stone-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActivePanel('log')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activePanel === 'log'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Καταγραφή
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('quiz')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activePanel === 'quiz'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Mini κουίζ
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('history')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activePanel === 'history'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Ιστορικό ({personLogs.length})
                </button>
              </div>
            </div>

            {feedbackToast && (
              <div className="rounded-xl bg-bm-secondary-soft border border-bm-secondary-border px-4 py-2.5 text-xs font-semibold text-bm-secondary-dark flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedbackToast}</span>
              </div>
            )}

            {/* PANEL 1: Direct Action Log */}
            {activePanel === 'log' && (
              <form onSubmit={handleSubmitDirectLog} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-stone-700">
                    Διάλεξε μια πράξη από τη σταθερή λίστα ή γράψε «Άλλη ενέργεια»
                  </p>
                  <button
                    type="button"
                    onClick={() => setCustomMode((prev) => !prev)}
                    className="text-xs font-semibold text-bm-primary hover:underline cursor-pointer"
                  >
                    {customMode ? 'Πίσω στη λίστα' : '+ Άλλη ενέργεια'}
                  </button>
                </div>

                {!customMode ? (
                  <div className="space-y-4">
                    {/* Covey's 6 Main Deposits */}
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-bm-secondary mb-2">
                        Οι 6 βασικές καταθέσεις εμπιστοσύνης
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {coveyPrimary.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => setSelectedActionId(act.id)}
                            className={`text-left rounded-xl border p-2.5 text-xs transition-colors cursor-pointer ${
                              selectedActionId === act.id
                                ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span>{act.title}</span>
                              <span className="font-mono text-bm-secondary shrink-0">
                                +{act.points}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Other Positive Deposits */}
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500 mb-2">
                        Άλλες μικρές & μεγάλες κινήσεις φροντίδας
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {otherDeposits.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => setSelectedActionId(act.id)}
                            className={`text-left rounded-xl border p-2.5 text-xs transition-colors cursor-pointer ${
                              selectedActionId === act.id
                                ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span>{act.title}</span>
                              <span className="font-mono text-bm-secondary shrink-0">
                                +{act.points}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Honest Withdrawals (no shame, neutral amber/stone tone) */}
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500 mb-2">
                        Όταν κάτι κούρασε τη σχέση (χωρίς ενοχές — μόνο παρατήρηση)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {withdrawals.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => setSelectedActionId(act.id)}
                            className={`text-left rounded-xl border p-2.5 text-xs transition-colors cursor-pointer ${
                              selectedActionId === act.id
                                ? 'border-amber-500 bg-amber-50 text-stone-900'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span>{act.title}</span>
                              <span className="font-mono text-amber-700 shrink-0">
                                {act.points}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedActionDef && (
                      <div className="rounded-xl bg-bm-canvas border border-stone-200 px-3.5 py-2.5 text-xs text-stone-700">
                        <strong>Γιατί μετράει:</strong> {selectedActionDef.why}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Προαιρετική ιδιωτική σημείωση (έως 200 χαρακτήρες)
                      </label>
                      <input
                        type="text"
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        maxLength={200}
                        placeholder="Τι έγινε με λίγα λόγια (μένει μόνο δικό σου)..."
                        className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl bg-bm-canvas border border-stone-200 p-4">
                    <p className="text-xs text-stone-600">
                      Γράψε μια δική σου πράξη ή σκέψη. Δεν αλλάζει τον αριθμό της μπάρας (+0) και μένει απολύτως ιδιωτική.
                    </p>
                    <textarea
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      maxLength={200}
                      required
                      rows={3}
                      placeholder="Τι έκανες σήμερα για αυτή τη σχέση;"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingAction || (customMode && !customNote.trim())}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Καταγραφή πράξης (+5 XP)
                </button>
              </form>
            )}

            {/* PANEL 2: Mini Quiz after interaction (3 MC questions) */}
            {activePanel === 'quiz' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span>Mini κουίζ μετά από μια συζήτηση/επαφή</span>
                  <span className="font-mono font-semibold">Ερώτηση {quizStep}/3</span>
                </div>

                {quizStep === 1 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-stone-900">
                      1. Τι έκανες;
                    </h3>
                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                      {RELATIONSHIP_ACTIONS.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setQuizActionId(act.id)}
                          className={`w-full text-left rounded-xl border p-3 text-xs flex items-center justify-between gap-2 cursor-pointer ${
                            quizActionId === act.id
                              ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900 font-semibold'
                              : 'border-stone-200 hover:border-stone-300 text-stone-700'
                          }`}
                        >
                          <span>{act.title}</span>
                          <span className="font-mono shrink-0">
                            {act.points > 0 ? `+${act.points}` : act.points}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuizStep(2)}
                      className="px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
                    >
                      Επόμενη ερώτηση
                    </button>
                  </div>
                )}

                {quizStep === 2 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-stone-900">
                      2. Πόσο ήσουν παρούσα;
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {PRESENCE_QUIZ_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuizPresenceId(opt.id)}
                          className={`rounded-xl border p-3.5 text-sm font-semibold text-center cursor-pointer ${
                            quizPresenceId === opt.id
                              ? 'border-bm-secondary bg-bm-secondary-soft text-bm-secondary-dark'
                              : 'border-stone-200 text-stone-700 hover:border-stone-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setQuizStep(1)}
                        className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
                      >
                        Πίσω
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuizStep(3)}
                        className="px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
                      >
                        Επόμενη ερώτηση
                      </button>
                    </div>
                  </div>
                )}

                {quizStep === 3 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-stone-900">
                      3. Πώς ένιωσες εσύ;
                    </h3>
                    <p className="text-xs text-stone-500">
                      Αποθηκεύεται μόνο για να το θυμάσαι εσύ — δεν αλλάζει τους πόντους.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {FEELING_QUIZ_OPTIONS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setQuizFeeling(f)}
                          className={`rounded-xl border p-3.5 text-sm font-semibold text-center cursor-pointer ${
                            quizFeeling === f
                              ? 'border-bm-primary bg-bm-primary-soft text-stone-900'
                              : 'border-stone-200 text-stone-700 hover:border-stone-300'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setQuizStep(2)}
                        className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
                      >
                        Πίσω
                      </button>
                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={() => void handleSubmitMiniQuiz()}
                        className="px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
                      >
                        Ολοκλήρωση κουίζ (+5 XP)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PANEL 3: Private History */}
            {activePanel === 'history' && (
              <div className="space-y-3">
                {personLogs.length === 0 ? (
                  <p className="text-sm text-stone-500 py-6 text-center">
                    Δεν υπάρχουν ακόμη καταγραφές για {activePerson.name}.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {personLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-stone-200 bg-bm-canvas px-3.5 py-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-stone-900">
                            {log.actionTitle}
                          </span>
                          <span className="font-mono font-semibold text-stone-700 shrink-0">
                            {log.points > 0 ? `+${log.points}` : log.points} ·{' '}
                            {formatShortGreekDate(log.date)}
                          </span>
                        </div>
                        {(log.presenceChoice || log.feelingChoice) && (
                          <p className="text-stone-500">
                            {log.presenceChoice && `Παρουσία: ${log.presenceChoice}`}
                            {log.presenceChoice && log.feelingChoice && ' · '}
                            {log.feelingChoice && `Αίσθηση: ${log.feelingChoice}`}
                          </p>
                        )}
                        {log.note && (
                          <p className="text-stone-700 italic">«{log.note}»</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
