import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  HeartHandshake,
  MessageCircle,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  BadNewsParentPersonality,
  BadNewsScenarioProgress,
  CelebrationPayload,
  HowToTellBadNewsState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import { createDefaultBadNewsScenarios } from '../../services/playerData';
import {
  BAD_NEWS_SCENARIOS,
  BadNewsReplyOption,
  HARDEST_PART_OPTIONS,
  PERSONALITY_OPTIONS,
  VERBATIM_BAD_NEWS_TRUTH,
  getShuffledBadNewsOptions,
} from './data';

interface HowToTellBadNewsGameProps {
  gameState: HowToTellBadNewsState;
  onSaveGameState: (patch: Partial<HowToTellBadNewsState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onOpenSupport: () => void;
  onExitToHub: () => void;
}

function clampScore(val: number): number {
  return Math.max(0, Math.min(10, Math.round(val)));
}

export const HowToTellBadNewsGame: React.FC<HowToTellBadNewsGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onOpenSupport,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const scenarios: BadNewsScenarioProgress[] =
    gameState.scenarios && gameState.scenarios.length === 3
      ? gameState.scenarios
      : createDefaultBadNewsScenarios();

  const activeIndex = Math.max(0, Math.min(2, gameState.activeScenarioIndex || 0));
  const scenarioDef = BAD_NEWS_SCENARIOS[activeIndex];
  const scenarioProgress = scenarios[activeIndex];

  const personality: BadNewsParentPersonality | '' = gameState.parentPersonality || '';
  const personalityDef =
    PERSONALITY_OPTIONS.find((p) => p.id === personality) || PERSONALITY_OPTIONS[0];

  const [lastReaction, setLastReaction] = useState<string>('');
  const [delayedNote, setDelayedNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [closingNote, setClosingNote] = useState(gameState.closingNote || '');

  const completedCount = scenarios.filter((s) => s.completed).length;
  const allScenariosCompleted = completedCount === 3;

  const isReflectionPhase = scenarioProgress.currentRound >= 3;
  const currentRoundDef = !isReflectionPhase
    ? scenarioDef.rounds[scenarioProgress.currentRound]
    : null;

  const shuffledOptions = currentRoundDef
    ? getShuffledBadNewsOptions(
        scenarioDef.id,
        scenarioProgress.currentRound,
        currentRoundDef.options
      )
    : [];

  const updateScenarioAt = async (
    idx: number,
    updater: (prev: BadNewsScenarioProgress) => BadNewsScenarioProgress,
    extraPatch?: Partial<HowToTellBadNewsState>
  ) => {
    const nextScenarios = scenarios.map((s, i) => (i === idx ? updater(s) : s));
    await onSaveGameState({
      scenarios: nextScenarios,
      ...extraPatch,
    });
  };

  const handleSelectPersonality = async (chosen: BadNewsParentPersonality) => {
    if (saving) return;
    setSaving(true);
    try {
      setLastReaction('');
      setDelayedNote('');
      await onSaveGameState({ parentPersonality: chosen });
    } finally {
      setSaving(false);
    }
  };

  const handleRandomPersonality = () => {
    const ids: BadNewsParentPersonality[] = ['calm', 'strict', 'anxious'];
    const randomPick = ids[Math.floor(Math.random() * ids.length)];
    void handleSelectPersonality(randomPick);
  };

  const handleSelectReply = async (option: BadNewsReplyOption) => {
    if (saving || isReflectionPhase || !personality) return;
    setSaving(true);
    try {
      // Apply any delayed "-1 later" penalty from earlier hide_lie answers
      const priorDebt = scenarioProgress.delayedFeelingDebt || 0;
      const settledPriorPenalty = priorDebt > 0 ? -1 : 0;
      const remainingPriorDebt = Math.max(0, priorDebt - 1);

      const nextRound = Math.min(3, scenarioProgress.currentRound + 1);
      const nextTrust = clampScore(scenarioProgress.trustScore + option.trustDelta);

      let nextFeeling = clampScore(
        scenarioProgress.feelingScore +
          settledPriorPenalty +
          option.feelingImmediateDelta
      );
      let nextDebt = remainingPriorDebt + option.delayedFeelingPenalty;

      // When finishing the 3rd round (moving to reflection), any remaining delayed debt catches up
      let endDebtSettled = 0;
      if (nextRound >= 3 && nextDebt > 0) {
        endDebtSettled = nextDebt;
        nextFeeling = clampScore(nextFeeling - nextDebt);
        nextDebt = 0;
      }

      const nextReplies = [...scenarioProgress.selectedReplies, option.type].slice(
        0,
        3
      );

      setLastReaction(option.reactions[personality]);
      if (option.type === 'hide_lie') {
        setDelayedNote(
          'Σημείωση: Το να κρύψεις την αλήθεια φέρνει μια μικρή ανακούφιση εκείνη τη στιγμή (+1), αλλά αργότερα το βάρος του μυστικού ρίχνει τη διάθεση (-1).'
        );
      } else if (settledPriorPenalty < 0 || endDebtSettled > 0) {
        setDelayedNote(
          'Το βάρος της προηγούμενης απόκρυψης φάνηκε λίγο αργότερα στη μπάρα «Πώς νιώθω» (-1).'
        );
      } else {
        setDelayedNote('');
      }

      await updateScenarioAt(activeIndex, (prev) => ({
        ...prev,
        trustScore: nextTrust,
        feelingScore: nextFeeling,
        delayedFeelingDebt: nextDebt,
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
      setDelayedNote('');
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
          trustScore: 5,
          feelingScore: 5,
          delayedFeelingDebt: 0,
          selectedReplies: [],
          retriedCount: prev.retriedCount + 1,
        }),
        { celebrationsEarned: nextCelebrations }
      );

      await onTriggerCelebration({
        level: 'small',
        gameId: 'how_to_tell_bad_news',
        title: 'Η δοκιμή από την αρχή είναι δύναμη!',
        message:
          'Μπορείς να ξαναδοκιμάσεις τη συζήτηση όσες φορές θέλεις μέχρι να βρεις τα λόγια που εκφράζουν εσένα.',
        xpEarned: alreadyEarnedRetry
          ? 0
          : XP_CONFIG.GAMES.how_to_tell_bad_news.retryStepXp,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleHardestPartSelect = (choice: string) => {
    void updateScenarioAt(activeIndex, (prev) => ({
      ...prev,
      hardestPartChoice: choice.slice(0, 60),
    }));
  };

  const handleReflectionChange = (value: string) => {
    const trimmed = value.slice(0, 250);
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
      setDelayedNote('');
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
          gameId: 'how_to_tell_bad_news',
          title: `Σενάριο ${scenarioDef.id}/3 ολοκληρώθηκε!`,
          message:
            'Εξασκήθηκες στο πώς να μιλάς καθαρά ακόμα κι όταν τα νέα είναι δύσκολα.',
          xpEarned: XP_CONFIG.GAMES.how_to_tell_bad_news.scenarioStepXp,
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
          gameId: 'how_to_tell_bad_news',
          title: 'Ολοκλήρωσες και τις 3 δύσκολες συζητήσεις!',
          message:
            'Είδες στην πράξη πώς η ειλικρίνεια μαζί με ένα σχέδιο βοηθούν να ακουστείς, ακόμα κι όταν οι αντιδράσεις διαφέρουν.',
          xpEarned: XP_CONFIG.GAMES.how_to_tell_bad_news.summaryXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishClosing = async () => {
    const trimmed = closingNote.trim().slice(0, 200);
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
        closingNote: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        gameId: 'how_to_tell_bad_news',
        title: 'Πώς να πω τα άσχημα νέα — Ολοκληρώθηκε!',
        message:
          'Κράτησες τη φράση που σε βοηθά να μιλάς με ειλικρίνεια και θάρρος. Η κάρτα σου μπήκε στη Βιβλιοθήκη!',
        xpEarned: alreadyEarned
          ? 10
          : XP_CONFIG.GAMES.how_to_tell_bad_news.milestoneXp,
        saveToLibrary: {
          gameId: 'how_to_tell_bad_news',
          title: 'Πώς να πω τα άσχημα νέα',
          subtitle: VERBATIM_BAD_NEWS_TRUTH,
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
      setDelayedNote('');
      setClosingNote('');
      await onSaveGameState({
        step: 1,
        parentPersonality: '',
        activeScenarioIndex: 0,
        scenarios: createDefaultBadNewsScenarios(),
        closingNote: '',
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

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-2">
          Πώς να πω τα άσχημα νέα
        </h1>
        <p className="text-xs text-stone-600 mb-4">
          Εξασκείσαι στην ειλικρινή επικοινωνία με έναν φανταστικό γονιό (NPC) — όχι για να «πάρεις αυτό που θες», αλλά για να ακουστείς με σεβασμό.
        </p>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 3 συζητήσεις' },
            { num: 2, label: '2. Σύνοψη' },
            { num: 3, label: '3. Τι κρατάω' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allScenariosCompleted) ||
              (item.num === 3 &&
                (step === 3 || gameState.celebrationsEarned.includes('summary_done')));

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
          {/* Personality Selector (Choose or Change NPC Parent Personality) */}
          {!personality ? (
            <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
              <div>
                <h2 className="text-xl font-bold text-stone-900 mb-1">
                  Διάλεξε τον χαρακτήρα του NPC γονιού
                </h2>
                <p className="text-sm text-stone-600">
                  Οι πραγματικοί άνθρωποι αντιδρούν διαφορετικά. Διάλεξε με ποιον τύπο θες να δοκιμάσεις πρώτα — μπορείς να τον αλλάξεις και αργότερα.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PERSONALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSelectPersonality(opt.id)}
                    className="text-left p-5 rounded-2xl border-2 border-stone-200 bg-bm-canvas hover:border-bm-primary hover:bg-bm-primary-soft/50 transition-all cursor-pointer space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-white rounded-xl p-1 border border-stone-200 shrink-0">
                        <AvatarCanvas
                          avatar={opt.avatar}
                          expression="neutral"
                          size={56}
                          interactive={false}
                        />
                      </div>
                      <div>
                        <p className="text-base font-bold text-stone-900">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {opt.npcName}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {opt.description}
                    </p>
                  </button>
                ))}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRandomPersonality}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                  Τυχαία επιλογή
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Personality bar + Scenario selector pills */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {BAD_NEWS_SCENARIOS.map((sc, idx) => {
                    const prog = scenarios[idx];
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setLastReaction('');
                          setDelayedNote('');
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
                        <span>Σενάριο {sc.id}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-stone-600">
                    Στυλ NPC: <strong>{personalityDef.label}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => void onSaveGameState({ parentPersonality: '' })}
                    className="text-xs font-semibold text-bm-secondary hover:underline cursor-pointer"
                  >
                    Αλλαγή
                  </button>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
                {/* Top Intro & Two Private Bars */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                    <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl px-2.5 pt-1.5 pb-1 shrink-0">
                      <AvatarCanvas
                        avatar={personalityDef.avatar}
                        expression="neutral"
                        size={106}
                        interactive
                      />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-bm-primary">
                        Σενάριο {scenarioDef.id}/3 · {personalityDef.npcName} · {personalityDef.label}
                      </span>
                      <h2 className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5 mb-1.5">
                        {scenarioDef.title}
                      </h2>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {scenarioDef.context}
                      </p>
                    </div>
                  </div>

                  {/* Two Private Bars */}
                  <div className="lg:col-span-5 bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-3.5">
                    <p className="text-[11px] font-semibold text-stone-500">
                      Οι ιδιωτικές σου μπάρες σε αυτό το σενάριο
                    </p>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-stone-800 mb-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-bm-secondary" />
                          Εμπιστοσύνη
                        </span>
                        <span className="font-mono tabular-nums">
                          {scenarioProgress.trustScore}/10
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-secondary transition-all duration-300"
                          style={{ width: `${scenarioProgress.trustScore * 10}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-stone-800 mb-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Heart className="w-3.5 h-3.5 text-bm-primary" />
                          Πώς νιώθω
                        </span>
                        <span className="font-mono tabular-nums">
                          {scenarioProgress.feelingScore}/10
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-primary transition-all duration-300"
                          style={{ width: `${scenarioProgress.feelingScore * 10}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Latest NPC Reaction */}
                {lastReaction && (
                  <div className="bg-[#EFF6FF]/70 border border-blue-200/80 rounded-2xl p-4 space-y-2">
                    <div className="flex items-start gap-3">
                      <MessageCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-blue-900 mb-0.5">
                          Αντίδραση ({personalityDef.label} γονιός)
                        </p>
                        <p className="text-sm text-stone-800 leading-relaxed">
                          {lastReaction}
                        </p>
                      </div>
                    </div>
                    {delayedNote && (
                      <p className="text-xs text-stone-600 pl-7">{delayedNote}</p>
                    )}
                  </div>
                )}

                {/* DIALOGUE ROUNDS (0..2) */}
                {!isReflectionPhase && currentRoundDef && (
                  <div className="space-y-4 pt-2 border-t border-stone-100">
                    <span className="text-xs font-bold text-stone-500 tabular-nums">
                      Γύρος {scenarioProgress.currentRound + 1} από 3
                    </span>

                    <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-stone-500 mb-1">
                        {personalityDef.npcName} λέει:
                      </p>
                      <p className="text-base sm:text-lg font-medium text-stone-900 leading-relaxed">
                        {currentRoundDef.prompts[personality]}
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
                              {option.text}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* END OF SCENARIO REFLECTION + VERBATIM CONTROL MESSAGE + UNLIMITED RETRY */}
                {isReflectionPhase && (
                  <div className="space-y-5 pt-3 border-t border-stone-100">
                    <div className="bg-stone-900 text-white rounded-2xl p-4 sm:p-5 text-center space-y-1">
                      <p className="text-[11px] uppercase tracking-wide text-stone-300 font-semibold">
                        Κύκλος ελέγχου
                      </p>
                      <p className="text-sm sm:text-base font-semibold leading-relaxed">
                        «{VERBATIM_BAD_NEWS_TRUTH}»
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 bg-bm-canvas border border-stone-200 rounded-2xl p-4">
                      <p className="text-xs sm:text-sm text-stone-700">
                        Θέλεις να δοκιμάσεις τη συζήτηση ξανά με άλλες φράσεις ή με άλλον χαρακτήρα γονιού;
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleRetryScenario()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-800 hover:border-bm-primary cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Δοκίμασε ξανά
                      </button>
                    </div>

                    <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-3">
                      <p className="text-sm font-bold text-stone-900">
                        Τι ένιωσες να είναι πιο δύσκολο;
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {HARDEST_PART_OPTIONS.map((opt) => {
                          const selected =
                            scenarioProgress.hardestPartChoice === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleHardestPartSelect(opt)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-bm-secondary text-white border-bm-secondary'
                                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      <textarea
                        rows={2}
                        maxLength={250}
                        value={scenarioProgress.reflectionNote}
                        onChange={(e) => handleReflectionChange(e.target.value)}
                        placeholder="Προαιρετική ιδιωτική σημείωση — μόνο για σένα..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                      />
                      <p className="text-[11px] text-stone-500 text-right tabular-nums">
                        {scenarioProgress.reflectionNote.length}/250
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
            </>
          )}
        </div>
      )}

      {/* STEP 2: SUMMARY */}
      {step === 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-xl font-bold text-stone-900 mb-1">
              Τι παρατήρησες στις 3 συζητήσεις
            </h2>
            <p className="text-sm text-stone-600">
              «{VERBATIM_BAD_NEWS_TRUTH}»
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BAD_NEWS_SCENARIOS.map((sc, idx) => {
              const prog = scenarios[idx];
              return (
                <div
                  key={sc.id}
                  className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <p className="text-sm font-bold text-stone-900">{sc.title}</p>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between font-semibold text-stone-700">
                        <span>Εμπιστοσύνη</span>
                        <span className="tabular-nums">{prog.trustScore}/10</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-secondary"
                          style={{ width: `${prog.trustScore * 10}%` }}
                        />
                      </div>

                      <div className="flex justify-between font-semibold text-stone-700 pt-1">
                        <span>Πώς νιώθω</span>
                        <span className="tabular-nums">{prog.feelingScore}/10</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-bm-primary"
                          style={{ width: `${prog.feelingScore * 10}%` }}
                        />
                      </div>
                    </div>

                    {prog.hardestPartChoice && (
                      <p className="text-xs text-stone-700 bg-white border border-stone-200 rounded-xl p-2.5">
                        <strong>Πιο δύσκολο:</strong> {prog.hardestPartChoice}
                      </p>
                    )}
                    {prog.reflectionNote && (
                      <p className="text-xs text-stone-600 italic bg-white border border-stone-200 rounded-xl p-2.5">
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
                    Δοκίμασε ξανά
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

      {/* STEP 3: CLOSING + SUPPORT BUTTON */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Ποιον τρόπο ή φράση θέλεις να κρατήσεις όταν έρθει η ώρα να πεις κάτι δύσκολο;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Διάλεξε μία ιδέα ή γράψε τη δική σου — μένει εντελώς ιδιωτική.
            </p>
          </div>

          <div className="space-y-3">
            {BAD_NEWS_SCENARIOS.map((sc) => {
              const selected = closingNote.trim() === sc.samplePlanPhrase;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setClosingNote(sc.samplePlanPhrase)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-stone-500 mb-1">
                    {sc.title}
                  </p>
                  <p className="text-sm font-medium text-stone-900 leading-relaxed">
                    «{sc.samplePlanPhrase}»
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="bad-news-closing-note"
              className="block text-xs font-semibold text-stone-700"
            >
              Ή γράψε τη δική σου φράση (έως 200 χαρακτήρες)
            </label>
            <textarea
              id="bad-news-closing-note"
              rows={2}
              maxLength={200}
              value={closingNote}
              onChange={(e) => setClosingNote(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θέλω να σου πω την αλήθεια ήρεμα και να σου δείξω τι σκέφτομαι να κάνω..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {closingNote.length}/200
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
              disabled={!closingNote.trim() || saving}
              onClick={() => void handleFinishClosing()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Αποθήκευση & Μεγάλος Εορτασμός
            </button>
          </div>
        </div>
      )}

      {/* Permanent Support Card Trigger at the end of Game D */}
      <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-600">
          Αν νιώθεις ότι κάτι σε βαραίνει και θέλεις στήριξη από κάποιον ενήλικα:
        </p>
        <button
          type="button"
          onClick={onOpenSupport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-800 hover:border-bm-secondary hover:text-bm-secondary-dark transition-colors cursor-pointer"
        >
          <HeartHandshake className="w-4 h-4 text-bm-secondary" />
          Θέλω να μιλήσω με κάποιον
        </button>
      </div>
    </div>
  );
};
