import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  BarLogEntry,
  CelebrationPayload,
  EnergyActivityDef,
  EnergyBarDimension,
  EnergyBarsState,
  EnergyDayState,
  EnergyDeltas,
  SleepCheckInOption,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  ENERGY_ACTIVITIES,
  ENERGY_DIMENSION_LABELS,
  ENERGY_ESTIMATES_DISCLAIMER,
  SLEEP_OPTIONS,
  formatShortGreekDate,
  getLast7DateKeys,
  getTodayDateKey,
} from './data';
import { BarsReflectionBanner, MeterBar } from './components/BarCharts';

interface EnergyBarsViewProps {
  gameState: EnergyBarsState;
  energyDays: EnergyDayState[];
  logs: BarLogEntry[];
  onSaveEnergyDay: (dateId: string, patch: Partial<EnergyDayState>) => Promise<void>;
  onCreateLog: (data: {
    kind: 'relationship' | 'energy';
    date?: string;
    actionId: string;
    actionTitle: string;
    energyDeltas?: EnergyDeltas;
  }) => Promise<BarLogEntry>;
  onSaveGameState: (patch: Partial<EnergyBarsState>) => Promise<void>;
  onAwardXp: (delta: number) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const DIMENSIONS: EnergyBarDimension[] = ['body', 'mind', 'emotion', 'meaning'];

function formatDeltaBadge(label: string, val: number): string | null {
  if (val === 0) return null;
  return `${label} ${val > 0 ? `+${val}` : val}`;
}

export const EnergyBarsView: React.FC<EnergyBarsViewProps> = ({
  gameState,
  energyDays,
  logs,
  onSaveEnergyDay,
  onCreateLog,
  onSaveGameState,
  onAwardXp,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const todayKey = getTodayDateKey();
  const [tab, setTab] = useState<'today' | 'week'>('today');
  const [saving, setSaving] = useState(false);
  const [showSleepInList, setShowSleepInList] = useState(false);
  const [selectedFocus, setSelectedFocus] = useState<EnergyBarDimension | ''>('');
  const [toast, setToast] = useState('');

  const todayState: EnergyDayState = useMemo(() => {
    const found = energyDays.find((d) => d.date === todayKey);
    if (found) return found;
    return {
      uid: gameState.uid,
      date: todayKey,
      sleepChoice: '',
      body: 70,
      mind: 70,
      emotion: 70,
      meaning: 70,
      tomorrowFocus: '',
      eodCompleted: false,
    };
  }, [energyDays, todayKey, gameState.uid]);

  const effectiveFocus = selectedFocus || todayState.tomorrowFocus;

  const todayLogs = useMemo(
    () => logs.filter((l) => l.kind === 'energy' && l.date === todayKey),
    [logs, todayKey]
  );

  // Weekly 7-day averages
  const weeklyStats = useMemo(() => {
    const last7 = getLast7DateKeys();
    const daysWithData = energyDays.filter((d) => last7.includes(d.date));
    if (daysWithData.length === 0) {
      return {
        daysCount: 0,
        body: 70,
        mind: 70,
        emotion: 70,
        meaning: 70,
      };
    }
    const sum = daysWithData.reduce(
      (acc, d) => ({
        body: acc.body + d.body,
        mind: acc.mind + d.mind,
        emotion: acc.emotion + d.emotion,
        meaning: acc.meaning + d.meaning,
      }),
      { body: 0, mind: 0, emotion: 0, meaning: 0 }
    );
    const n = daysWithData.length;
    return {
      daysCount: n,
      body: Math.round(sum.body / n),
      mind: Math.round(sum.mind / n),
      emotion: Math.round(sum.emotion / n),
      meaning: Math.round(sum.meaning / n),
    };
  }, [energyDays]);

  const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  const handleMorningSleep = async (
    choiceId: Exclude<SleepCheckInOption, ''>,
    activity: EnergyActivityDef
  ) => {
    if (saving || todayState.sleepChoice) return;
    setSaving(true);
    try {
      const nextBody = clampScore(todayState.body + activity.deltas.body);
      const nextMind = clampScore(todayState.mind + activity.deltas.mind);
      const nextEmotion = clampScore(todayState.emotion + activity.deltas.emotion);
      const nextMeaning = clampScore(todayState.meaning + activity.deltas.meaning);

      await onSaveEnergyDay(todayKey, {
        sleepChoice: choiceId,
        body: nextBody,
        mind: nextMind,
        emotion: nextEmotion,
        meaning: nextMeaning,
      });

      await onCreateLog({
        kind: 'energy',
        date: todayKey,
        actionId: activity.id,
        actionTitle: activity.title,
        energyDeltas: activity.deltas,
      });

      const isFirstUse = !gameState.firstUsed;
      if (isFirstUse) {
        await onSaveGameState({
          firstUsed: true,
          celebrationsEarned: Array.from(
            new Set([...gameState.celebrationsEarned, 'first_use'])
          ),
        });
        await onTriggerCelebration({
          level: 'medium',
          title: 'Πρωινό check-in ενέργειας!',
          message:
            'Ξεκίνησες τις μπάρες ενέργειας. Παρατήρησε με καλοσύνη τι σε γεμίζει και τι σε κουράζει μέσα στη μέρα.',
          xpEarned: XP_CONFIG.BARS.FIRST_USE + XP_CONFIG.BARS.LOGGED_ACTION,
          gameId: 'energy_bars',
        });
      } else {
        await onTriggerCelebration({
          level: 'small',
          title: 'Καλημέρα! Έκανες check-in ύπνου',
          message: activity.why,
          xpEarned: XP_CONFIG.BARS.LOGGED_ACTION,
          gameId: 'energy_bars',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogActivity = async (activity: EnergyActivityDef) => {
    if (saving) return;
    setSaving(true);
    try {
      const nextBody = clampScore(todayState.body + activity.deltas.body);
      const nextMind = clampScore(todayState.mind + activity.deltas.mind);
      const nextEmotion = clampScore(todayState.emotion + activity.deltas.emotion);
      const nextMeaning = clampScore(todayState.meaning + activity.deltas.meaning);

      await onSaveEnergyDay(todayKey, {
        body: nextBody,
        mind: nextMind,
        emotion: nextEmotion,
        meaning: nextMeaning,
      });

      await onCreateLog({
        kind: 'energy',
        date: todayKey,
        actionId: activity.id,
        actionTitle: activity.title,
        energyDeltas: activity.deltas,
      });

      const isFirstUse = !gameState.firstUsed;
      if (isFirstUse) {
        await onSaveGameState({
          firstUsed: true,
          celebrationsEarned: Array.from(
            new Set([...gameState.celebrationsEarned, 'first_use'])
          ),
        });
        await onTriggerCelebration({
          level: 'medium',
          title: 'Πρώτη καταγραφή ενέργειας!',
          message: `${activity.why} Κάθε μικρή παρατήρηση μετράει.`,
          xpEarned: XP_CONFIG.BARS.FIRST_USE + XP_CONFIG.BARS.LOGGED_ACTION,
          gameId: 'energy_bars',
        });
      } else {
        await onAwardXp(XP_CONFIG.BARS.LOGGED_ACTION);
        setToast(`Καταγράφηκε: «${activity.title}» (+5 XP).`);
        setTimeout(() => setToast(''), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteEod = async () => {
    if (saving || !effectiveFocus) return;
    setSaving(true);
    try {
      const alreadyCompletedToday = todayState.eodCompleted;
      await onSaveEnergyDay(todayKey, {
        tomorrowFocus: effectiveFocus,
        eodCompleted: true,
      });

      const nextCount = alreadyCompletedToday
        ? gameState.completedDaysCount
        : gameState.completedDaysCount + 1;
      const isFirstUse = !gameState.firstUsed;
      const isBigMilestone =
        !gameState.celebrationsEarned.includes('first_eod_milestone');

      const nextCelebrations = [...gameState.celebrationsEarned];
      if (isFirstUse) nextCelebrations.push('first_use');
      if (isBigMilestone) nextCelebrations.push('first_eod_milestone');

      await onSaveGameState({
        firstUsed: true,
        completedDaysCount: nextCount,
        celebrationsEarned: Array.from(new Set(nextCelebrations)).slice(0, 15),
      });

      const focusLabel = ENERGY_DIMENSION_LABELS[effectiveFocus].label;

      if (isBigMilestone) {
        await onTriggerCelebration({
          level: 'big',
          title: 'Ολοκλήρωσες τον απολογισμό της ημέρας!',
          message: `Διάλεξες με ηρεμία να φροντίσεις αύριο την ενέργεια «${focusLabel}».`,
          xpEarned:
            XP_CONFIG.BARS.BIG_MILESTONE +
            (isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 0),
          gameId: 'energy_bars',
          saveToLibrary: {
            gameId: 'energy_bars',
            title: 'Οι μπάρες ενέργειας',
            subtitle: `Απολογισμός ${formatShortGreekDate(todayKey)}`,
            commitmentText: `Αύριο θέλω να φροντίσω περισσότερο: ${focusLabel}`,
          },
        });
      } else {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Όμορφος απολογισμός ημέρας!',
          message: `Αύριο δίνεις λίγη παραπάνω φροντίδα στη διάσταση «${focusLabel}».`,
          xpEarned: isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 10,
          gameId: 'energy_bars',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const dayActivities = showSleepInList
    ? ENERGY_ACTIVITIES
    : ENERGY_ACTIVITIES.filter((a) => !a.isSleepOption);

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
            Οι μπάρες ενέργειας
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Σήμερα ({formatShortGreekDate(todayKey)}) — Σώμα, Νους, Συναισθήματα, Νόημα (ξεκινούν από το 70).
          </p>
        </div>

        <div className="flex gap-1.5 bg-stone-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('today')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'today'
                ? 'bg-white text-stone-900 shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Σήμερα
          </button>
          <button
            type="button"
            onClick={() => setTab('week')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'week'
                ? 'bg-white text-stone-900 shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Εβδομαδιαία εικόνα
          </button>
        </div>
      </div>

      {/* Required Disclaimers */}
      <div className="space-y-2">
        <BarsReflectionBanner />
        <p className="text-xs text-stone-600 bg-white border border-stone-200 rounded-2xl px-4 py-2.5 leading-relaxed">
          {ENERGY_ESTIMATES_DISCLAIMER}
        </p>
      </div>

      {tab === 'today' && (
        <>
          {/* 4 Energy Bars */}
          <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-stone-900">
              Οι 4 μπάρες σου σήμερα
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {DIMENSIONS.map((dim) => {
                const meta = ENERGY_DIMENSION_LABELS[dim];
                return (
                  <div
                    key={dim}
                    className="rounded-2xl border border-stone-200/80 p-4"
                    style={{ backgroundColor: meta.bgLight }}
                  >
                    <MeterBar
                      label={meta.label}
                      subtitle={meta.subtitle}
                      value={todayState[dim]}
                      color={meta.color}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Morning Sleep Check-in */}
          <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-base font-bold text-stone-900">
                  Πρωινό check-in: Πόσο κοιμήθηκες;
                </h2>
              </div>
              {todayState.sleepChoice && (
                <span className="text-xs font-semibold text-bm-secondary inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Έγινε για σήμερα
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SLEEP_OPTIONS.map((opt) => {
                const picked = todayState.sleepChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={saving || Boolean(todayState.sleepChoice)}
                    onClick={() => void handleMorningSleep(opt.id, opt.activity)}
                    className={`rounded-2xl border p-3.5 text-left transition-colors ${
                      picked
                        ? 'border-[#2563EB] bg-[#EFF6FF] text-stone-900'
                        : todayState.sleepChoice
                        ? 'border-stone-200 bg-stone-50 text-stone-400'
                        : 'border-stone-200 bg-white hover:border-[#2563EB] text-stone-800 cursor-pointer'
                    }`}
                  >
                    <p className="text-sm font-bold">{opt.label}</p>
                    <p className="text-[11px] text-stone-500 mt-1">
                      {opt.activity.why}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Log Activities during the day (E1-E16) */}
          <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-stone-900">
                  Τι έκανες μέσα στη μέρα; (+5 XP ανά καταγραφή)
                </h2>
                <p className="text-xs text-stone-500">
                  Διάλεξε μία δραστηριότητα από τη λίστα για να δεις πώς επηρεάζει τις μπάρες.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSleepInList((p) => !p)}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline cursor-pointer"
              >
                {showSleepInList
                  ? 'Απόκρυψη επιλογών ύπνου'
                  : 'Εμφάνιση και των 16 επιλογών (με ύπνο)'}
              </button>
            </div>

            {toast && (
              <div className="rounded-xl bg-bm-secondary-soft border border-bm-secondary-border px-4 py-2.5 text-xs font-semibold text-bm-secondary-dark flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dayActivities.map((act) => {
                const badges = [
                  formatDeltaBadge('Σώμα', act.deltas.body),
                  formatDeltaBadge('Νους', act.deltas.mind),
                  formatDeltaBadge('Συν.', act.deltas.emotion),
                  formatDeltaBadge('Νόημα', act.deltas.meaning),
                ].filter(Boolean) as string[];

                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleLogActivity(act)}
                    className="text-left rounded-2xl border border-stone-200 bg-bm-canvas hover:bg-white hover:border-bm-secondary p-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900">
                        {act.title}
                      </p>
                      <p className="text-xs text-stone-500">{act.why}</p>
                      {badges.length > 0 ? (
                        <p className="text-[11px] font-mono text-stone-700 pt-0.5">
                          {badges.join(' · ')}
                        </p>
                      ) : (
                        <p className="text-[11px] font-mono text-stone-500 pt-0.5">
                          Ουδέτερο (0)
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white border border-stone-200 text-bm-secondary shrink-0">
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>

            {todayLogs.length > 0 && (
              <div className="pt-3 border-t border-stone-100 space-y-2">
                <p className="text-xs font-bold text-stone-700">
                  Σημερινές καταγραφές ({todayLogs.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {todayLogs.map((log) => (
                    <span
                      key={log.id}
                      className="text-xs rounded-xl bg-stone-100 border border-stone-200 px-3 py-1.5 text-stone-700"
                    >
                      {log.actionTitle}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* End-of-day Summary */}
          <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-bm-primary" />
              <h2 className="text-lg font-bold text-stone-900">
                Απολογισμός τέλους ημέρας
              </h2>
            </div>
            <p className="text-sm text-stone-600">
              Χωρίς κριτική για τους αριθμούς — απλώς παρατήρησε: <strong>Ποια μπάρα θα ήθελες να φροντίσεις αύριο;</strong>
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {DIMENSIONS.map((dim) => {
                const meta = ENERGY_DIMENSION_LABELS[dim];
                const isSelected = effectiveFocus === dim;
                return (
                  <button
                    key={dim}
                    type="button"
                    onClick={() => setSelectedFocus(dim)}
                    className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-bm-primary bg-bm-primary-soft text-stone-900 ring-1 ring-bm-primary/30'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    <p className="text-sm font-bold">{meta.label}</p>
                    <p className="text-[11px] font-mono text-stone-500 mt-0.5">
                      Σήμερα: {todayState[dim]}/100
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={saving || !effectiveFocus}
                onClick={() => void handleCompleteEod()}
                className="px-6 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                {todayState.eodCompleted
                  ? 'Ενημέρωση απολογισμού'
                  : 'Ολοκλήρωση ημέρας'}
              </button>
              {todayState.eodCompleted && todayState.tomorrowFocus && (
                <span className="text-xs font-semibold text-bm-secondary">
                  ✓ Σημειώθηκε για αύριο:{' '}
                  {ENERGY_DIMENSION_LABELS[todayState.tomorrowFocus].label}
                </span>
              )}
            </div>
          </section>
        </>
      )}

      {/* Weekly 7-day average view */}
      {tab === 'week' && (
        <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary">
              Τελευταίες 7 ημέρες
            </p>
            <h2 className="text-xl font-bold text-stone-900 mt-0.5">
              Εβδομαδιαίος μέσος όρος ενέργειας
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Ημέρες με καταγραφή τις τελευταίες 7 μέρες: {weeklyStats.daysCount}/7
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {DIMENSIONS.map((dim) => {
              const meta = ENERGY_DIMENSION_LABELS[dim];
              return (
                <div
                  key={dim}
                  className="rounded-2xl border border-stone-200 p-4"
                  style={{ backgroundColor: meta.bgLight }}
                >
                  <MeterBar
                    label={`Μ.Ο. ${meta.label}`}
                    subtitle={meta.subtitle}
                    value={weeklyStats[dim]}
                    color={meta.color}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
