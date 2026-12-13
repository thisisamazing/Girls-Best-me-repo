import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  SuccessCycleState,
  SuccessCycleStoryEntry,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import { createDefaultSuccessCycleStories } from '../../services/playerData';
import {
  SUCCESS_CYCLE_STORIES,
  StorySegment,
  VERBATIM_CYCLE_TRUTH,
} from './data';

interface SuccessCycleGameProps {
  gameState: SuccessCycleState;
  onSaveGameState: (patch: Partial<SuccessCycleState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

export const SuccessCycleGame: React.FC<SuccessCycleGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const stories: SuccessCycleStoryEntry[] =
    gameState.stories && gameState.stories.length === 3
      ? gameState.stories
      : createDefaultSuccessCycleStories();
  const activeIdx = Math.max(0, Math.min(2, gameState.currentStoryIndex || 0));

  const storyDef = SUCCESS_CYCLE_STORIES[activeIdx];
  const storyProgress = stories[activeIdx];

  const [tapHint, setTapHint] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Local controlled inputs for optional personal cycle (step 2)
  const [ownSituation, setOwnSituation] = useState(gameState.ownSituation || '');
  const [ownBelief, setOwnBelief] = useState(gameState.ownBelief || '');
  const [ownAction, setOwnAction] = useState(gameState.ownAction || '');
  const [ownResult, setOwnResult] = useState(gameState.ownResult || '');

  const completedCount = stories.filter((s) => s.completed).length;
  const allStoriesDone = completedCount === 3;

  const selectedBeliefOption = storyDef.beliefOptions.find(
    (o) => o.id === storyProgress.chosenBeliefId
  );

  const updateStoryAt = async (
    idx: number,
    updater: (prev: SuccessCycleStoryEntry) => SuccessCycleStoryEntry,
    extraPatch?: Partial<SuccessCycleState>
  ) => {
    const nextStories = stories.map((s, i) => (i === idx ? updater(s) : s));
    await onSaveGameState({
      stories: nextStories,
      ...extraPatch,
    });
  };

  const handleTapSegment = async (seg: StorySegment) => {
    if (saving) return;
    if (seg.role === 'belief') {
      if (storyProgress.beliefFound) {
        setTapHint('Έχεις ήδη βρει την Πεποίθηση! Τώρα πάτησε τη φράση της Δράσης.');
        return;
      }
      setTapHint('Μπράβο! Βρήκες την Πεποίθηση — την αρχική σκέψη της ιστορίας.');
      setSaving(true);
      try {
        await updateStoryAt(activeIdx, (prev) => ({
          ...prev,
          beliefFound: true,
        }));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (seg.role === 'action') {
      if (storyProgress.actionFound) {
        setTapHint('Έχεις ήδη βρει τη Δράση!');
        return;
      }
      setTapHint('Τέλεια! Βρήκες τη Δράση — τι έκανε μετά από αυτή τη σκέψη.');
      setSaving(true);
      try {
        await updateStoryAt(activeIdx, (prev) => ({
          ...prev,
          actionFound: true,
        }));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (seg.role === 'result') {
      setTapHint(
        'Αυτό είναι το Αποτέλεσμα στο τέλος. Ψάξε τη σκέψη («…») για την Πεποίθηση και το τι έκανε για τη Δράση.'
      );
      return;
    }

    setTapHint(
      'Αυτό περιγράφει το σκηνικό. Δοκίμασε να πατήσεις τη σκέψη μέσα στα εισαγωγικά ή το τι έκανε μετά.'
    );
  };

  const handleChooseBelief = async (optionId: string) => {
    if (saving || !storyProgress.beliefFound || !storyProgress.actionFound) return;
    setSaving(true);
    try {
      await updateStoryAt(activeIdx, (prev) => ({
        ...prev,
        chosenBeliefId: optionId,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteStory = async () => {
    if (
      saving ||
      !storyProgress.beliefFound ||
      !storyProgress.actionFound ||
      !storyProgress.chosenBeliefId
    ) {
      return;
    }
    setSaving(true);
    try {
      setTapHint('');
      const celKey = `story_${storyDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const nextIdx = activeIdx < 2 ? activeIdx + 1 : activeIdx;

      await updateStoryAt(
        activeIdx,
        (prev) => ({
          ...prev,
          completed: true,
        }),
        {
          currentStoryIndex: nextIdx,
          celebrationsEarned: nextCelebrations,
        }
      );

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          gameId: 'success_cycle',
          title: `Ιστορία ${storyDef.id}/3: ${storyDef.npcName}`,
          message:
            'Είδες πώς μια σκέψη οδηγεί σε δράση και πώς αλλάζει όλη η αλυσίδα όταν αλλάζεις έναν κρίκο.',
          xpEarned: XP_CONFIG.GAMES.success_cycle.storyStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoToStep2 = async () => {
    if (saving || !allStoriesDone) return;
    setSaving(true);
    try {
      const celKey = 'stories_finished';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 2,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'medium',
          gameId: 'success_cycle',
          title: 'Ξεκλείδωσες και τους 3 κύκλους!',
          message:
            'Έμαθες να ξεχωρίζεις Πεποίθηση → Δράση → Αποτέλεσμα και να δοκιμάζεις ρεαλιστικές αλλαγές.',
          xpEarned: XP_CONFIG.GAMES.success_cycle.summaryXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOwnCycle = async () => {
    if (saving) return;
    const s = ownSituation.trim().slice(0, 150);
    const b = ownBelief.trim().slice(0, 150);
    const a = ownAction.trim().slice(0, 150);
    const r = ownResult.trim().slice(0, 150);
    if (!s || !b || !a || !r) return;

    setSaving(true);
    try {
      const celKey = 'own_cycle';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        ownSituation: s,
        ownBelief: b,
        ownAction: a,
        ownResult: r,
        ownCycleSaved: true,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          gameId: 'success_cycle',
          title: 'Αποθήκευσες τον δικό σου κύκλο!',
          message:
            'Έβαλες σε λόγια τι σκέφτηκες και τι έκανες — μόνο για σένα, εντελώς ιδιωτικά.',
          xpEarned: XP_CONFIG.GAMES.success_cycle.personalCycleXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBigMilestone = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 3,
        ownSituation: ownSituation.trim().slice(0, 150),
        ownBelief: ownBelief.trim().slice(0, 150),
        ownAction: ownAction.trim().slice(0, 150),
        ownResult: ownResult.trim().slice(0, 150),
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        gameId: 'success_cycle',
        title: 'Ο κύκλος της επιτυχίας — Ολοκληρώθηκε!',
        message:
          'Ξέρεις πια ότι μπορείς να αλλάξεις έναν κρίκο για να μάθεις κάτι νέο. Η κάρτα σου μπήκε στη Βιβλιοθήκη!',
        xpEarned: alreadyEarned
          ? 10
          : XP_CONFIG.GAMES.success_cycle.milestoneXp,
        saveToLibrary: {
          gameId: 'success_cycle',
          title: 'Ο κύκλος της επιτυχίας',
          subtitle: VERBATIM_CYCLE_TRUTH,
          commitmentText:
            ownBelief.trim() ||
            'Αλλάζω μια πεποίθηση με κάτι ρεαλιστικό για να δω τι νέο μπορώ να δοκιμάσω.',
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetGame = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setTapHint('');
      setOwnSituation('');
      setOwnBelief('');
      setOwnAction('');
      setOwnResult('');
      await onSaveGameState({
        step: 1,
        currentStoryIndex: 0,
        stories: createDefaultSuccessCycleStories(),
        ownSituation: '',
        ownBelief: '',
        ownAction: '',
        ownResult: '',
        ownCycleSaved: false,
      });
    } finally {
      setSaving(false);
    }
  };

  const bothFound = storyProgress.beliefFound && storyProgress.actionFound;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <button
            type="button"
            onClick={onExitToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Πίσω στα παιχνίδια
          </button>
          <span className="text-xs font-medium text-stone-500 tabular-nums">
            {completedCount}/3 ιστορίες
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Ο κύκλος της επιτυχίας
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 3 ιστορίες' },
            { num: 2, label: '2. Ο δικός μου κύκλος' },
            { num: 3, label: '3. Ολοκλήρωση' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allStoriesDone) ||
              (item.num === 3 &&
                (step === 3 || gameState.celebrationsEarned.includes('big_milestone')));
            return (
              <button
                key={item.num}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && void onSaveGameState({ step: item.num })}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-stone-900 text-white border-stone-900'
                    : canClick
                    ? 'bg-bm-canvas text-stone-700 border-stone-200 hover:border-stone-400 cursor-pointer'
                    : 'bg-stone-50 text-stone-400 border-stone-200/70 cursor-not-allowed'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: 3 STORIES */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Story Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {SUCCESS_CYCLE_STORIES.map((st, idx) => {
              const prog = stories[idx];
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setTapHint('');
                    void onSaveGameState({ currentStoryIndex: idx });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-bm-primary text-white border-bm-primary'
                      : prog.completed
                      ? 'bg-bm-secondary-soft text-bm-secondary-dark border-bm-secondary-border'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {prog.completed && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {st.id}. {st.npcName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {/* NPC Story Card */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl px-2.5 pt-1.5 pb-1 shrink-0">
                <AvatarCanvas
                  avatar={storyDef.avatar}
                  expression="neutral"
                  size={104}
                  interactive
                />
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <span className="text-xs font-semibold text-bm-primary">
                    Ιστορία {storyDef.id}/3 · {storyDef.npcName} (NPC)
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5">
                    {storyDef.title}
                  </h2>
                </div>

                <p className="text-xs font-semibold text-bm-secondary">
                  Πάτησε πάνω στις φράσεις του κειμένου για να βρεις την Πεποίθηση (τι σκέφτηκε) και τη Δράση (τι έκανε):
                </p>

                <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 sm:p-5 text-sm sm:text-base leading-loose text-stone-800">
                  {storyDef.segments.map((seg) => {
                    const highlightedBelief =
                      seg.role === 'belief' && storyProgress.beliefFound;
                    const highlightedAction =
                      seg.role === 'action' && storyProgress.actionFound;
                    const highlightedResult =
                      seg.role === 'result' && bothFound;

                    return (
                      <button
                        key={seg.id}
                        type="button"
                        onClick={() => void handleTapSegment(seg)}
                        className={`inline text-left rounded-lg px-1.5 py-0.5 mx-0.5 transition-all cursor-pointer ${
                          highlightedBelief
                            ? 'bg-bm-primary-soft text-stone-900 font-semibold ring-1 ring-bm-primary'
                            : highlightedAction
                            ? 'bg-bm-secondary-soft text-stone-900 font-semibold ring-1 ring-bm-secondary'
                            : highlightedResult
                            ? 'bg-amber-100 text-stone-900 font-medium'
                            : 'hover:bg-stone-200/70'
                        }`}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </div>

                {tapHint && (
                  <p className="text-xs font-medium text-stone-700 bg-stone-100 rounded-xl px-3.5 py-2">
                    {tapHint}
                  </p>
                )}
              </div>
            </div>

            {/* 3 Loop Boxes: Πεποίθηση -> Δράση -> Αποτέλεσμα */}
            <div className="space-y-3 pt-2 border-t border-stone-100">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
                Ο κύκλος της ιστορίας
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                <div
                  className={`rounded-2xl p-4 border-2 transition-all ${
                    storyProgress.beliefFound
                      ? 'bg-bm-primary-soft border-bm-primary/60'
                      : 'bg-stone-50 border-dashed border-stone-300'
                  }`}
                >
                  <p className="text-xs font-bold text-bm-primary mb-1">
                    1. Πεποίθηση
                  </p>
                  <p className="text-sm text-stone-800 leading-relaxed">
                    {storyProgress.beliefFound
                      ? storyDef.beliefSummary
                      : 'Πάτησε στο κείμενο τη σκέψη της...'}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-4 border-2 transition-all ${
                    storyProgress.actionFound
                      ? 'bg-bm-secondary-soft border-bm-secondary/60'
                      : 'bg-stone-50 border-dashed border-stone-300'
                  }`}
                >
                  <p className="text-xs font-bold text-bm-secondary mb-1">
                    2. Δράση
                  </p>
                  <p className="text-sm text-stone-800 leading-relaxed">
                    {storyProgress.actionFound
                      ? storyDef.actionSummary
                      : 'Πάτησε στο κείμενο τι έκανε μετά...'}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-4 border-2 transition-all ${
                    bothFound
                      ? 'bg-amber-50/70 border-amber-300'
                      : 'bg-stone-50 border-dashed border-stone-300'
                  }`}
                >
                  <p className="text-xs font-bold text-amber-800 mb-1">
                    3. Αποτέλεσμα (που γυρίζει πίσω)
                  </p>
                  <p className="text-sm text-stone-800 leading-relaxed">
                    {bothFound
                      ? storyDef.resultSummary
                      : 'Θα φανεί μόλις βρεις τα δύο πρώτα κουτιά'}
                  </p>
                </div>
              </div>

              {bothFound && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                  <RefreshCw className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-stone-800 leading-relaxed">
                    <strong>Πώς κλείνει ο κύκλος:</strong> {storyDef.loopSummary}
                  </p>
                </div>
              )}
            </div>

            {/* CHANGE ONE LINK */}
            {bothFound && (
              <div className="space-y-4 pt-4 border-t border-stone-100">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-stone-900">
                    Άλλαξε έναν κρίκο: Ποια νέα πεποίθηση θα διάλεγες;
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Διάλεξε μία από τις 3 κάρτες για να δεις τι δράση και τι αποτέλεσμα φέρνει.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {storyDef.beliefOptions.map((opt) => {
                    const selected = storyProgress.chosenBeliefId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={saving}
                        onClick={() => void handleChooseBelief(opt.id)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? opt.isHelpful
                              ? 'border-bm-secondary bg-bm-secondary-soft'
                              : 'border-amber-400 bg-amber-50/70'
                            : 'border-stone-200 bg-white hover:border-stone-400'
                        }`}
                      >
                        <p className="text-sm font-medium text-stone-900 leading-relaxed">
                          {opt.text}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {selectedBeliefOption && (
                  <div className="space-y-4">
                    <div
                      className={`rounded-2xl p-5 border space-y-3 ${
                        selectedBeliefOption.isHelpful
                          ? 'bg-bm-secondary-soft border-bm-secondary-border'
                          : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <p className="text-xs font-bold text-stone-700">
                        {selectedBeliefOption.note}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="bg-white/80 border border-stone-200/80 rounded-xl p-3.5">
                          <p className="text-xs font-bold text-bm-secondary mb-1">
                            Νέα δράση
                          </p>
                          <p className="text-stone-800 leading-relaxed">
                            {selectedBeliefOption.newAction}
                          </p>
                        </div>
                        <div className="bg-white/80 border border-stone-200/80 rounded-xl p-3.5">
                          <p className="text-xs font-bold text-bm-primary mb-1">
                            Νέο αποτέλεσμα
                          </p>
                          <p className="text-stone-800 leading-relaxed">
                            {selectedBeliefOption.newResult}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Verbatim core message */}
                    <div className="bg-stone-900 text-white rounded-2xl p-4 text-center">
                      <p className="text-sm font-semibold leading-relaxed">
                        «{VERBATIM_CYCLE_TRUTH}»
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleCompleteStory()}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        {storyProgress.completed
                          ? activeIdx < 2
                            ? 'Επόμενη ιστορία'
                            : 'Αποθήκευση'
                          : activeIdx < 2
                          ? 'Ολοκλήρωση & Επόμενη ιστορία'
                          : 'Ολοκλήρωση 3ης ιστορίας'}
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      {allStoriesDone && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleGoToStep2()}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                        >
                          Συνέχεια στον δικό σου κύκλο
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: OPTIONAL PERSONAL CYCLE + BIG MILESTONE */}
      {step === 2 && (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="bg-stone-900 text-white rounded-3xl p-5 text-center">
            <p className="text-sm sm:text-base font-semibold leading-relaxed">
              «{VERBATIM_CYCLE_TRUTH}»
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
            <div>
              <span className="text-xs font-bold text-bm-secondary">
                Προαιρετικό βήμα · 100% Ιδιωτικό
              </span>
              <h2 className="text-xl font-bold text-stone-900 mt-1">
                Θες να δεις τον δικό σου κύκλο;
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Αν θέλεις, γράψε μια πρόσφατη κατάσταση για σένα. Μένει μόνο στο προφίλ σου και δεν τη βλέπει κανείς άλλος.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="own-situation"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  1. Μια πρόσφατη κατάσταση ({ownSituation.length}/150)
                </label>
                <textarea
                  id="own-situation"
                  rows={2}
                  maxLength={150}
                  value={ownSituation}
                  onChange={(e) => setOwnSituation(e.target.value.slice(0, 150))}
                  placeholder="Π.χ. Δίστασα να δοκιμάσω κάτι καινούριο..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="own-belief"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  2. Η πεποίθηση που σκέφτηκα ({ownBelief.length}/150)
                </label>
                <textarea
                  id="own-belief"
                  rows={2}
                  maxLength={150}
                  value={ownBelief}
                  onChange={(e) => setOwnBelief(e.target.value.slice(0, 150))}
                  placeholder="Π.χ. Σκέφτηκα ότι θα γίνω ρεζίλι..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="own-action"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  3. Η δράση μου ({ownAction.length}/150)
                </label>
                <textarea
                  id="own-action"
                  rows={2}
                  maxLength={150}
                  value={ownAction}
                  onChange={(e) => setOwnAction(e.target.value.slice(0, 150))}
                  placeholder="Π.χ. Έκανα πίσω και δεν γράφτηκα..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="own-result"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  4. Το αποτέλεσμα ({ownResult.length}/150)
                </label>
                <textarea
                  id="own-result"
                  rows={2}
                  maxLength={150}
                  value={ownResult}
                  onChange={(e) => setOwnResult(e.target.value.slice(0, 150))}
                  placeholder="Π.χ. Δεν είδα αν τελικά θα μου άρεσε..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                />
              </div>
            </div>

            {ownSituation.trim() &&
              ownBelief.trim() &&
              ownAction.trim() &&
              ownResult.trim() && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveOwnCycle()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bm-secondary text-white text-xs font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {gameState.ownCycleSaved
                      ? 'Ενημέρωση δικού μου κύκλου'
                      : 'Αποθήκευση δικού μου κύκλου (+10 XP)'}
                  </button>
                </div>
              )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 1 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στις ιστορίες
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleBigMilestone()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Ολοκλήρωση & Μεγάλος Εορτασμός
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: COMPLETED SUMMARY */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto text-center space-y-5">
          <h2 className="text-2xl font-bold text-stone-900">
            Ο κύκλος της επιτυχίας ολοκληρώθηκε!
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            «{VERBATIM_CYCLE_TRUTH}»
          </p>
          {gameState.ownCycleSaved && gameState.ownBelief && (
            <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 text-left text-xs space-y-1">
              <p className="font-bold text-stone-500">Ο δικός σου ιδιωτικός κύκλος</p>
              <p className="text-stone-800">
                <strong>Κατάσταση:</strong> {gameState.ownSituation}
              </p>
              <p className="text-stone-800">
                <strong>Πεποίθηση:</strong> {gameState.ownBelief}
              </p>
              <p className="text-stone-800">
                <strong>Δράση:</strong> {gameState.ownAction}
              </p>
              <p className="text-stone-800">
                <strong>Αποτέλεσμα:</strong> {gameState.ownResult}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onExitToHub}
              className="px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
            >
              Πίσω στα παιχνίδια
            </button>
            <button
              type="button"
              onClick={() => void handleResetGame()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Παίξε ξανά
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
