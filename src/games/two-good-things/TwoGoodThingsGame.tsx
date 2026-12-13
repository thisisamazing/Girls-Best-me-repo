import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  TwoGoodDilemmaEntry,
  TwoGoodThingsState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { ALL_VALUES } from '../my-criteria/data';
import { createDefaultTwoGoodDilemmas } from '../../services/playerData';
import { FALLBACK_8_VALUE_IDS, TWO_GOOD_DILEMMAS } from './data';

interface TwoGoodThingsGameProps {
  gameState: TwoGoodThingsState;
  game1SelectedValues: string[]; // From Game 1 ("Τα κριτήριά μου") if 5 are chosen
  onSaveGameState: (patch: Partial<TwoGoodThingsState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

export const TwoGoodThingsGame: React.FC<TwoGoodThingsGameProps> = ({
  gameState,
  game1SelectedValues,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const dilemmas: TwoGoodDilemmaEntry[] =
    gameState.dilemmas && gameState.dilemmas.length === 6
      ? gameState.dilemmas
      : createDefaultTwoGoodDilemmas();

  const currentIndex = Math.max(0, Math.min(5, gameState.currentDilemmaIndex || 0));
  const currentDef = TWO_GOOD_DILEMMAS[currentIndex];
  const currentEntry = dilemmas[currentIndex];

  const [closingCommitment, setClosingCommitment] = useState<string>(
    gameState.closingCommitment || ''
  );
  const [saving, setSaving] = useState(false);

  // Shuffle options once per session cleanly using a seeded permutation so the "balanced" option
  // isn't in a predictable position across dilemmas.
  const orderedOptionsByDilemma = useMemo(() => {
    const map = new Map<number, typeof TWO_GOOD_DILEMMAS[0]['options']>();
    for (const d of TWO_GOOD_DILEMMAS) {
      const opts = [...d.options];
      // Rotate/mix deterministically per dilemma ID + Fisher-Yates once on mount
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      map.set(d.id, opts);
    }
    return map;
  }, []);

  // Use Game 1's 5 values if available; otherwise fallback to 8 values from ALL_VALUES
  const availableValues = useMemo(() => {
    const usingGame1 = game1SelectedValues.length === 5;
    const ids = usingGame1 ? game1SelectedValues : FALLBACK_8_VALUE_IDS;
    return {
      fromGame1: usingGame1,
      items: ids
        .map((id) => ALL_VALUES.find((v) => v.id === id))
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    };
  }, [game1SelectedValues]);

  const completedCount = dilemmas.filter((d) => d.completed).length;
  const allCompleted = completedCount === 6;

  const chosenOption = currentDef.options.find(
    (o) => o.id === currentEntry.chosenOptionId
  );

  const updateDilemmaEntry = async (
    index: number,
    updater: (entry: TwoGoodDilemmaEntry) => TwoGoodDilemmaEntry,
    extraPatch?: Partial<TwoGoodThingsState>
  ) => {
    const nextDilemmas = dilemmas.map((entry, idx) =>
      idx === index ? updater(entry) : entry
    );
    await onSaveGameState({
      dilemmas: nextDilemmas,
      ...extraPatch,
    });
  };

  const handleSelectOption = async (optionId: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await updateDilemmaEntry(currentIndex, (entry) => ({
        ...entry,
        chosenOptionId: optionId,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleSelectValue = async (valueId: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await updateDilemmaEntry(currentIndex, (entry) => ({
        ...entry,
        servedValueId: valueId,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleNoteChange = (val: string) => {
    const trimmed = val.slice(0, 200);
    void updateDilemmaEntry(currentIndex, (entry) => ({
      ...entry,
      note: trimmed,
    }));
  };

  const handleCompleteDilemma = async () => {
    if (!currentEntry.chosenOptionId || !currentEntry.servedValueId || saving) {
      return;
    }
    setSaving(true);
    try {
      const celKey = `dilemma_${currentDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const nextIndex = currentIndex < 5 ? currentIndex + 1 : currentIndex;

      await updateDilemmaEntry(
        currentIndex,
        (entry) => ({ ...entry, completed: true }),
        {
          currentDilemmaIndex: nextIndex,
          celebrationsEarned: nextCelebrations,
        }
      );

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: `Δίλημμα ${currentDef.id}/6 ολοκληρώθηκε!`,
          message:
            'Κάθε δίλημμα ανάμεσα σε δύο καλά πράγματα δεν έχει «σωστό» και «λάθος» — έχει επίγνωση του τι επιλέγεις κάθε φορά.',
          xpEarned: XP_CONFIG.GAMES.two_good_things.dilemmaStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoToSummary = async () => {
    if (!allCompleted || saving) return;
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
          title: 'Πέρασε και τα 6 διλήμματα!',
          message:
            'Είδες στην πράξη τι κερδίζεις και τι χάνεις σε κάθε επιλογή. Πάμε να δούμε ποιες αξίες σου ξεχώρισαν!',
          xpEarned: XP_CONFIG.GAMES.two_good_things.allDilemmasXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishClosing = async () => {
    const trimmed = closingCommitment.trim().slice(0, 200);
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
        closingCommitment: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες το «Δύο καλά πράγματα, μία ώρα»!',
        message:
          'Όταν συγκρούονται δύο καλά πράγματα, η δική σου πυξίδα αξιών σε βοηθά να διαλέγεις ήρεμα. Η κάρτα αποθηκεύτηκε στη Βιβλιοθήκη σου!',
        xpEarned: alreadyEarned
          ? XP_CONFIG.STEP_COMPLETED
          : XP_CONFIG.GAMES.two_good_things.milestoneXp,
        saveToLibrary: {
          gameId: 'two_good_things',
          title: 'Δύο καλά πράγματα, μία ώρα',
          subtitle: 'Έξι διλήμματα ανάμεσα στον χρόνο, τις φιλίες και τις αξίες μου',
          commitmentText: trimmed,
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
        currentDilemmaIndex: 0,
        dilemmas: createDefaultTwoGoodDilemmas(),
        closingCommitment: '',
      });
      setClosingCommitment('');
    } finally {
      setSaving(false);
    }
  };

  // Value frequency counts for Summary
  const valueSummaryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of dilemmas) {
      if (d.servedValueId) {
        counts.set(d.servedValueId, (counts.get(d.servedValueId) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({
        id,
        name: ALL_VALUES.find((v) => v.id === id)?.name || id,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [dilemmas]);

  const currentOptions =
    orderedOptionsByDilemma.get(currentDef.id) || currentDef.options;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <button
            type="button"
            onClick={onExitToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Πίσω στα παιχνίδια
          </button>

          <span className="text-xs font-medium text-stone-500 tabular-nums">
            Προτεραιότητες · Παιχνίδι Ε · {completedCount}/6 διλήμματα
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Δύο καλά πράγματα, μία ώρα
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Τα 6 διλήμματα' },
            { num: 2, label: '2. Σύνοψη' },
            { num: 3, label: '3. Κλείσιμο' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allCompleted) ||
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

      {/* STEP 1: 6 DILEMMAS */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {TWO_GOOD_DILEMMAS.map((def, idx) => {
              const entry = dilemmas[idx];
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() =>
                    void onSaveGameState({ currentDilemmaIndex: idx })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-bm-primary text-white border-bm-primary'
                      : entry.completed
                      ? 'bg-bm-secondary-soft text-bm-secondary-dark border-bm-secondary-border'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {entry.completed && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {def.id}. {def.titleTag}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <span className="inline-block text-xs font-bold text-bm-primary mb-1">
                Δίλημμα {currentDef.id} από 6 · {currentDef.titleTag}
              </span>
              <p className="text-base sm:text-lg font-semibold text-stone-900 leading-relaxed">
                {currentDef.situation}
              </p>
            </div>

            {/* Mixed options (no scores) */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-stone-600">
                Τι θα διάλεγες σε αυτή τη στιγμή;
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentOptions.map((opt) => {
                  const selected = currentEntry.chosenOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void handleSelectOption(opt.id)}
                      className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        selected
                          ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                          : 'border-stone-200 bg-bm-canvas hover:border-stone-300 text-stone-800'
                      }`}
                    >
                      <span className="text-sm font-medium leading-relaxed">
                        {opt.label}
                      </span>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-bm-secondary shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Trade-off Reveal + Value Tagging */}
            {chosenOption && (
              <div className="space-y-5 pt-4 border-t border-stone-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4 space-y-1">
                    <p className="text-xs font-bold text-bm-secondary-dark">
                      Τι κερδίζεις
                    </p>
                    <p className="text-sm text-stone-800 leading-relaxed">
                      {chosenOption.gain}
                    </p>
                  </div>
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-1">
                    <p className="text-xs font-bold text-amber-900">
                      Τι χάνεις / Τι κοστίζει
                    </p>
                    <p className="text-sm text-stone-800 leading-relaxed">
                      {chosenOption.cost}
                    </p>
                  </div>
                </div>

                {/* Which value from Game 1 (or fallback 8) does it serve? */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-stone-800">
                    Ποια αξία σου εξυπηρετεί περισσότερο αυτή η επιλογή;
                    <span className="font-normal text-stone-500 ml-1.5">
                      {availableValues.fromGame1
                        ? '(οι 5 αξίες σου από το «Τα κριτήριά μου»)'
                        : '(διάλεξε 1 αξία)'}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableValues.items.map((val) => {
                      const selected = currentEntry.servedValueId === val.id;
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => void handleSelectValue(val.id)}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            selected
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-bm-canvas text-stone-700 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          {val.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional private note */}
                <div className="space-y-1.5">
                  <label
                    htmlFor={`dilemma-note-${currentDef.id}`}
                    className="block text-xs font-semibold text-stone-600"
                  >
                    Προαιρετική ιδιωτική σημείωση (έως 200 χαρακτήρες)
                  </label>
                  <input
                    id={`dilemma-note-${currentDef.id}`}
                    type="text"
                    maxLength={200}
                    value={currentEntry.note}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    placeholder="Μια σύντομη σκέψη μόνο για εσένα..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!currentEntry.servedValueId || saving}
                    onClick={() => void handleCompleteDilemma()}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {currentEntry.completed
                      ? currentIndex < 5
                        ? 'Συνέχεια στο επόμενο δίλημμα'
                        : 'Αποθήκευση σημείωσης'
                      : currentIndex < 5
                      ? 'Ολοκλήρωση & Επόμενο δίλημμα'
                      : 'Ολοκλήρωση 6ου διλήμματος'}
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {allCompleted && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleGoToSummary()}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                    >
                      Δες τη σύνοψη των 6 διλημμάτων
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: SUMMARY */}
      {step === 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-xl font-bold text-stone-900 mb-1">
              Οι επιλογές σου στα 6 διλήμματα
            </h2>
            <p className="text-sm text-stone-600">
              Δες ποιες αξίες σου εμφανίστηκαν πιο συχνά όταν χρειάστηκε να διαλέξεις ανάμεσα σε δύο καλά πράγματα.
            </p>
          </div>

          {valueSummaryCounts.length > 0 && (
            <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4 flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-bm-secondary-dark">
                Αξίες που φώτισαν τις επιλογές σου:
              </span>
              {valueSummaryCounts.map((v) => (
                <span
                  key={v.id}
                  className="px-3 py-1 rounded-xl bg-white border border-bm-secondary-border text-xs font-semibold text-stone-900 tabular-nums"
                >
                  {v.name} ({v.count}x)
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TWO_GOOD_DILEMMAS.map((def, idx) => {
              const entry = dilemmas[idx];
              const opt = def.options.find((o) => o.id === entry.chosenOptionId);
              const valName =
                ALL_VALUES.find((v) => v.id === entry.servedValueId)?.name || '';
              return (
                <div
                  key={def.id}
                  className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-bm-primary">
                      {def.id}. {def.titleTag}
                    </span>
                    {valName && (
                      <span className="font-semibold text-bm-secondary-dark">
                        {valName}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-stone-900">
                    {opt?.label || '—'}
                  </p>
                  {entry.note && (
                    <p className="text-xs text-stone-600 italic">
                      «{entry.note}»
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 1 })}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Πίσω στα διλήμματα
            </button>

            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 3 })}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover cursor-pointer"
            >
              Πάμε στο κλείσιμο
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: CLOSING */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border text-bm-secondary flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                Όταν δύο καλά πράγματα ζητάνε την ίδια ώρα, τι σε βοηθάει να αποφασίζεις;
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Γράψε μια μικρή φράση-πυξίδα για σένα (έως 200 χαρακτήρες).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <textarea
              rows={3}
              maxLength={200}
              value={closingCommitment}
              onChange={(e) => setClosingCommitment(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θυμάμαι τις αξίες μου και δοκιμάζω να εξηγώ ανοιχτά πότε μπορώ, χωρίς ενοχές..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {closingCommitment.length}/200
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
                onClick={() => void handleRestart()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Παίξε ξανά
              </button>
            </div>

            <button
              type="button"
              disabled={!closingCommitment.trim() || saving}
              onClick={() => void handleFinishClosing()}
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
