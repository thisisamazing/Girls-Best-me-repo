import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  GitCompareArrows,
  GripVertical,
  HeartHandshake,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  AvatarConfig,
  CelebrationPayload,
  MyCriteriaState,
  NpcFriend,
  PlayerProfile,
  SituationAnswer,
  SituationFeeling,
  SituationFrequency,
  ValueRating,
} from '../../types';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import {
  ACCESSORIES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_COLORS,
  SHOES,
  SHOE_COLORS,
  SKIN_TONES,
  createRandomNpcAvatar,
  normalizeAvatar,
} from '../../components/avatar/avatarOptions';
import {
  ALL_VALUES,
  FEELING_OPTIONS,
  FREQUENCY_OPTIONS,
  REFLECTION_QUESTIONS,
  SITUATIONS,
} from './data';
import { evaluateFriendValues } from './logic';

interface MyCriteriaGameProps {
  profile: PlayerProfile;
  gameState: MyCriteriaState;
  friends: NpcFriend[];
  onSaveGameState: (patch: Partial<MyCriteriaState>) => Promise<void>;
  onCreateFriend: (
    name: string,
    note: string,
    avatar: AvatarConfig
  ) => Promise<NpcFriend>;
  onUpdateFriendDetails: (
    friendId: string,
    name: string,
    note: string,
    avatar: AvatarConfig
  ) => Promise<void>;
  onSaveFriendRatings: (
    friendId: string,
    ratings: ValueRating[],
    ratedComplete: boolean
  ) => Promise<void>;
  onSaveFriendSituations: (
    friendId: string,
    situations: SituationAnswer[],
    situationsComplete: boolean
  ) => Promise<void>;
  onDeleteFriend: (friendId: string) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const STEP_LABELS = [
  { step: 2, label: 'Οι 5 Αξίες' },
  { step: 3, label: 'Φίλες (NPC)' },
  { step: 4, label: 'Βαθμολογία' },
  { step: 5, label: 'Καταστάσεις' },
  { step: 6, label: 'Αποτελέσματα' },
  { step: 7, label: 'Κλείσιμο' },
];

export const MyCriteriaGame: React.FC<MyCriteriaGameProps> = ({
  profile,
  gameState,
  friends,
  onSaveGameState,
  onCreateFriend,
  onUpdateFriendDetails,
  onSaveFriendRatings,
  onSaveFriendSituations,
  onDeleteFriend,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const currentStep = Math.max(2, Math.min(7, gameState.step || 2));
  const [selectedValues, setSelectedValues] = useState<string[]>(
    gameState.selectedValues || []
  );
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Step 3: NPC Friend Creator/Editor
  const [editingFriendId, setEditingFriendId] = useState<string | null>(null);
  const [friendName, setFriendName] = useState('');
  const [friendNote, setFriendNote] = useState('');
  const [friendAvatar, setFriendAvatar] = useState<AvatarConfig>(() =>
    createRandomNpcAvatar(friends.length + 1)
  );
  const [savingFriend, setSavingFriend] = useState(false);

  // Step 4 & 5 & 6 active NPC friend
  const [activeFriendId, setActiveFriendId] = useState<string>(
    friends[0]?.id || ''
  );

  const activeFriend = useMemo(
    () => friends.find((f) => f.id === activeFriendId) || friends[0] || null,
    [friends, activeFriendId]
  );

  // Step 4 local ratings state synced when active friend changes
  const [draftRatings, setDraftRatings] = useState<Record<string, number | null>>({});
  const [ratingsFriendKey, setRatingsFriendKey] = useState<string>('');

  if (activeFriend && ratingsFriendKey !== activeFriend.id) {
    const initialMap: Record<string, number | null> = {};
    for (const valId of selectedValues) {
      const existing = activeFriend.ratings.find((r) => r.valueId === valId);
      initialMap[valId] = existing ? existing.score : 3;
    }
    setDraftRatings(initialMap);
    setRatingsFriendKey(activeFriend.id);
  }

  // Step 5 local situations state
  const [draftSituations, setDraftSituations] = useState<
    Record<number, { frequency: SituationFrequency | ''; feeling: SituationFeeling | '' }>
  >({});
  const [situationsFriendKey, setSituationsFriendKey] = useState<string>('');

  if (activeFriend && situationsFriendKey !== activeFriend.id) {
    const sitMap: Record<
      number,
      { frequency: SituationFrequency | ''; feeling: SituationFeeling | '' }
    > = {};
    for (const sit of SITUATIONS) {
      const existing = activeFriend.situations.find((s) => s.situationId === sit.id);
      sitMap[sit.id] = {
        frequency: existing?.frequency ?? '',
        feeling: existing?.feeling ?? '',
      };
    }
    setDraftSituations(sitMap);
    setSituationsFriendKey(activeFriend.id);
  }

  // Step 6 reflections
  const [reflections, setReflections] = useState(gameState.reflections);
  const [savingStep, setSavingStep] = useState(false);

  // Step 7 closing commitment
  const [closingText, setClosingText] = useState(
    gameState.closingCommitment || profile.closingCommitment || ''
  );
  const [completedNow, setCompletedNow] = useState(false);

  // --- Step 2 Handlers ---
  const toggleValueSelection = (id: string) => {
    setSelectedValues((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const moveValue = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= selectedValues.length) return;
    const copy = [...selectedValues];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setSelectedValues(copy);
  };

  const handleConfirmValues = async () => {
    if (selectedValues.length !== 5) return;
    setSavingStep(true);
    try {
      const earned = new Set(gameState.celebrationsEarned || []);
      const shouldCelebrate = !earned.has('values_picked');
      if (shouldCelebrate) earned.add('values_picked');

      await onSaveGameState({
        step: 3,
        selectedValues,
        celebrationsEarned: Array.from(earned),
      });

      if (shouldCelebrate) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Μπράβο! Διάλεξες τις 5 αξίες σου',
          message:
            'Τώρα ξέρεις τι έχει μεγαλύτερη σημασία για σένα. Πάμε να γνωρίσουμε τις φίλες-χαρακτήρες σου!',
          xpEarned: 35,
        });
      }
    } finally {
      setSavingStep(false);
    }
  };

  // --- Step 3 Handlers ---
  const handleSaveFriendForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = friendName.trim();
    if (!trimmedName) return;
    setSavingFriend(true);
    try {
      if (editingFriendId) {
        await onUpdateFriendDetails(
          editingFriendId,
          trimmedName,
          friendNote.trim(),
          friendAvatar
        );
        setEditingFriendId(null);
      } else {
        const created = await onCreateFriend(
          trimmedName,
          friendNote.trim(),
          friendAvatar
        );
        setActiveFriendId(created.id);
      }
      setFriendName('');
      setFriendNote('');
      setFriendAvatar(createRandomNpcAvatar(friends.length + 2));
    } finally {
      setSavingFriend(false);
    }
  };

  const startEditFriend = (friend: NpcFriend) => {
    setEditingFriendId(friend.id);
    setFriendName(friend.name);
    setFriendNote(friend.note);
    setFriendAvatar(normalizeAvatar(friend.avatar));
  };

  // --- Step 4 Handlers ---
  const handleSaveRatings = async () => {
    if (!activeFriend) return;
    setSavingStep(true);
    try {
      const ratingsList: ValueRating[] = selectedValues.map((valueId) => ({
        valueId,
        score: draftRatings[valueId] === undefined ? 3 : draftRatings[valueId],
      }));
      await onSaveFriendRatings(activeFriend.id, ratingsList, true);

      const earned = new Set(gameState.celebrationsEarned || []);
      const shouldCelebrate = !earned.has('first_friend_rated');
      if (shouldCelebrate) earned.add('first_friend_rated');

      await onSaveGameState({
        step: 5,
        celebrationsEarned: Array.from(earned),
      });

      if (shouldCelebrate) {
        await onTriggerCelebration({
          level: 'small',
          title: `Αξιολόγησες την πρώτη σου φίλη!`,
          message:
            'Πολύ ωραία παρατήρηση. Τώρα ας δούμε πώς αντιδράς σε 6 καθημερινές καταστάσεις.',
          xpEarned: 35,
        });
      }
    } finally {
      setSavingStep(false);
    }
  };

  // --- Step 5 Handlers ---
  const allSituationsAnswered = SITUATIONS.every((sit) => {
    const ans = draftSituations[sit.id];
    return Boolean(ans?.frequency && ans?.feeling);
  });

  const handleSaveSituations = async () => {
    if (!activeFriend || !allSituationsAnswered) return;
    setSavingStep(true);
    try {
      const answers: SituationAnswer[] = SITUATIONS.map((sit) => ({
        situationId: sit.id,
        frequency: draftSituations[sit.id].frequency as SituationFrequency,
        feeling: draftSituations[sit.id].feeling as SituationFeeling,
      }));
      await onSaveFriendSituations(activeFriend.id, answers, true);

      const earned = new Set(gameState.celebrationsEarned || []);
      const shouldCelebrate = !earned.has('situations_done');
      if (shouldCelebrate) earned.add('situations_done');

      await onSaveGameState({
        step: 6,
        celebrationsEarned: Array.from(earned),
      });

      if (shouldCelebrate) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Ολοκλήρωσες όλες τις καταστάσεις!',
          message:
            'Το avatar σου χορεύει για την προσπάθειά σου! Πάμε να δούμε τι ανακάλυψες για τις αξίες σου.',
          xpEarned: 50,
        });
      }
    } finally {
      setSavingStep(false);
    }
  };

  // --- Step 6 Handlers ---
  const handleSaveReflections = async () => {
    setSavingStep(true);
    try {
      await onSaveGameState({
        step: 7,
        reflections,
      });
    } finally {
      setSavingStep(false);
    }
  };

  // --- Step 7 Handlers ---
  const handleCompleteGame = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = closingText.trim();
    if (!trimmed) return;
    setSavingStep(true);
    try {
      const earned = new Set(gameState.celebrationsEarned || []);
      const firstBigWin = !earned.has('closing_done');
      earned.add('closing_done');

      await onSaveGameState({
        step: 7,
        closingCommitment: trimmed,
        celebrationsEarned: Array.from(earned),
      });

      const xpBonus = firstBigWin ? 80 : 30;
      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες «Τα κριτήριά μου»!',
        message:
          'Κάθε φορά που γνωρίζεις καλύτερα τις αξίες σου, γίνεσαι πιο δυνατή και πιο αληθινή με τον εαυτό σου.',
        xpEarned: xpBonus,
        saveToLibrary: {
          gameId: 'my_criteria',
          title: 'Τα κριτήριά μου — Ορόσημο',
          subtitle: 'Ανακάλυψα τις 5 σημαντικότερες αξίες μου και τι μετράει στις φιλίες μου.',
          commitmentText: trimmed,
        },
      });
      setCompletedNow(true);
    } finally {
      setSavingStep(false);
    }
  };

  const handleRestartGame = async () => {
    setSavingStep(true);
    try {
      await onSaveGameState({ step: 2 });
      setCompletedNow(false);
    } finally {
      setSavingStep(false);
    }
  };

  // Derived results for Step 6
  const matchResults = useMemo(() => {
    if (!activeFriend) return [];
    return evaluateFriendValues(activeFriend, selectedValues);
  }, [activeFriend, selectedValues]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Game Header + Step Progress */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitToHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Παιχνίδια
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
              Τα κριτήριά μου
            </h1>
          </div>
          <span className="text-xs font-medium text-stone-500 tabular-nums">
            Βήμα {currentStep - 1} από 6
          </span>
        </div>

        {/* Clickable Stepper for already-unlocked or simple back navigation */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {STEP_LABELS.map((item) => {
            const isActive = currentStep === item.step;
            const isPast = currentStep > item.step;
            const canJump =
              item.step <= currentStep ||
              (item.step === 3 && selectedValues.length === 5) ||
              (item.step >= 4 && selectedValues.length === 5 && friends.length > 0);
            return (
              <button
                key={item.step}
                type="button"
                disabled={!canJump}
                onClick={() => void onSaveGameState({ step: item.step })}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors truncate ${
                  isActive
                    ? 'bg-bm-primary text-white'
                    : isPast
                    ? 'bg-bm-secondary/10 text-bm-secondary hover:bg-bm-secondary/20 cursor-pointer'
                    : canJump
                    ? 'bg-bm-canvas text-stone-700 hover:bg-stone-200/70 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                {item.step - 1}. {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: PICK 5 VALUES & RANK THEM */}
      {currentStep === 2 && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              <h2 className="text-xl font-bold text-stone-900">
                Διάλεξε ακριβώς 5 αξίες και βάλε τες στη σειρά
              </h2>
              <span
                className={`text-sm font-mono font-semibold tabular-nums ${
                  selectedValues.length === 5 ? 'text-bm-secondary' : 'text-bm-primary'
                }`}
              >
                {selectedValues.length} / 5 επιλεγμένες
              </span>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed">
              Πάτησε πάνω σε 5 κάρτες αξιών που μετρούν περισσότερο για σένα. Έπειτα σύρε τες (ή χρησιμοποίησε τα βελάκια) από την 1η πιο σημαντική μέχρι την 5η.
            </p>
          </div>

          {/* Ranked Top 5 Box */}
          {selectedValues.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-stone-900">
                  Η σειρά προτεραιότητάς σου (1η ως 5η)
                </h3>
                <span className="text-xs text-stone-500">
                  Σύρε ή πάτησε ↑ ↓ για αλλαγή σειράς
                </span>
              </div>

              <div className="space-y-2.5">
                {selectedValues.map((valId, index) => {
                  const val = ALL_VALUES.find((v) => v.id === valId);
                  if (!val) return null;
                  return (
                    <div
                      key={val.id}
                      draggable
                      onDragStart={() => setDraggedIndex(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggedIndex !== null && draggedIndex !== index) {
                          moveValue(draggedIndex, index);
                        }
                        setDraggedIndex(null);
                      }}
                      className="flex items-center justify-between gap-3 bg-bm-canvas border border-stone-200 rounded-xl px-4 py-3 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GripVertical className="w-4 h-4 text-stone-400 shrink-0 hidden sm:block" />
                        <span className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stone-900">{val.name}</p>
                          <p className="text-xs text-stone-600 truncate">{val.definition}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveValue(index, index - 1)}
                          aria-label={`Μετακίνηση ${val.name} πάνω`}
                          className="w-9 h-9 rounded-lg border border-stone-200 bg-white flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={index === selectedValues.length - 1}
                          onClick={() => moveValue(index, index + 1)}
                          aria-label={`Μετακίνηση ${val.name} κάτω`}
                          className="w-9 h-9 rounded-lg border border-stone-200 bg-white flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleValueSelection(val.id)}
                          aria-label={`Αφαίρεση ${val.name}`}
                          className="w-9 h-9 rounded-lg border border-stone-200 bg-white flex items-center justify-center text-stone-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={selectedValues.length !== 5 || savingStep}
                  onClick={() => void handleConfirmValues()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-45 transition-colors cursor-pointer"
                >
                  {savingStep ? 'Αποθήκευση...' : 'Κλείδωσε τις 5 αξίες σου'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Grid of all 20 value cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {ALL_VALUES.map((value) => {
              const rankIdx = selectedValues.indexOf(value.id);
              const isSelected = rankIdx !== -1;
              const disabled = !isSelected && selectedValues.length >= 5;
              return (
                <button
                  key={value.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleValueSelection(value.id)}
                  className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between min-h-[112px] ${
                    isSelected
                      ? 'bg-bm-primary/8 border-bm-primary ring-1 ring-bm-primary'
                      : disabled
                      ? 'bg-stone-100/70 border-stone-200 opacity-55 cursor-not-allowed'
                      : 'bg-white border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-base font-bold text-stone-900">
                      {value.name}
                    </span>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-bm-primary text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {rankIdx + 1}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {value.definition}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3: CREATE NPC FRIENDS */}
      {currentStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Creator Form */}
          <form
            onSubmit={handleSaveFriendForm}
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 space-y-5 shadow-xs"
          >
            <div>
              <h2 className="text-xl font-bold text-stone-900 mb-1">
                {editingFriendId
                  ? 'Επεξεργασία φίλης-χαρακτήρα'
                  : 'Φτιάξε μια φίλη-χαρακτήρα (NPC)'}
              </h2>
              <p className="text-sm text-stone-600">
                Είναι χαρακτήρες μόνο μέσα στο παιχνίδι σου (όχι πραγματικοί χρήστες). Μπορείς να φτιάξεις όσες φίλες θέλεις.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 bg-bm-canvas border border-stone-200/80 rounded-2xl p-4">
              <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl px-2 pt-2 pb-1 shrink-0">
                <AvatarCanvas avatar={friendAvatar} expression="neutral" size={124} interactive />
              </div>
              <div className="flex-1 w-full space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Όνομα χαρακτήρα
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="π.χ. Σοφία ή Φίλη από το σχολείο"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Προαιρετική σημείωση
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={friendNote}
                    onChange={(e) => setFriendNote(e.target.value)}
                    placeholder="π.χ. Κάνουμε μαζί προπόνηση"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
                  />
                </div>
              </div>
            </div>

            {/* Full-Body NPC Avatar Customizer */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Προσαρμογή εμφάνισης χαρακτήρα
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFriendAvatar(
                      createRandomNpcAvatar(Math.floor(Math.random() * 50) + 1)
                    )
                  }
                  className="text-xs font-semibold text-bm-primary hover:underline cursor-pointer"
                >
                  Τυχαίος συνδυασμός
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-stone-500 mb-1.5">Τόνος δέρματος</p>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setFriendAvatar({ ...friendAvatar, skinTone: s.id })}
                        title={s.label}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          friendAvatar.skinTone === s.id
                            ? 'border-stone-900 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: s.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-stone-500 mb-1.5">Χρώμα μαλλιών</p>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFriendAvatar({ ...friendAvatar, hairColor: c.id })}
                        title={c.label}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          friendAvatar.hairColor === c.id
                            ? 'border-stone-900 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Χτένισμα</label>
                  <select
                    value={friendAvatar.hairStyle}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, hairStyle: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {HAIR_STYLES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Ρούχα</label>
                  <select
                    value={friendAvatar.outfit}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, outfit: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {OUTFITS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Χρώμα ρούχων</label>
                  <select
                    value={friendAvatar.outfitColor}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, outfitColor: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {OUTFIT_COLORS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Παπούτσια</label>
                  <select
                    value={friendAvatar.shoes}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, shoes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {SHOES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Χρώμα παπουτσιών</label>
                  <select
                    value={friendAvatar.shoesColor}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, shoesColor: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {SHOE_COLORS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Αξεσουάρ</label>
                  <select
                    value={friendAvatar.accessory}
                    onChange={(e) =>
                      setFriendAvatar({ ...friendAvatar, accessory: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800"
                  >
                    {ACCESSORIES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={savingFriend || !friendName.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {editingFriendId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {savingFriend
                  ? 'Αποθήκευση...'
                  : editingFriendId
                  ? 'Ενημέρωση φίλης'
                  : 'Προσθήκη φίλης'}
              </button>

              {editingFriendId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFriendId(null);
                    setFriendName('');
                    setFriendNote('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm text-stone-600 hover:bg-stone-50 cursor-pointer"
                >
                  Ακύρωση
                </button>
              )}
            </div>
          </form>

          {/* Friends List + Next CTA */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">
                Οι φίλες στο παιχνίδι σου ({friends.length})
              </h3>
              <UserPlus className="w-4 h-4 text-stone-400" />
            </div>

            {friends.length === 0 ? (
              <div className="bg-bm-canvas border border-stone-200 rounded-xl p-5 text-center">
                <p className="text-sm text-stone-600">
                  Πρόσθεσε τουλάχιστον μία φίλη-χαρακτήρα δίπλα για να συνεχίσεις.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 bg-bm-canvas border border-stone-200 rounded-xl p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarCanvas avatar={f.avatar} size={42} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">
                          {f.name}
                        </p>
                        {f.note && (
                          <p className="text-xs text-stone-500 truncate">{f.note}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditFriend(f)}
                        aria-label={`Επεξεργασία ${f.name}`}
                        className="p-2 rounded-lg text-stone-500 hover:bg-white hover:text-stone-900 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteFriend(f.id)}
                        aria-label={`Διαγραφή ${f.name}`}
                        className="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={friends.length === 0}
              onClick={() => {
                if (friends[0]) setActiveFriendId(friends[0].id);
                void onSaveGameState({ step: 4 });
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-45 transition-colors cursor-pointer"
            >
              Συνέχεια στη βαθμολόγηση
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: RATE METHOD A (1-5 SLIDER + ΔΕΝ ΞΕΡΩ) */}
      {currentStep === 4 && activeFriend && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div>
              <h2 className="text-xl font-bold text-stone-900">
                Πόσο ζει αυτές τις αξίες;
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Διάλεξε από το 1 (σχεδόν καθόλου) ως το 5 (πάρα πολύ) ή πάτησε «Δεν ξέρω».
              </p>
            </div>

            {friends.length > 1 && (
              <div className="flex flex-wrap gap-1.5 bg-bm-canvas p-1 rounded-xl border border-stone-200">
                {friends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFriendId(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeFriend.id === f.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 bg-bm-canvas border border-stone-200/80 rounded-xl px-4 py-3">
            <AvatarCanvas avatar={activeFriend.avatar} size={42} />
            <div>
              <p className="text-sm font-bold text-stone-900">{activeFriend.name}</p>
              {activeFriend.note && (
                <p className="text-xs text-stone-500">{activeFriend.note}</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {selectedValues.map((valId, idx) => {
              const val = ALL_VALUES.find((v) => v.id === valId);
              if (!val) return null;
              const currentScore =
                draftRatings[val.id] === undefined ? 3 : draftRatings[val.id];
              const isDontKnow = currentScore === null;

              return (
                <div
                  key={val.id}
                  className="border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-stone-500">
                        Αξία #{idx + 1}
                      </span>
                      <h3 className="text-base font-bold text-stone-900">
                        {val.name} — <span className="font-normal text-stone-600">{val.definition}</span>
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDraftRatings((prev) => ({
                          ...prev,
                          [val.id]: isDontKnow ? 3 : null,
                        }))
                      }
                      className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-auto ${
                        isDontKnow
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      Δεν ξέρω
                    </button>
                  </div>

                  {!isDontKnow && (
                    <div className="pt-1">
                      <div className="flex items-center justify-between text-xs text-stone-600 mb-1.5">
                        <span>Πόσο ζει αυτή την αξία η {activeFriend.name};</span>
                        <span className="font-mono font-bold text-bm-primary tabular-nums">
                          {currentScore} / 5
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={currentScore}
                        onChange={(e) =>
                          setDraftRatings((prev) => ({
                            ...prev,
                            [val.id]: Number(e.target.value),
                          }))
                        }
                        aria-label={`Βαθμολογία για ${val.name}`}
                        className="w-full accent-bm-primary cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-stone-400 tabular-nums mt-1">
                        <span>1 · Σχεδόν καθόλου</span>
                        <span>3 · Μέτρια</span>
                        <span>5 · Πάρα πολύ</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 3 })}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Πίσω στις φίλες
            </button>
            <button
              type="button"
              disabled={savingStep}
              onClick={() => void handleSaveRatings()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              {savingStep ? 'Αποθήκευση...' : 'Αποθήκευση & Συνέχεια στις 6 καταστάσεις'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: 6 SITUATIONS (METHOD B) */}
      {currentStep === 5 && activeFriend && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div>
              <h2 className="text-xl font-bold text-stone-900">
                6 καθημερινές καταστάσεις
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Για κάθε κατάσταση με τη φίλη σου ({activeFriend.name}), σημείωσε πόσο συχνά συμβαίνει και πώς νιώθεις.
              </p>
            </div>

            {friends.length > 1 && (
              <div className="flex flex-wrap gap-1.5 bg-bm-canvas p-1 rounded-xl border border-stone-200">
                {friends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFriendId(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeFriend.id === f.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5">
            {SITUATIONS.map((sit) => {
              const current = draftSituations[sit.id] || {
                frequency: '',
                feeling: '',
              };
              return (
                <div
                  key={sit.id}
                  className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-4"
                >
                  <p className="text-base font-bold text-stone-900">
                    {sit.id}. {sit.text}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-stone-600 mb-2">
                        Πόσο συχνά το κάνει;
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {FREQUENCY_OPTIONS.map((opt) => {
                          const selected = current.frequency === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setDraftSituations((prev) => ({
                                  ...prev,
                                  [sit.id]: { ...current, frequency: opt },
                                }))
                              }
                              className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-stone-900 text-white border-stone-900'
                                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-stone-600 mb-2">
                        Πώς νιώθεις γι’ αυτό;
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {FEELING_OPTIONS.map((opt) => {
                          const selected = current.feeling === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setDraftSituations((prev) => ({
                                  ...prev,
                                  [sit.id]: { ...current, feeling: opt },
                                }))
                              }
                              className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-bm-primary text-white border-bm-primary'
                                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 4 })}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Πίσω στη βαθμολογία
            </button>
            <button
              type="button"
              disabled={!allSituationsAnswered || savingStep}
              onClick={() => void handleSaveSituations()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-45 transition-colors cursor-pointer"
            >
              {savingStep ? 'Αποθήκευση...' : 'Δες τα αποτελέσματα'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 6: RESULTS & REFLECTION QUESTIONS */}
      {currentStep === 6 && activeFriend && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
              <div>
                <h2 className="text-xl font-bold text-stone-900">
                  Τι δείχνουν τα κριτήριά σου για τη {activeFriend.name}
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  Καμία φίλη δεν είναι «καλή» ή «κακή». Εδώ βλέπεις μόνο πού ταιριάζετε και πού διαφέρετε στις 5 αξίες σου.
                </p>
              </div>

              {friends.length > 1 && (
                <div className="flex flex-wrap gap-1.5 bg-bm-canvas p-1 rounded-xl border border-stone-200">
                  {friends.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActiveFriendId(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        activeFriend.id === f.id
                          ? 'bg-white text-stone-900 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {matchResults.map((res, index) => {
                const isMatch = res.verdict === 'Ταιριάζει';
                return (
                  <div
                    key={res.value.id}
                    className="border border-stone-200 rounded-2xl p-4 flex items-center justify-between gap-4 bg-bm-canvas"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-stone-500">
                        #{index + 1} · Βαθμολογία: {res.ratingLabel}
                      </p>
                      <h3 className="text-base font-bold text-stone-900">
                        {res.value.name}
                      </h3>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {res.value.definition}
                      </p>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 ${
                        isMatch
                          ? 'bg-bm-secondary/12 text-bm-secondary'
                          : 'bg-[#4F46E5]/12 text-[#4F46E5]'
                      }`}
                    >
                      {isMatch ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <GitCompareArrows className="w-4 h-4" />
                      )}
                      <span>{res.verdict}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3 Reflection Questions */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-stone-900">
                Σκέψου λίγο για σένα (ιδιωτικές σημειώσεις)
              </h3>
              <p className="text-sm text-stone-600 mt-1">
                Οι απαντήσεις σου μένουν απολύτως ιδιωτικές. Γράψε ό,τι νιώθεις αληθινά.
              </p>
            </div>

            <div className="space-y-4">
              {REFLECTION_QUESTIONS.map((item) => (
                <div key={item.key}>
                  <label className="block text-sm font-semibold text-stone-900 mb-1.5">
                    {item.question}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={reflections[item.key]}
                    onChange={(e) =>
                      setReflections((prev) => ({
                        ...prev,
                        [item.key]: e.target.value,
                      }))
                    }
                    placeholder={item.placeholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-bm-canvas text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 5 })}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Πίσω στις καταστάσεις
              </button>
              <button
                type="button"
                disabled={savingStep}
                onClick={() => void handleSaveReflections()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                {savingStep ? 'Αποθήκευση...' : 'Πάμε στο κλείσιμο'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 7: CLOSING COMMITMENT & BIG CELEBRATION */}
      {currentStep === 7 && (
        <form
          onSubmit={handleCompleteGame}
          className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto space-y-6 shadow-xs"
        >
          <div className="flex items-center gap-3 text-bm-secondary">
            <HeartHandshake className="w-6 h-6 shrink-0" />
            <span className="text-sm font-semibold">Τελικό βήμα αυτογνωσίας</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-stone-900 leading-snug mb-2">
              Ποια αξία σου θες να ζεις περισσότερο για να γίνεις η καλύτερη εκδοχή σου;
            </h2>
            <p className="text-sm text-stone-600">
              Μπορείς να διαλέξεις μία από τις 5 αξίες σου ή να γράψεις με δικά σου λόγια τι θες να κρατήσεις. Αποθηκεύεται ιδιωτικά στο προφίλ και τη Βιβλιοθήκη σου.
            </p>
          </div>

          {/* Quick tap inspiration from her top 5 values */}
          <div className="flex flex-wrap gap-2">
            {selectedValues.map((valId) => {
              const val = ALL_VALUES.find((v) => v.id === valId);
              if (!val) return null;
              return (
                <button
                  key={val.id}
                  type="button"
                  onClick={() =>
                    setClosingText(
                      `Θέλω να ζω περισσότερο την αξία: ${val.name} — ${val.definition}`
                    )
                  }
                  className="px-3.5 py-2 rounded-xl border border-stone-200 bg-bm-canvas text-xs font-semibold text-stone-800 hover:border-bm-primary transition-colors cursor-pointer"
                >
                  {val.name}
                </button>
              );
            })}
          </div>

          <textarea
            rows={4}
            required
            maxLength={500}
            value={closingText}
            onChange={(e) => setClosingText(e.target.value)}
            placeholder="Γράψε εδώ την αξία και ένα μικρό βήμα που θέλεις να κάνεις..."
            className="w-full px-4 py-3 rounded-xl border border-stone-300 bg-bm-canvas text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 6 })}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Πίσω στα αποτελέσματα
            </button>

            <div className="flex flex-wrap gap-3">
              {completedNow && (
                <button
                  type="button"
                  onClick={() => void handleRestartGame()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Παίξε ξανά
                </button>
              )}

              <button
                type="submit"
                disabled={savingStep || !closingText.trim()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {savingStep ? 'Αποθήκευση...' : 'Αποθήκευση & Μεγάλος Εορτασμός!'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
