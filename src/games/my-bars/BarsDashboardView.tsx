import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  History,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BarLogEntry,
  BarPerson,
  BarsDashboardState,
  CelebrationPayload,
  EnergyBarDimension,
  EnergyDayState,
  RelationshipAccountsState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import {
  ENERGY_DIMENSION_LABELS,
  RELATIONSHIP_CONTRIBUTION_LINE,
  formatShortGreekDate,
  getIsoWeekKey,
  getLast7DateKeys,
  getTodayDateKey,
} from './data';
import {
  BarsReflectionBanner,
  EightWeekTrendChart,
  MeterBar,
} from './components/BarCharts';

interface BarsDashboardViewProps {
  gameState: BarsDashboardState;
  relState: RelationshipAccountsState;
  people: BarPerson[];
  energyDays: EnergyDayState[];
  logs: BarLogEntry[];
  onSaveGameState: (patch: Partial<BarsDashboardState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onOpenRelationships: () => void;
  onOpenEnergy: () => void;
  onOpenSimulator: () => void;
  onExitToHub: () => void;
}

const DIMENSIONS: EnergyBarDimension[] = ['body', 'mind', 'emotion', 'meaning'];

export const BarsDashboardView: React.FC<BarsDashboardViewProps> = ({
  gameState,
  relState,
  people,
  energyDays,
  logs,
  onSaveGameState,
  onTriggerCelebration,
  onOpenRelationships,
  onOpenEnergy,
  onOpenSimulator,
  onExitToHub,
}) => {
  const todayKey = getTodayDateKey();
  const [reflectionNote, setReflectionNote] = useState(gameState.reflectionNote || '');
  const [saving, setSaving] = useState(false);

  const overallAverage = useMemo(() => {
    if (people.length === 0) return 50;
    return Math.round(people.reduce((acc, p) => acc + p.score, 0) / people.length);
  }, [people]);

  const todayEnergy: EnergyDayState = useMemo(() => {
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

  const weeklyAvg = useMemo(() => {
    const last7 = getLast7DateKeys();
    const list = energyDays.filter((d) => last7.includes(d.date));
    if (list.length === 0) {
      return { daysCount: 0, body: 70, mind: 70, emotion: 70, meaning: 70 };
    }
    const sum = list.reduce(
      (acc, d) => ({
        body: acc.body + d.body,
        mind: acc.mind + d.mind,
        emotion: acc.emotion + d.emotion,
        meaning: acc.meaning + d.meaning,
      }),
      { body: 0, mind: 0, emotion: 0, meaning: 0 }
    );
    return {
      daysCount: list.length,
      body: Math.round(sum.body / list.length),
      mind: Math.round(sum.mind / list.length),
      emotion: Math.round(sum.emotion / list.length),
      meaning: Math.round(sum.meaning / list.length),
    };
  }, [energyDays]);

  const last5Logs = useMemo(() => logs.slice(0, 5), [logs]);

  const handleFirstVisitCheckIn = async () => {
    if (saving || gameState.firstUsed) return;
    setSaving(true);
    try {
      await onSaveGameState({
        firstUsed: true,
        celebrationsEarned: Array.from(
          new Set([...gameState.celebrationsEarned, 'first_use'])
        ),
      });
      await onTriggerCelebration({
        level: 'medium',
        title: 'Είδες όλες τις μπάρες σου μαζί!',
        message:
          'Όταν κοιτάς την εικόνα από ψηλά με ηρεμία, είναι πιο εύκολο να διαλέξεις ένα μικρό επόμενο βήμα.',
        xpEarned: XP_CONFIG.BARS.FIRST_USE,
        gameId: 'bars_dashboard',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReflectionMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const cleanNote = reflectionNote.trim().slice(0, 200);
      const isFirstUse = !gameState.firstUsed;
      const isMilestoneNew = !gameState.celebrationsEarned.includes('dashboard_milestone');
      const nextCelebrations = [...gameState.celebrationsEarned];
      if (isFirstUse) nextCelebrations.push('first_use');
      if (isMilestoneNew) nextCelebrations.push('dashboard_milestone');

      await onSaveGameState({
        firstUsed: true,
        reflectionNote: cleanNote,
        celebrationsEarned: Array.from(new Set(nextCelebrations)).slice(0, 15),
      });

      if (isMilestoneNew) {
        await onTriggerCelebration({
          level: 'big',
          title: 'Κράτησες τη συνολική σου ματιά!',
          message:
            'Αποθήκευσες την παρατήρησή σου για τις σχέσεις και την ενέργειά σου στη Βιβλιοθήκη.',
          xpEarned:
            XP_CONFIG.BARS.BIG_MILESTONE +
            (isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 0),
          gameId: 'bars_dashboard',
          saveToLibrary: {
            gameId: 'bars_dashboard',
            title: 'Όλες οι μπάρες μαζί',
            subtitle: `Εικόνα ημέρας ${formatShortGreekDate(todayKey)}`,
            commitmentText:
              cleanNote ||
              `Συνολική πρόοδος σχέσεων: ${overallAverage}/100 · Ενέργεια σήμερα: Σώμα ${todayEnergy.body}, Νους ${todayEnergy.mind}.`,
          },
        });
      } else {
        await onTriggerCelebration({
          level: 'small',
          title: 'Η σημείωσή σου ενημερώθηκε!',
          message: 'Οι μπάρες είναι ένα εργαλείο σκέψης, όχι μέτρηση της πραγματικότητας.',
          xpEarned: isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 0,
          gameId: 'bars_dashboard',
        });
      }
    } finally {
      setSaving(false);
    }
  };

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
            Όλες οι μπάρες μαζί
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Μία ήρεμη, συνολική εικόνα για τις σχέσεις και την ενέργειά σου.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSimulator}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer whitespace-nowrap"
        >
          <Wand2 className="w-4 h-4" />
          Τι θα γινόταν αν;
        </button>
      </div>

      <BarsReflectionBanner />

      {!gameState.firstUsed && (
        <div className="rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-bm-secondary-dark">
            <Compass className="w-5 h-5 shrink-0" />
            <span>
              Είναι η πρώτη φορά που ανοίγεις την επισκόπηση όλων των μπαρών!
            </span>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFirstVisitCheckIn()}
            className="px-4 py-2 rounded-xl bg-bm-secondary text-white text-xs font-semibold hover:bg-[#0f766e] cursor-pointer whitespace-nowrap"
          >
            Πρώτη ματιά (+40 XP)
          </button>
        </div>
      )}

      {/* 1. Overall Relationship Bar + 8-Week Trend */}
      <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary">
              1. Σχέσεις — Συνολική πρόοδος
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              {RELATIONSHIP_CONTRIBUTION_LINE}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRelationships}
            className="inline-flex items-center gap-1 text-xs font-semibold text-bm-secondary hover:underline cursor-pointer"
          >
            Άνοιγμα λογαριασμού σχέσεων
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-3">
            <MeterBar
              label="Συνολική πρόοδος σχέσεων"
              value={overallAverage}
              color="#0D9488"
            />
            <p className="text-xs text-stone-500">
              Μέσος όρος σε {people.length} NPC πρόσωπα · {relState.totalActionsLogged}{' '}
              συνολικές καταγραφές.
            </p>
          </div>
          <div className="lg:col-span-5">
            <EightWeekTrendChart
              snapshots={relState.weeklySnapshots}
              currentAverage={overallAverage}
              currentWeekKey={getIsoWeekKey()}
            />
          </div>
        </div>

        {/* 2. Individual NPC people cards (NO ranking, NO red alarm colors) */}
        <div className="pt-4 border-t border-stone-100 space-y-3">
          <h2 className="text-sm font-bold text-stone-800">
            2. Κάθε NPC πρόσωπο ξεχωριστά
          </h2>
          {people.length === 0 ? (
            <div className="rounded-2xl bg-bm-canvas border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-stone-600">
                Δεν έχεις προσθέσει ακόμη NPC πρόσωπα στον λογαριασμό σχέσεων.
              </p>
              <button
                type="button"
                onClick={onOpenRelationships}
                className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold cursor-pointer"
              >
                Πρόσθεσε πρόσωπα
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {people.map((person) => (
                <div
                  key={person.id}
                  className="rounded-2xl border border-stone-200 bg-bm-canvas p-3.5 flex items-center gap-3"
                >
                  <div className="bg-white border border-stone-200 rounded-xl px-1 pt-0.5 shrink-0">
                    <AvatarCanvas avatar={person.avatar} size={46} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-xs font-bold text-stone-900 truncate">
                      {person.name}{' '}
                      <span className="font-normal text-stone-500">
                        · {person.role}
                      </span>
                    </p>
                    <MeterBar
                      label="Συμβολή"
                      value={person.score}
                      color="#0D9488"
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Today's 4 Energy Bars + 7-day Average */}
      <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#2563EB]">
              3. Ενέργεια σήμερα & μέσος όρος 7 ημερών
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Ημερομηνία: {formatShortGreekDate(todayKey)} · Εβδομαδιαία εικόνα από{' '}
              {weeklyAvg.daysCount} ημέρες.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenEnergy}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Καταγραφή ενέργειας
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DIMENSIONS.map((dim) => {
            const meta = ENERGY_DIMENSION_LABELS[dim];
            return (
              <div
                key={dim}
                className="rounded-2xl border border-stone-200 p-4 space-y-2"
                style={{ backgroundColor: meta.bgLight }}
              >
                <MeterBar
                  label={meta.label}
                  subtitle={`Μ.Ο. 7 ημερών: ${weeklyAvg[dim]}/100`}
                  value={todayEnergy[dim]}
                  color={meta.color}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Last 5 Logged Actions + Reflection Milestone + Simulator CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-stone-600" />
            <h2 className="text-base font-bold text-stone-900">
              4. Τελευταίες 5 καταγραφές
            </h2>
          </div>

          {last5Logs.length === 0 ? (
            <p className="text-xs text-stone-500 py-4">
              Όταν καταγράφεις κινήσεις στις σχέσεις ή στην ενέργεια, οι 5 πιο πρόσφατες θα φαίνονται εδώ.
            </p>
          ) : (
            <div className="space-y-2">
              {last5Logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-stone-200 bg-bm-canvas px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 truncate">
                      {log.actionTitle}
                    </p>
                    <p className="text-stone-500 truncate">
                      {log.kind === 'relationship'
                        ? `Σχέση: ${log.personName || 'NPC'}`
                        : 'Ενέργεια ημέρας'}{' '}
                      · {formatShortGreekDate(log.date)}
                    </p>
                  </div>
                  {log.kind === 'relationship' && (
                    <span className="font-mono font-semibold text-stone-700 shrink-0">
                      {log.points > 0 ? `+${log.points}` : log.points}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <form onSubmit={handleSaveReflectionMilestone} className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-bm-primary" />
              <h2 className="text-base font-bold text-stone-900">
                5. Μικρή σκέψη πάνω στη συνολική εικόνα
              </h2>
            </div>
            <p className="text-xs text-stone-600">
              Τι παρατηρείς με ηρεμία σήμερα; (Αποθηκεύεται ιδιωτικά — δεν αποστέλλεται πουθενά.)
            </p>
            <textarea
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="π.χ. Θέλω αύριο να δώσω λίγο χρόνο στον ύπνο και ένα μήνυμα στη φίλη μου..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer"
              >
                {gameState.celebrationsEarned.includes('dashboard_milestone')
                  ? 'Ενημέρωση σημείωσης'
                  : 'Αποθήκευση στη Βιβλιοθήκη (+50 XP)'}
              </button>
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-bm-primary text-white text-xs font-semibold hover:bg-bm-primary-hover cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Δοκίμασε «Τι θα γινόταν αν;»
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
