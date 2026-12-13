import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CelebrationPayload, Pareto8020State } from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  PARETO_DISCLAIMER_TEXT,
  PARETO_GOALS,
  PARETO_INFO_TEXT,
} from './data';

interface ParetoGameProps {
  gameState: Pareto8020State;
  onSaveGameState: (patch: Partial<Pareto8020State>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

export const ParetoGame: React.FC<ParetoGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(4, gameState.step || 1));
  const [selectedGoalId, setSelectedGoalId] = useState<string>(
    gameState.selectedGoalId || ''
  );
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>(
    gameState.selectedCardIds || []
  );
  const [weeklyExperiment, setWeeklyExperiment] = useState<string>(
    gameState.weeklyExperiment || ''
  );
  const [saving, setSaving] = useState(false);

  const activeGoal = useMemo(
    () =>
      PARETO_GOALS.find((g) => g.id === (gameState.selectedGoalId || selectedGoalId)) ||
      null,
    [gameState.selectedGoalId, selectedGoalId]
  );

  // Present cards in deterministic mixed order (not pre-sorted by impact!)
  const shuffledCards = useMemo(() => {
    if (!activeGoal) return [];
    const cards = [...activeGoal.cards];
    // Deterministic weave so high and low impact cards are evenly mixed
    return [
      cards[6],
      cards[0],
      cards[8],
      cards[3],
      cards[1],
      cards[9],
      cards[4],
      cards[2],
      cards[7],
      cards[5],
    ].filter(Boolean);
  }, [activeGoal]);

  const sortedByImpact = useMemo(() => {
    if (!activeGoal) return [];
    return [...activeGoal.cards].sort((a, b) => b.impact - a.impact);
  }, [activeGoal]);

  const chosenImpactTotal = useMemo(() => {
    if (!activeGoal) return 0;
    return activeGoal.cards
      .filter((c) => selectedCardIds.includes(c.id))
      .reduce((sum, c) => sum + c.impact, 0);
  }, [activeGoal, selectedCardIds]);

  const handleSelectGoal = async (goalId: string) => {
    if (saving) return;
    setSelectedGoalId(goalId);
    setSelectedCardIds([]);
    setSaving(true);
    try {
      await onSaveGameState({
        step: 2,
        selectedGoalId: goalId,
        selectedCardIds: [],
        revealedImpact: false,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleCardSelection = (cardId: string) => {
    setSelectedCardIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 3) return prev;
      return [...prev, cardId];
    });
  };

  const handleConfirmThreeCards = async () => {
    if (selectedCardIds.length !== 3 || saving) return;
    setSaving(true);
    try {
      const celKey = 'picked_three';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 3,
        selectedCardIds: selectedCardIds.slice(0, 3),
        revealedImpact: false,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Ξεχώρισες τις 3 κινήσεις σου!',
          message:
            'Έκανες τη δική σου εκτίμηση για το τι έχει τη μεγαλύτερη δύναμη. Πάμε να δούμε το παράδειγμα 80/20!',
          xpEarned: XP_CONFIG.GAMES.pareto_80_20.pickThreeXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRevealImpactBars = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const celKey = 'revealed_impact';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        revealedImpact: true,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Ανακάλυψες το 80/20!',
          message:
            'Μικρές ομάδες συνηθειών συχνά κουβαλάνε το μεγαλύτερο κομμάτι της διαφοράς. Σειρά σου να διαλέξεις μία κίνηση για δοκιμή!',
          xpEarned: XP_CONFIG.GAMES.pareto_80_20.revealImpactXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteGame = async () => {
    if (!activeGoal || saving) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const trimmed = weeklyExperiment.trim().slice(0, 200);
      const pickedTitles = activeGoal.cards
        .filter((c) => selectedCardIds.includes(c.id))
        .map((c) => c.label);

      await onSaveGameState({
        step: 4,
        weeklyExperiment: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες τον «Κανόνα 80/20»!',
        message:
          'Δεν χρειάζεται να τα κάνεις όλα τέλεια — αρκεί να προσέχεις τις 2-3 κινήσεις που μετράνε πιο πολύ για σένα.',
        xpEarned: alreadyEarned
          ? XP_CONFIG.STEP_COMPLETED
          : XP_CONFIG.GAMES.pareto_80_20.milestoneXp,
        saveToLibrary: {
          gameId: 'pareto_80_20',
          title: 'Ο κανόνας 80/20',
          subtitle: `Στόχος: ${activeGoal.title}`,
          commitmentText:
            trimmed || `Θα δοκιμάσω αυτή την εβδομάδα: ${pickedTitles[0] || activeGoal.title}`,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRestart = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSaveGameState({
        step: 1,
        selectedGoalId: '',
        selectedCardIds: [],
        revealedImpact: false,
        weeklyExperiment: '',
      });
      setSelectedGoalId('');
      setSelectedCardIds([]);
      setWeeklyExperiment('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onExitToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Πίσω στα παιχνίδια
          </button>
          <span className="text-xs font-medium text-stone-500">
            Προτεραιότητες · Παιχνίδι Γ
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
          Ο κανόνας 80/20
        </h1>

        {/* Info card */}
        <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-bm-secondary shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
            {PARETO_INFO_TEXT}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Στόχος' },
            { num: 2, label: '2. Διάλεξε 3' },
            { num: 3, label: '3. Αποκάλυψη' },
            { num: 4, label: '4. Δοκιμή' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && Boolean(activeGoal)) ||
              (item.num === 3 && selectedCardIds.length === 3) ||
              (item.num === 4 && gameState.revealedImpact);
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

      {/* STEP 1: PICK ONE GOAL */}
      {step === 1 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              Διάλεξε ΕΝΑΝ στόχο για να εξερευνήσεις
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Ποιος από τους παρακάτω σε ενδιαφέρει περισσότερο αυτή την περίοδο;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PARETO_GOALS.map((goal) => (
              <button
                key={goal.id}
                type="button"
                disabled={saving}
                onClick={() => void handleSelectGoal(goal.id)}
                className="text-left p-5 rounded-2xl border-2 border-stone-200 bg-bm-canvas hover:border-bm-primary hover:bg-bm-primary-soft/50 transition-colors cursor-pointer space-y-1.5"
              >
                <p className="text-base font-bold text-stone-900">{goal.title}</p>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {goal.subtitle}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: PICK 3 CARDS */}
      {step === 2 && activeGoal && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-bm-primary mb-1">
                Στόχος: {activeGoal.title}
              </p>
              <h2 className="text-xl font-bold text-stone-900">
                Ποιες 3 κάρτες πιστεύεις ότι μετράνε περισσότερο;
              </h2>
            </div>
            <span className="text-sm font-mono font-bold text-bm-secondary tabular-nums">
              {selectedCardIds.length}/3 επιλεγμένες
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {shuffledCards.map((card) => {
              const selected = selectedCardIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => toggleCardSelection(card.id)}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300 text-stone-800'
                  }`}
                >
                  <span className="text-sm font-semibold">{card.label}</span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-bm-secondary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={selectedCardIds.length !== 3 || saving}
              onClick={() => void handleConfirmThreeCards()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Κλείδωσε τις 3 επιλογές μου
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: ILLUSTRATIVE IMPACT REVEAL */}
      {step === 3 && activeGoal && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          {!gameState.revealedImpact ? (
            <div className="text-center py-6 space-y-4 max-w-lg mx-auto">
              <h2 className="text-xl font-bold text-stone-900">
                Έτοιμη να δεις τις ενδεικτικές μπάρες επίδρασης;
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                Θα δεις ποιες 3 κινήσεις σε αυτό το παράδειγμα συγκεντρώνουν το μεγαλύτερο αποτέλεσμα — χωρίς κριτική για τη δική σου πρόβλεψη.
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleRevealImpactBars()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Αποκάλυψη μπαρών 80/20
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    Ενδεικτική επίδραση των 10 καρτών
                  </h2>
                  <p className="text-xs font-semibold text-amber-800 mt-1">
                    {PARETO_DISCLAIMER_TEXT}
                  </p>
                </div>

                <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl px-4 py-2.5 text-right">
                  <p className="text-[11px] font-semibold text-bm-secondary-dark">
                    Οι 3 επιλογές σου κάλυψαν
                  </p>
                  <p className="text-xl font-mono font-bold text-bm-secondary-dark tabular-nums">
                    {chosenImpactTotal}%
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {sortedByImpact.map((card) => {
                  const isMine = selectedCardIds.includes(card.id);
                  return (
                    <div
                      key={card.id}
                      className={`p-3.5 rounded-2xl border ${
                        isMine
                          ? 'bg-bm-secondary-soft/70 border-bm-secondary'
                          : 'bg-bm-canvas border-stone-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-stone-900">
                            {card.label}
                          </span>
                          {isMine && (
                            <span className="text-[11px] font-bold text-bm-secondary-dark">
                              · Δική σου επιλογή
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono font-bold text-stone-700 tabular-nums">
                          ~{card.impact}%
                        </span>
                      </div>

                      <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden mb-1.5">
                        <div
                          style={{ width: `${Math.min(100, card.impact * 2.8)}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            isMine ? 'bg-bm-secondary' : 'bg-bm-primary/80'
                          }`}
                        />
                      </div>

                      <p className="text-xs text-stone-600">{card.note}</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => void onSaveGameState({ step: 4 })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover cursor-pointer"
                >
                  Πάμε στη δική σου δοκιμή
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 4: WEEKLY EXPERIMENT & CLOSING */}
      {step === 4 && activeGoal && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto space-y-6">
          <div>
            <p className="text-xs font-bold text-bm-secondary mb-1">
              Βήμα 4 από 4 · Ιδιωτική δοκιμή
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Ποια ενέργεια θα δοκιμάσεις αυτή την εβδομάδα;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Διάλεξε μία από τις προτάσεις ή γράψε τη δική σου — μικρή και ρεαλιστική.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {sortedByImpact.slice(0, 4).map((card) => {
              const selected = weeklyExperiment.trim() === card.label;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setWeeklyExperiment(card.label.slice(0, 200))}
                  className={`text-left p-3.5 rounded-2xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <span className="text-sm font-semibold text-stone-900">
                    {card.label}
                  </span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-bm-secondary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="pareto-weekly-note"
              className="block text-xs font-semibold text-stone-700"
            >
              Ή γράψε την ενέργεια με δικά σου λόγια (προαιρετικό, έως 200 χαρακτήρες)
            </label>
            <textarea
              id="pareto-weekly-note"
              rows={2}
              maxLength={200}
              value={weeklyExperiment}
              onChange={(e) => setWeeklyExperiment(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θα αφήνω το κινητό στο σαλόνι για τα πρώτα 25 λεπτά διαβάσματος..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {weeklyExperiment.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => void handleRestart()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Παίξε ξανά από την αρχή
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCompleteGame()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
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
