import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  MessageCircle,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  SayNoKeepFriendshipState,
  SayNoScenarioProgress,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import { createDefaultSayNoScenarios } from '../../services/playerData';
import {
  SAY_NO_SCENARIOS,
  SayNoReplyOption,
  getShuffledRoundOptions,
} from './data';

interface SayNoGameProps {
  gameState: SayNoKeepFriendshipState;
  onSaveGameState: (patch: Partial<SayNoKeepFriendshipState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const SCENARIO_REFLECTION_PROMPTS = [
  'Τι παρατήρησες σε αυτή τη συζήτηση;',
  'Ποια απάντηση ένιωσες ότι σου ταιριάζει περισσότερο;',
  'Ποια φράση σού φάνηκε πιο δύσκολη να την πεις;',
];

function clampScore(val: number): number {
  return Math.max(0, Math.min(10, Math.round(val)));
}

export const SayNoGame: React.FC<SayNoGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const scenarios: SayNoScenarioProgress[] =
    gameState.scenarios && gameState.scenarios.length === 3
      ? gameState.scenarios
      : createDefaultSayNoScenarios();

  const activeIndex = Math.max(0, Math.min(2, gameState.activeScenarioIndex || 0));
  const scenarioDef = SAY_NO_SCENARIOS[activeIndex];
  const scenarioProgress = scenarios[activeIndex];

  const [lastReaction, setLastReaction] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [closingPhrase, setClosingPhrase] = useState(gameState.closingPhrase || '');

  const completedCount = scenarios.filter((s) => s.completed).length;
  const allScenariosCompleted = completedCount === 3;

  const isReflectionPhase = scenarioProgress.currentRound >= 3;
  const currentRoundDef = !isReflectionPhase
    ? scenarioDef.rounds[scenarioProgress.currentRound]
    : null;

  const shuffledOptions = currentRoundDef
    ? getShuffledRoundOptions(
        scenarioDef.id,
        scenarioProgress.currentRound,
        currentRoundDef.options
      )
    : [];

  const isLowBar =
    scenarioProgress.friendshipScore <= 4 || scenarioProgress.selfValueScore <= 4;

  const updateScenarioAt = async (
    idx: number,
    updater: (prev: SayNoScenarioProgress) => SayNoScenarioProgress,
    extraPatch?: Partial<SayNoKeepFriendshipState>
  ) => {
    const nextScenarios = scenarios.map((s, i) => (i === idx ? updater(s) : s));
    await onSaveGameState({
      scenarios: nextScenarios,
      ...extraPatch,
    });
  };

  const handleSelectReply = async (option: SayNoReplyOption) => {
    if (saving || isReflectionPhase) return;
    setSaving(true);
    try {
      const nextFriendship = clampScore(
        scenarioProgress.friendshipScore + option.friendshipDelta
      );
      const nextSelfValue = clampScore(
        scenarioProgress.selfValueScore + option.selfValueDelta
      );
      const nextRound = Math.min(3, scenarioProgress.currentRound + 1);
      const nextReplies = [...scenarioProgress.selectedReplies, option.type].slice(0, 3);

      setLastReaction(option.npcReaction);

      await updateScenarioAt(activeIndex, (prev) => ({
        ...prev,
        friendshipScore: nextFriendship,
        selfValueScore: nextSelfValue,
        currentRound: nextRound,
        selectedReplies: nextReplies,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleRetryScenario = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setLastReaction('');
      const retryKey = `retry_${scenarioDef.id}`;
      const alreadyEarnedRetry = gameState.celebrationsEarned.includes(retryKey);
      const nextCelebrations = alreadyEarnedRetry
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, retryKey];

      await updateScenarioAt(
        activeIndex,
        (prev) => ({
          ...prev,
          currentRound: 0,
          friendshipScore: 5,
          selfValueScore: 5,
          selectedReplies: [],
          retriedCount: prev.retriedCount + 1,
        }),
        { celebrationsEarned: nextCelebrations }
      );

      // Process and trying again earn a small celebration!
      await onTriggerCelebration({
        level: 'small',
        title: 'Ωραία προσπάθεια να δοκιμάσεις ξανά!',
        message:
          'Το να ψάχνεις άλλη φράση που να ταιριάζει σε σένα και στη φιλία σου είναι δύναμη.',
        xpEarned: alreadyEarnedRetry ? 0 : XP_CONFIG.GAMES.say_no_keep_friendship.retryStepXp,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReflectionChange = (value: string) => {
    const trimmed = value.slice(0, 300);
    void updateScenarioAt(activeIndex, (prev) => ({
      ...prev,
      reflectionNote: trimmed,
    }));
  };

  const handleFinishScenario = async () => {
    if (saving || !isReflectionPhase) return;
    setSaving(true);
    try {
      setLastReaction('');
      const celKey = `scenario_${scenarioDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const nextIndex = activeIndex < 2 ? activeIndex + 1 : activeIndex;

      await updateScenarioAt(
        activeIndex,
        (prev) => ({
          ...prev,
          completed: true,
        }),
        {
          activeScenarioIndex: nextIndex,
          celebrationsEarned: nextCelebrations,
        }
      );

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: `Σενάριο ${scenarioDef.id}/3 ολοκληρώθηκε!`,
          message: `Είδες πώς διαφορετικές φράσεις επηρεάζουν τη φιλία με την ${scenarioDef.npcName} και όσα μετρούν για σένα.`,
          xpEarned: XP_CONFIG.GAMES.say_no_keep_friendship.scenarioStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoToSummary = async () => {
    if (saving || !allScenariosCompleted) return;
    setSaving(true);
    try {
      const celKey = 'summary_done';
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
          title: 'Ολοκλήρωσες και τα 3 σενάρια!',
          message:
            'Ανακάλυψες πώς μπορείς να λες «όχι» με ηρεμία και σεβασμό, κρατώντας και τη φιλία και τα όριά σου.',
          xpEarned: XP_CONFIG.GAMES.say_no_keep_friendship.summaryXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishClosing = async () => {
    const trimmed = closingPhrase.trim().slice(0, 200);
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 3,
        closingPhrase: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        title: 'Πες όχι, κράτα τη φιλία — Ολοκληρώθηκε!',
        message:
          'Κράτησες τη δική σου φράση δύναμης για τις αληθινές συζητήσεις. Η κάρτα σου μπήκε στη Βιβλιοθήκη!',
        xpEarned: alreadyEarned
          ? 10
          : XP_CONFIG.GAMES.say_no_keep_friendship.milestoneXp,
        saveToLibrary: {
          gameId: 'say_no_keep_friendship',
          title: 'Πες όχι, κράτα τη φιλία',
          subtitle: 'Έμαθα να βάζω καθαρά όρια κρατώντας ζεστές τις φιλίες μου',
          commitmentText: trimmed,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRestartAll = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setLastReaction('');
      setClosingPhrase('');
      await onSaveGameState({
        step: 1,
        activeScenarioIndex: 0,
        scenarios: createDefaultSayNoScenarios(),
        closingPhrase: '',
      });
    } finally {
      setSaving(false);
    }
  };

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
            {completedCount}/3 σενάρια
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Πες όχι, κράτα τη φιλία
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 3 συζητήσεις' },
            { num: 2, label: '2. Σύνοψη' },
            { num: 3, label: '3. Η φράση μου' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allScenariosCompleted) ||
              (item.num === 3 && (step === 3 || gameState.celebrationsEarned.includes('summary_done')));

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

      {/* STEP 1: SCENARIOS */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Scenario selector pills */}
          <div className="flex flex-wrap gap-2">
            {SAY_NO_SCENARIOS.map((sc, idx) => {
              const prog = scenarios[idx];
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setLastReaction('');
                    void onSaveGameState({ activeScenarioIndex: idx });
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
                    {sc.id}. {sc.npcName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {/* Top Scenario Intro & Two Private Bars */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl px-2.5 pt-1.5 pb-1 shrink-0">
                  <AvatarCanvas
                    avatar={scenarioDef.avatar}
                    expression="neutral"
                    size={110}
                    interactive
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-bm-primary">
                    Σενάριο {scenarioDef.id}/3 · {scenarioDef.npcName} (NPC)
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5 mb-1.5">
                    {scenarioDef.title}
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {scenarioDef.context}
                  </p>
                </div>
              </div>

              {/* Private 2 Bars */}
              <div className="lg:col-span-5 bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-3.5">
                <p className="text-[11px] font-semibold text-stone-500">
                  Οι ιδιωτικές σου μπάρες σε αυτό το σενάριο
                </p>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-800 mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-bm-primary" />
                      Φιλία
                    </span>
                    <span className="font-mono tabular-nums">
                      {scenarioProgress.friendshipScore}/10
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-bm-primary transition-all duration-300"
                      style={{ width: `${scenarioProgress.friendshipScore * 10}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-800 mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-bm-secondary" />
                      Αυτό που μετράει για μένα
                    </span>
                    <span className="font-mono tabular-nums">
                      {scenarioProgress.selfValueScore}/10
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-bm-secondary transition-all duration-300"
                      style={{ width: `${scenarioProgress.selfValueScore * 10}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Latest NPC Reaction Banner */}
            {lastReaction && (
              <div className="bg-[#EFF6FF]/70 border border-blue-200/80 rounded-2xl p-4 flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-blue-900 mb-0.5">
                    Αντίδραση της {scenarioDef.npcName}
                  </p>
                  <p className="text-sm text-stone-800 leading-relaxed">
                    «{lastReaction}»
                  </p>
                </div>
              </div>
            )}

            {/* ACTIVE DIALOGUE ROUND (Rounds 0..2) */}
            {!isReflectionPhase && currentRoundDef && (
              <div className="space-y-4 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-500 tabular-nums">
                    Γύρος {scenarioProgress.currentRound + 1} από 3
                  </span>
                </div>

                <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5">
                  <p className="text-xs font-semibold text-stone-500 mb-1">
                    Η {scenarioDef.npcName} λέει:
                  </p>
                  <p className="text-base sm:text-lg font-medium text-stone-900 leading-relaxed">
                    «{currentRoundDef.npcPrompt}»
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-stone-600">
                    Τι απαντάς;
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {shuffledOptions.map((option, idx) => (
                      <button
                        key={`${scenarioDef.id}-${scenarioProgress.currentRound}-${idx}`}
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSelectReply(option)}
                        className="text-left p-4 rounded-2xl border border-stone-200 bg-white hover:border-bm-primary hover:bg-bm-primary-soft/40 transition-all cursor-pointer"
                      >
                        <p className="text-sm font-medium text-stone-900 leading-relaxed">
                          «{option.text}»
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* END OF SCENARIO REFLECTION + GENTLE RETRY */}
            {isReflectionPhase && (
              <div className="space-y-5 pt-3 border-t border-stone-100">
                {isLowBar && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-stone-900 mb-1">
                        Θες να το δοκιμάσεις με άλλη φράση;
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        Κάποια από τις δύο μπάρες έπεσε χαμηλά. Δεν πειράζει καθόλου — μπορείς να ξαναπαίξεις τη συζήτηση και να δεις τι αλλάζει!
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleRetryScenario()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Δοκίμασε ξανά
                    </button>
                  </div>
                )}

                {!isLowBar && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4">
                    <p className="text-sm font-medium text-stone-800">
                      Κράτησες καλή ισορροπία ανάμεσα στη φιλία και σε όσα μετρούν για σένα!
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleRetryScenario()}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Δοκίμασε άλλες φράσεις
                    </button>
                  </div>
                )}

                <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-3">
                  <p className="text-xs font-bold text-stone-700">
                    Σκέψεις για το σενάριο
                  </p>
                  <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-5">
                    {SCENARIO_REFLECTION_PROMPTS.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={scenarioProgress.reflectionNote}
                    onChange={(e) => handleReflectionChange(e.target.value)}
                    placeholder="Προαιρετική ιδιωτική σημείωση — μόνο για σένα..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                  />
                  <p className="text-[11px] text-stone-500 text-right tabular-nums">
                    {scenarioProgress.reflectionNote.length}/300
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleFinishScenario()}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {scenarioProgress.completed
                      ? activeIndex < 2
                        ? 'Συνέχεια στο επόμενο σενάριο'
                        : 'Αποθήκευση σημείωσης'
                      : activeIndex < 2
                      ? 'Ολοκλήρωση & Επόμενο σενάριο'
                      : 'Ολοκλήρωση 3ου σεναρίου'}
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {allScenariosCompleted && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleGoToSummary()}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                    >
                      Δες τη σύνοψη των 3 σεναρίων
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: SUMMARY OF ALL 3 SCENARIOS */}
      {step === 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-xl font-bold text-stone-900 mb-1">
              Τι ανακάλυψες στις 3 συζητήσεις
            </h2>
            <p className="text-sm text-stone-600">
              Είδες πώς κάθε τρόπος απάντησης κρατά ή πιέζει τη φιλία και τα όριά σου.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAY_NO_SCENARIOS.map((sc, idx) => {
              const prog = scenarios[idx];
              return (
                <div
                  key={sc.id}
                  className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="bg-[#EFF6FF] rounded-xl p-1 shrink-0">
                        <AvatarCanvas
                          avatar={sc.avatar}
                          expression="neutral"
                          size={56}
                          interactive={false}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-stone-900">{sc.npcName}</p>
                        <p className="text-xs text-stone-600">{sc.title}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between font-semibold text-stone-700">
                        <span>Φιλία</span>
                        <span className="tabular-nums">{prog.friendshipScore}/10</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-primary"
                          style={{ width: `${prog.friendshipScore * 10}%` }}
                        />
                      </div>
                      <div className="flex justify-between font-semibold text-stone-700 pt-1">
                        <span>Αυτό που μετράει για μένα</span>
                        <span className="tabular-nums">{prog.selfValueScore}/10</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-secondary"
                          style={{ width: `${prog.selfValueScore * 10}%` }}
                        />
                      </div>
                    </div>

                    {prog.reflectionNote && (
                      <p className="text-xs text-stone-600 italic bg-white border border-stone-200 rounded-xl p-3">
                        «{prog.reflectionNote}»
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void onSaveGameState({ step: 1, activeScenarioIndex: idx })
                    }
                    className="text-xs font-semibold text-bm-primary hover:underline text-left cursor-pointer"
                  >
                    Ξαναδές ή δοκίμασε ξανά
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 1 })}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Πίσω στα σενάρια
            </button>
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 3 })}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
            >
              Πάμε στο κλείσιμο
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: CLOSING */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Ποια φράση θες να κρατήσεις για τις αληθινές συζητήσεις σου;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Διάλεξε μια ιδέα που σου ταιριάζει ή γράψε τη δική σου — μένει μόνο στο δικό σου προφίλ.
            </p>
          </div>

          <div className="space-y-3">
            {SAY_NO_SCENARIOS.map((sc) => {
              const selected = closingPhrase.trim() === sc.keepPhraseSuggestion;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setClosingPhrase(sc.keepPhraseSuggestion)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-stone-500 mb-1">
                    Ιδέα από το σενάριο: {sc.title}
                  </p>
                  <p className="text-sm font-medium text-stone-900 leading-relaxed">
                    «{sc.keepPhraseSuggestion}»
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="say-no-closing-phrase"
              className="block text-xs font-semibold text-stone-700"
            >
              Ή γράψε τη δική σου φράση (έως 200 χαρακτήρες)
            </label>
            <textarea
              id="say-no-closing-phrase"
              rows={2}
              maxLength={200}
              value={closingPhrase}
              onChange={(e) => setClosingPhrase(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θέλω πολύ να βρεθούμε, αλλά σήμερα δεν μπορώ. Τι λες για αύριο;"
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {closingPhrase.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 2 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στη σύνοψη
              </button>
              <button
                type="button"
                onClick={() => void handleRestartAll()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Παίξε ξανά
              </button>
            </div>

            <button
              type="button"
              disabled={!closingPhrase.trim() || saving}
              onClick={() => void handleFinishClosing()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Αποθήκευση & Μεγάλος Εορτασμός
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
