import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Info,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  CelebrationPayload,
  Hours168FixedBlocks,
  Hours168FlexibleBlocks,
  Hours168State,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  DEFAULT_HOURS_168_FIXED,
  DEFAULT_HOURS_168_FLEXIBLE,
} from '../../services/playerData';
import {
  FIXED_BLOCK_DEFS,
  FLEXIBLE_BLOCK_DEFS,
  SCREEN_TIME_NOTE,
  TOTAL_WEEK_HOURS,
  matchesAnyBigRock,
} from './data';

interface Hours168GameProps {
  gameState: Hours168State;
  jarBigRocks: string[]; // Reused privately from Game A if already picked
  onSaveGameState: (patch: Partial<Hours168State>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

export const Hours168Game: React.FC<Hours168GameProps> = ({
  gameState,
  jarBigRocks,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));

  const [fixedHours, setFixedHours] = useState<Hours168FixedBlocks>(
    gameState.fixedHours || DEFAULT_HOURS_168_FIXED
  );
  const [flexibleHours, setFlexibleHours] = useState<Hours168FlexibleBlocks>(
    gameState.flexibleHours || DEFAULT_HOURS_168_FLEXIBLE
  );
  const [moveFrom, setMoveFrom] = useState<string>(gameState.moveFrom || '');
  const [moveTo, setMoveTo] = useState<string>(gameState.moveTo || '');
  const [concreteStep, setConcreteStep] = useState<string>(
    gameState.concreteStep || ''
  );
  const [saving, setSaving] = useState(false);

  const fixedSum = useMemo(
    () =>
      fixedHours.sleep +
      fixedHours.school +
      fixedHours.commute +
      fixedHours.mealsCare +
      fixedHours.activities,
    [fixedHours]
  );

  const flexibleSum = useMemo(
    () =>
      flexibleHours.study +
      flexibleHours.friends +
      flexibleHours.socialMedia +
      flexibleHours.family +
      flexibleHours.hobby +
      flexibleHours.rest,
    [flexibleHours]
  );

  const totalHours = fixedSum + flexibleSum;
  const remainingHours = TOTAL_WEEK_HOURS - totalHours;
  const isOverflow = totalHours > TOTAL_WEEK_HOURS;

  const updateFixed = (key: keyof Hours168FixedBlocks, value: number) => {
    const clamped = Math.max(0, Math.min(168, Math.round(value || 0)));
    setFixedHours((prev) => ({ ...prev, [key]: clamped }));
  };

  const updateFlexible = (key: keyof Hours168FlexibleBlocks, value: number) => {
    const clamped = Math.max(0, Math.min(168, Math.round(value || 0)));
    setFlexibleHours((prev) => ({ ...prev, [key]: clamped }));
  };

  const handleGoToExperiment = async () => {
    if (isOverflow || flexibleSum === 0 || saving) return;
    setSaving(true);
    try {
      const celKey = 'week_fitted';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 2,
        fixedHours,
        flexibleHours,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Έβαλες την εβδομάδα σου στον χάρτη!',
          message:
            'Τώρα βλέπεις καθαρά πόσες από τις 168 ώρες σου είναι δεσμευμένες και πού έχεις ελεύθερο χώρο. Πάμε σε ένα μικρό πείραμα 2 ωρών!',
          xpEarned: XP_CONFIG.GAMES.hours_168.fitWeekXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const eligibleFromBlocks = FLEXIBLE_BLOCK_DEFS.filter(
    (def) => flexibleHours[def.key] >= 2
  );

  const handleSimulateTwoHourMove = async () => {
    if (!moveFrom || !moveTo || moveFrom === moveTo || saving) return;
    const fromKey = moveFrom as keyof Hours168FlexibleBlocks;
    const toKey = moveTo as keyof Hours168FlexibleBlocks;
    if (flexibleHours[fromKey] < 2) return;

    const updatedFlex: Hours168FlexibleBlocks = {
      ...flexibleHours,
      [fromKey]: flexibleHours[fromKey] - 2,
      [toKey]: flexibleHours[toKey] + 2,
    };

    setFlexibleHours(updatedFlex);
    setSaving(true);
    try {
      const celKey = 'two_hour_move';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        fixedHours,
        flexibleHours: updatedFlex,
        moveFrom,
        moveTo,
        experimentSimulated: true,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        const fromLabel =
          FLEXIBLE_BLOCK_DEFS.find((b) => b.key === fromKey)?.label || moveFrom;
        const toLabel =
          FLEXIBLE_BLOCK_DEFS.find((b) => b.key === toKey)?.label || moveTo;

        await onTriggerCelebration({
          level: 'medium',
          title: 'Δοκίμασες τη μετακίνηση 2 ωρών!',
          message: `Μόλις 2 ώρες από «${fromLabel}» προς «${toLabel}» άλλαξαν την εικόνα της μπάρας σου, χωρίς να κόψεις τίποτα απότομα.`,
          xpEarned: XP_CONFIG.GAMES.hours_168.moveExperimentXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteGame = async () => {
    const trimmed = concreteStep.trim().slice(0, 200);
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
        fixedHours,
        flexibleHours,
        moveFrom,
        moveTo,
        experimentSimulated: true,
        concreteStep: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      const fromLabel =
        FLEXIBLE_BLOCK_DEFS.find((b) => b.key === moveFrom)?.label || moveFrom;
      const toLabel =
        FLEXIBLE_BLOCK_DEFS.find((b) => b.key === moveTo)?.label || moveTo;

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες τις «168 ώρες»!',
        message:
          'Ξέρεις πια πόσο χώρο έχει πραγματικά η εβδομάδα σου και ποιο μικρό βήμα θέλεις να δοκιμάσεις. Η κάρτα αποθηκεύτηκε στη Βιβλιοθήκη σου!',
        xpEarned: alreadyEarned
          ? XP_CONFIG.STEP_COMPLETED
          : XP_CONFIG.GAMES.hours_168.milestoneXp,
        saveToLibrary: {
          gameId: 'hours_168',
          title: '168 ώρες',
          subtitle:
            moveFrom && moveTo
              ? `Μετακίνηση 2 ωρών: ${fromLabel} → ${toLabel}`
              : 'Ο εβδομαδιαίος χάρτης των 168 ωρών μου',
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
        fixedHours: { ...DEFAULT_HOURS_168_FIXED },
        flexibleHours: { ...DEFAULT_HOURS_168_FLEXIBLE },
        moveFrom: '',
        moveTo: '',
        experimentSimulated: false,
        concreteStep: '',
      });
      setFixedHours({ ...DEFAULT_HOURS_168_FIXED });
      setFlexibleHours({ ...DEFAULT_HOURS_168_FLEXIBLE });
      setMoveFrom('');
      setMoveTo('');
      setConcreteStep('');
    } finally {
      setSaving(false);
    }
  };

  const segments = [
    ...FIXED_BLOCK_DEFS.map((d) => ({
      key: `fixed_${d.key}`,
      label: d.label,
      hours: fixedHours[d.key],
      color: d.color,
    })),
    ...FLEXIBLE_BLOCK_DEFS.map((d) => ({
      key: `flex_${d.key}`,
      label: d.label,
      hours: flexibleHours[d.key],
      color: d.color,
    })),
  ].filter((s) => s.hours > 0);

  const barScaleDenom = Math.max(TOTAL_WEEK_HOURS, totalHours);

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
            Προτεραιότητες · Παιχνίδι Δ
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
          168 ώρες
        </h1>

        <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-bm-secondary shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
            {SCREEN_TIME_NOTE}
          </p>
        </div>

        {/* Reuse bigRocks from Game A on top marked with ⭐ (skipped cleanly if Game A not done yet) */}
        {jarBigRocks.length > 0 && (
          <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-bm-secondary-dark">
              <Star className="w-4 h-4 fill-bm-secondary text-bm-secondary" />
              <span>Οι 4 μεγάλες πέτρες σου από το «Βάζο» (σημειώνονται με ⭐):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {jarBigRocks.map((rock) => (
                <span
                  key={rock}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white border border-bm-secondary-border text-xs font-semibold text-stone-900"
                >
                  <Star className="w-3 h-3 fill-bm-primary text-bm-primary" />
                  <span>{rock}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Η εβδομάδα σου (168 ώρες)' },
            { num: 2, label: '2. Πείραμα 2 ωρών & Βήμα' },
          ].map((item) => {
            const active = step === item.num || (step === 3 && item.num === 2);
            const canClick =
              item.num === 1 || (!isOverflow && flexibleSum > 0);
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

      {/* LIVE 168-HOUR SEGMENTED COLOR BAR (Visible on all steps!) */}
      <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-stone-900">
              Μπάρα εβδομάδας: {totalHours} / {TOTAL_WEEK_HOURS} ώρες
            </p>
            <p className="text-xs text-stone-600 mt-0.5 tabular-nums">
              {isOverflow
                ? `Υπέρβαση κατά ${totalHours - TOTAL_WEEK_HOURS} ώρες`
                : `Μένουν ${remainingHours} ελεύθερες / αδιάθετες ώρες`}
            </p>
          </div>
          <div className="text-xs font-mono text-stone-600 tabular-nums">
            Σταθερές: {fixedSum}ώ · Ευέλικτες: {flexibleSum}ώ
          </div>
        </div>

        {/* Single 168-hour segmented color bar */}
        <div className="w-full h-7 bg-stone-100 border border-stone-200 rounded-2xl overflow-hidden flex">
          {segments.map((seg) => (
            <div
              key={seg.key}
              title={`${seg.label}: ${seg.hours} ώρες`}
              style={{
                width: `${(seg.hours / barScaleDenom) * 100}%`,
                backgroundColor: seg.color,
              }}
              className="h-full transition-all duration-300 border-r border-white/40 last:border-r-0"
            />
          ))}
        </div>

        {/* Compact color legend */}
        {segments.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-[11px] text-stone-600">
            {segments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-1.5">
                <span
                  style={{ backgroundColor: seg.color }}
                  className="w-2.5 h-2.5 rounded-sm inline-block shrink-0"
                />
                <span>
                  {seg.label}: <strong className="tabular-nums">{seg.hours}ώ</strong>
                </span>
              </span>
            ))}
          </div>
        )}

        {isOverflow && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center gap-2.5 text-amber-900">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p className="text-xs font-semibold">
              Κάτι δεν χωράει, μπορείς να το αλλάξεις. Η εβδομάδα έχει το πολύ 168 ώρες.
            </p>
          </div>
        )}
      </div>

      {/* STEP 1: FIXED + FLEXIBLE HOUR INPUTS */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Fixed blocks */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Σταθερές ώρες (προτεινόμενες)
              </h2>
              <p className="text-xs text-stone-600 mt-0.5">
                Μπορείς να τις προσαρμόσεις στο δικό σου πρόγραμμα (ώρες / εβδομάδα).
              </p>
            </div>

            <div className="space-y-3">
              {FIXED_BLOCK_DEFS.map((def) => {
                const isStar = matchesAnyBigRock(def.rockKeywords, jarBigRocks);
                const val = fixedHours[def.key];
                return (
                  <div
                    key={def.key}
                    className="bg-bm-canvas border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-stone-900 flex items-center gap-1.5">
                        {isStar && (
                          <Star className="w-3.5 h-3.5 fill-bm-primary text-bm-primary shrink-0" />
                        )}
                        <span>{def.label}</span>
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Προεπιλογή: {def.defaultHours}ώ
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateFixed(def.key, val - 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                        aria-label={`Μείωσε ${def.label}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={168}
                        value={val}
                        onChange={(e) =>
                          updateFixed(def.key, Number(e.target.value))
                        }
                        className="w-14 text-center py-1 rounded-lg bg-white border border-stone-200 text-sm font-mono font-bold text-stone-900 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => updateFixed(def.key, val + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                        aria-label={`Αύξησε ${def.label}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Flexible blocks */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Ευέλικτες ώρες (πόσες βάζεις συνήθως;)
              </h2>
              <p className="text-xs text-stone-600 mt-0.5">
                Υπολόγισε περίπου τις ώρες της εβδομάδας (όχι τη μέρα).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FLEXIBLE_BLOCK_DEFS.map((def) => {
                const isStar = matchesAnyBigRock(def.rockKeywords, jarBigRocks);
                const val = flexibleHours[def.key];
                return (
                  <div
                    key={def.key}
                    className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                        <span
                          style={{ backgroundColor: def.color }}
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                        />
                        {isStar && (
                          <Star className="w-3.5 h-3.5 fill-bm-primary text-bm-primary shrink-0" />
                        )}
                        <span>{def.label}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateFlexible(def.key, val - 1)}
                          className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                          aria-label={`Μείωσε ${def.label}`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={168}
                          value={val}
                          onChange={(e) =>
                            updateFlexible(def.key, Number(e.target.value))
                          }
                          className="w-16 text-center py-1.5 rounded-xl bg-white border border-stone-200 text-sm font-mono font-bold text-stone-900 tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => updateFlexible(def.key, val + 1)}
                          className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                          aria-label={`Αύξησε ${def.label}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-xs text-stone-500">ώρες/εβδ.</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-stone-500">
                {flexibleSum === 0
                  ? 'Πρόσθεσε μερικές ευέλικτες ώρες για να προχωρήσεις.'
                  : isOverflow
                  ? 'Μείωσε λίγες ώρες για να χωράνε στις 168.'
                  : 'Όλα χωράνε στις 168 ώρες!'}
              </p>

              <button
                type="button"
                disabled={isOverflow || flexibleSum === 0 || saving}
                onClick={() => void handleGoToExperiment()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Πάμε στο πείραμα 2 ωρών
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 & 3: 2-HOUR MOVE EXPERIMENT + CONCRETE STEP */}
      {step >= 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div>
            <p className="text-xs font-bold text-bm-secondary mb-1">
              Πείραμα εβδομάδας · Χωρίς πίεση
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Διάλεξε ένα ποσό 2 ωρών που θα μετακινήσεις αυτή την εβδομάδα (από πού → προς τα πού).
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Δες πώς αλλάζει η μπάρα σου αν δώσεις 2 ώρες από ένα σημείο σε ένα άλλο.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="hours-move-from"
                className="block text-xs font-bold text-stone-800"
              >
                Από πού (-2 ώρες):
              </label>
              <select
                id="hours-move-from"
                value={moveFrom}
                onChange={(e) => setMoveFrom(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="">Διάλεξε κατηγορία (τουλάχιστον 2ώ)...</option>
                {eligibleFromBlocks.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label} ({flexibleHours[b.key]}ώ)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="hours-move-to"
                className="block text-xs font-bold text-stone-800"
              >
                Προς τα πού (+2 ώρες):
              </label>
              <select
                id="hours-move-to"
                value={moveTo}
                onChange={(e) => setMoveTo(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="">Διάλεξε κατηγορία...</option>
                {FLEXIBLE_BLOCK_DEFS.filter((b) => b.key !== moveFrom).map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label} ({flexibleHours[b.key]}ώ)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!moveFrom || !moveTo || moveFrom === moveTo || saving}
              onClick={() => void handleSimulateTwoHourMove()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-secondary text-white text-xs sm:text-sm font-semibold hover:bg-[#0b7e74] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Εφάρμοσε τη μετακίνηση 2 ωρών στη μπάρα
            </button>
            {gameState.experimentSimulated && (
              <span className="text-xs font-semibold text-bm-secondary-dark">
                Η μπάρα ενημερώθηκε!
              </span>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-stone-100">
            <label
              htmlFor="hours-concrete-step"
              className="block text-sm font-bold text-stone-900"
            >
              Γράψε ένα μικρό, συγκεκριμένο βήμα για αυτή την εβδομάδα (έως 200 χαρακτήρες)
            </label>
            <textarea
              id="hours-concrete-step"
              rows={2}
              maxLength={200}
              value={concreteStep}
              onChange={(e) => setConcreteStep(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Την Τετάρτη και την Παρασκευή απόγευμα θα κλείνω το TikTok 1 ώρα νωρίτερα για προπόνηση/διάβασμα..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {concreteStep.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 1 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στις ώρες
              </button>
              <button
                type="button"
                onClick={() => void handleRestart()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Επαναφορά
              </button>
            </div>

            <button
              type="button"
              disabled={!concreteStep.trim() || saving}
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
