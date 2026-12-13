import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  BarLogEntry,
  BarPerson,
  BarPlanItem,
  CelebrationPayload,
  EnergyBarDimension,
  EnergyDayState,
  EnergyDeltas,
  RelationshipAccountsState,
  WhatIfSimulatorState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  ENERGY_ACTIVITIES,
  ENERGY_DIMENSION_LABELS,
  LibraryMatch,
  RELATIONSHIP_ACTIONS,
  WHAT_IF_ESTIMATE_NOTE,
  WHAT_IF_NO_MATCH_TEXT,
  formatShortGreekDate,
  getIsoWeekKey,
  getTodayDateKey,
  searchFixedBarLibrary,
} from './data';
import { BarsReflectionBanner, MeterBar } from './components/BarCharts';

interface WhatIfSimulatorViewProps {
  gameState: WhatIfSimulatorState;
  relState: RelationshipAccountsState;
  people: BarPerson[];
  energyDays: EnergyDayState[];
  plans: BarPlanItem[];
  onSaveGameState: (patch: Partial<WhatIfSimulatorState>) => Promise<void>;
  onSaveRelState: (patch: Partial<RelationshipAccountsState>) => Promise<void>;
  onUpdatePersonScore: (personId: string, score: number) => Promise<void>;
  onSaveEnergyDay: (dateId: string, patch: Partial<EnergyDayState>) => Promise<void>;
  onCreateLog: (data: {
    kind: 'relationship' | 'energy';
    date?: string;
    personId?: string;
    personName?: string;
    actionId: string;
    actionTitle: string;
    points?: number;
    energyDeltas?: EnergyDeltas;
  }) => Promise<BarLogEntry>;
  onCreatePlan: (data: {
    kind: 'relationship' | 'energy';
    actionId: string;
    actionTitle: string;
    personId?: string;
    personName?: string;
    whyText: string;
  }) => Promise<BarPlanItem>;
  onTogglePlanDone: (planId: string, done: boolean) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onOpenRelationships: () => void;
  onExitToHub: () => void;
}

const DIMENSIONS: EnergyBarDimension[] = ['body', 'mind', 'emotion', 'meaning'];

export const WhatIfSimulatorView: React.FC<WhatIfSimulatorViewProps> = ({
  gameState,
  relState,
  people,
  energyDays,
  plans,
  onSaveGameState,
  onSaveRelState,
  onUpdatePersonScore,
  onSaveEnergyDay,
  onCreateLog,
  onCreatePlan,
  onTogglePlanDone,
  onDeletePlan,
  onTriggerCelebration,
  onOpenRelationships,
  onExitToHub,
}) => {
  const todayKey = getTodayDateKey();
  // Local-only search query (NEVER persisted anywhere!)
  const [searchText, setSearchText] = useState('');
  const [browseTab, setBrowseTab] = useState<'relationship' | 'energy'>('relationship');
  const [selectedMatch, setSelectedMatch] = useState<LibraryMatch | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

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

  const activePerson = useMemo(() => {
    if (people.length === 0) return null;
    return people.find((p) => p.id === selectedPersonId) || people[0];
  }, [people, selectedPersonId]);

  const searchMatches = useMemo(() => searchFixedBarLibrary(searchText), [searchText]);
  const hasTypedSearch = searchText.trim().length >= 2;

  const clampScore = (val: number) => Math.max(0, Math.min(100, Math.round(val)));

  const executeRealAction = async (
    match: LibraryMatch,
    person: BarPerson | null
  ) => {
    if (match.kind === 'relationship') {
      if (!person) return;
      const nextScore = clampScore(person.score + match.item.points);
      await onUpdatePersonScore(person.id, nextScore);
      await onCreateLog({
        kind: 'relationship',
        date: todayKey,
        personId: person.id,
        personName: person.name,
        actionId: match.item.id,
        actionTitle: match.item.title,
        points: match.item.points,
      });

      const updatedPeople = people.map((p) =>
        p.id === person.id ? { ...p, score: nextScore } : p
      );
      const nextAvg =
        updatedPeople.length > 0
          ? Math.round(
              updatedPeople.reduce((acc, p) => acc + p.score, 0) / updatedPeople.length
            )
          : 50;
      const weekKey = getIsoWeekKey();
      const existingSnaps = relState.weeklySnapshots || [];
      const snapIdx = existingSnaps.findIndex((s) => s.weekKey === weekKey);
      const nextSnaps =
        snapIdx >= 0
          ? existingSnaps.map((s, i) =>
              i === snapIdx ? { weekKey, avgScore: nextAvg } : s
            )
          : [...existingSnaps, { weekKey, avgScore: nextAvg }].slice(-8);

      const isApolOrHonest = match.item.id === 'R4' || match.item.id === 'R7';
      await onSaveRelState({
        firstUsed: true,
        totalActionsLogged: relState.totalActionsLogged + 1,
        bestOverallScore: Math.max(relState.bestOverallScore, nextAvg),
        apologyOrHonestDone: relState.apologyOrHonestDone || isApolOrHonest,
        weeklySnapshots: nextSnaps,
      });
    } else {
      const nextBody = clampScore(todayEnergy.body + match.item.deltas.body);
      const nextMind = clampScore(todayEnergy.mind + match.item.deltas.mind);
      const nextEmotion = clampScore(todayEnergy.emotion + match.item.deltas.emotion);
      const nextMeaning = clampScore(todayEnergy.meaning + match.item.deltas.meaning);
      await onSaveEnergyDay(todayKey, {
        body: nextBody,
        mind: nextMind,
        emotion: nextEmotion,
        meaning: nextMeaning,
      });
      await onCreateLog({
        kind: 'energy',
        date: todayKey,
        actionId: match.item.id,
        actionTitle: match.item.title,
        energyDeltas: match.item.deltas,
      });
    }
  };

  const handleConfirmDone = async () => {
    if (!selectedMatch || saving) return;
    if (selectedMatch.kind === 'relationship' && !activePerson) return;

    setSaving(true);
    try {
      await executeRealAction(selectedMatch, activePerson);

      const isFirstUse = !gameState.firstUsed;
      const isMilestoneNew = !gameState.celebrationsEarned.includes('what_if_milestone');
      const nextCelebrations = [...gameState.celebrationsEarned];
      if (isFirstUse) nextCelebrations.push('first_use');
      if (isMilestoneNew) nextCelebrations.push('what_if_milestone');

      await onSaveGameState({
        firstUsed: true,
        triedCount: gameState.triedCount + 1,
        celebrationsEarned: Array.from(new Set(nextCelebrations)).slice(0, 15),
      });

      const actionTitle = selectedMatch.item.title;
      const targetSuffix =
        selectedMatch.kind === 'relationship' && activePerson
          ? ` (${activePerson.name})`
          : '';

      if (isMilestoneNew) {
        await onTriggerCelebration({
          level: 'big',
          title: 'Από τη σκέψη στην πράξη!',
          message: `Δοκίμασες «Τι θα γινόταν αν;» και έκανες πραγματικά: «${actionTitle}»${targetSuffix}.`,
          xpEarned:
            XP_CONFIG.BARS.LOGGED_ACTION +
            XP_CONFIG.BARS.BIG_MILESTONE +
            (isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 0),
          gameId: 'what_if_simulator',
          saveToLibrary: {
            gameId: 'what_if_simulator',
            title: 'Τι θα γινόταν αν;',
            subtitle: `Πράξη ${formatShortGreekDate(todayKey)}`,
            commitmentText: `Έκανα πράξη: ${actionTitle}${targetSuffix}`,
          },
        });
      } else {
        await onTriggerCelebration({
          level: 'small',
          title: 'Καταγράφηκε στις πραγματικές μπάρες!',
          message: `${selectedMatch.item.why}`,
          xpEarned:
            XP_CONFIG.BARS.LOGGED_ACTION +
            (isFirstUse ? XP_CONFIG.BARS.FIRST_USE : 0),
          gameId: 'what_if_simulator',
        });
      }

      setSelectedMatch(null);
      setSearchText('');
    } finally {
      setSaving(false);
    }
  };

  const handlePlanForLater = async () => {
    if (!selectedMatch || saving) return;
    if (selectedMatch.kind === 'relationship' && !activePerson) return;

    setSaving(true);
    try {
      await onCreatePlan({
        kind: selectedMatch.kind,
        actionId: selectedMatch.item.id,
        actionTitle: selectedMatch.item.title,
        personId:
          selectedMatch.kind === 'relationship' && activePerson ? activePerson.id : '',
        personName:
          selectedMatch.kind === 'relationship' && activePerson
            ? activePerson.name
            : '',
        whyText: selectedMatch.item.why,
      });

      const isFirstUse = !gameState.firstUsed;
      const nextCelebrations = isFirstUse
        ? Array.from(new Set([...gameState.celebrationsEarned, 'first_use']))
        : gameState.celebrationsEarned;

      await onSaveGameState({
        firstUsed: true,
        triedCount: gameState.triedCount + 1,
        celebrationsEarned: nextCelebrations.slice(0, 15),
      });

      if (isFirstUse) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Μπήκε στη λίστα «Θα το κάνω»!',
          message:
            'Έφτιαξες ένα ήρεμο πλάνο χωρίς να πιέσεις τίποτα τώρα.',
          xpEarned: XP_CONFIG.BARS.FIRST_USE,
          gameId: 'what_if_simulator',
        });
      } else {
        setToast(`Αποθηκεύτηκε στη λίστα «Θα το κάνω»: ${selectedMatch.item.title}`);
        setTimeout(() => setToast(''), 3500);
      }

      setSelectedMatch(null);
      setSearchText('');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setSelectedMatch(null);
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
            Τι θα γινόταν αν;
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            {WHAT_IF_ESTIMATE_NOTE}
          </p>
        </div>
      </div>

      <BarsReflectionBanner />

      {toast && (
        <div className="rounded-xl bg-bm-secondary-soft border border-bm-secondary-border px-4 py-2.5 text-xs font-semibold text-bm-secondary-dark flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search + Fixed Library Browser */}
      <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-5">
        <div>
          <label
            htmlFor="what-if-search"
            className="block text-sm font-bold text-stone-900 mb-1"
          >
            Αναζήτηση ενέργειας στη σταθερή λίστα
          </label>
          <p className="text-xs text-stone-500 mb-3">
            Ό,τι πληκτρολογείς εδώ χρησιμοποιείται μόνο για να βρει τις πιο κοντινές ενέργειες της λίστας και <strong>δεν αποθηκεύεται πουθενά</strong>.
          </p>
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="what-if-search"
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              maxLength={80}
              placeholder="π.χ. συγγνώμη, διάβασμα, βόλτα, μήνυμα, ύπνος..."
              className="w-full rounded-xl border border-stone-300 pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
            />
          </div>
        </div>

        {/* Search Results (up to 3) OR Exact No-Match Message */}
        {hasTypedSearch && (
          <div className="rounded-2xl bg-bm-canvas border border-stone-200 p-4 space-y-2.5">
            {searchMatches.length === 0 ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-stone-800">
                  {WHAT_IF_NO_MATCH_TEXT}
                </p>
                <p className="text-xs text-stone-500">
                  Μπορείς να διαλέξεις μία από τις σταθερές ενέργειες παρακάτω για να δεις την εκτίμηση.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary">
                  Κοντινότερες επιλογές (έως 3)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {searchMatches.map((m) => (
                    <button
                      key={`${m.kind}-${m.item.id}`}
                      type="button"
                      onClick={() => setSelectedMatch(m)}
                      className={`text-left rounded-xl border p-3 text-xs transition-colors cursor-pointer ${
                        selectedMatch?.item.id === m.item.id
                          ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                          : 'border-stone-200 bg-white hover:border-bm-secondary'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wide text-stone-500 block mb-0.5">
                        {m.kind === 'relationship' ? 'Σχέση' : 'Ενέργεια'}
                      </span>
                      <span className="font-semibold text-stone-900 block">
                        {m.item.title}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Fixed Library Browser (Always reachable) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Περιήγηση στη σταθερή βιβλιοθήκη
            </span>
            <div className="flex gap-1.5 bg-stone-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setBrowseTab('relationship')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  browseTab === 'relationship'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                Σχέσεις (R1–R18)
              </button>
              <button
                type="button"
                onClick={() => setBrowseTab('energy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  browseTab === 'energy'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                Ενέργεια (E1–E16)
              </button>
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
            {browseTab === 'relationship'
              ? RELATIONSHIP_ACTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setSelectedMatch({ kind: 'relationship', item: r, score: 1 })
                    }
                    className={`text-left rounded-xl border px-3 py-2.5 text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      selectedMatch?.item.id === r.id
                        ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900 font-semibold'
                        : 'border-stone-200 hover:border-stone-300 text-stone-700'
                    }`}
                  >
                    <span className="truncate">{r.title}</span>
                    <span className="font-mono shrink-0 text-stone-500">
                      {r.points > 0 ? `+${r.points}` : r.points}
                    </span>
                  </button>
                ))
              : ENERGY_ACTIVITIES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() =>
                      setSelectedMatch({ kind: 'energy', item: e, score: 1 })
                    }
                    className={`text-left rounded-xl border px-3 py-2.5 text-xs cursor-pointer ${
                      selectedMatch?.item.id === e.id
                        ? 'border-[#2563EB] bg-[#EFF6FF] text-stone-900 font-semibold'
                        : 'border-stone-200 hover:border-stone-300 text-stone-700'
                    }`}
                  >
                    {e.title}
                  </button>
                ))}
          </div>
        </div>
      </section>

      {/* Ghost-Bar Preview ("Εκτίμηση") */}
      {selectedMatch && (
        <section className="bg-white border-2 border-bm-secondary/50 rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-bm-secondary mb-1">
                Προεπισκόπηση — Εκτίμηση (οι πραγματικές μπάρες δεν άλλαξαν ακόμα)
              </span>
              <h2 className="text-xl font-bold text-stone-900">
                {selectedMatch.item.title}
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                <strong>Γιατί:</strong> {selectedMatch.item.why}
              </p>
            </div>
          </div>

          {selectedMatch.kind === 'relationship' ? (
            people.length === 0 ? (
              <div className="rounded-2xl bg-bm-canvas border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-stone-600">
                  Για ενέργεια σχέσης χρειάζεται να διαλέξεις ένα NPC πρόσωπο. Πρόσθεσε πρώτα ένα στον λογαριασμό σχέσεων!
                </p>
                <button
                  type="button"
                  onClick={onOpenRelationships}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Πρόσθεσε NPC πρόσωπο
                </button>
              </div>
            ) : (
              activePerson && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Για ποιο NPC πρόσωπο θέλεις να δεις την εκτίμηση;
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {people.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPersonId(p.id)}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            activePerson.id === p.id
                              ? 'border-bm-secondary bg-bm-secondary-soft text-bm-secondary-dark'
                              : 'border-stone-200 text-stone-700 hover:border-stone-300'
                          }`}
                        >
                          {p.name} ({p.score}/100)
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-bm-canvas border border-stone-200 p-4">
                    <MeterBar
                      label={`Εκτίμηση για ${activePerson.name}`}
                      value={activePerson.score}
                      previewValue={clampScore(
                        activePerson.score + selectedMatch.item.points
                      )}
                      color="#0D9488"
                    />
                  </div>
                </div>
              )
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DIMENSIONS.map((dim) => {
                const meta = ENERGY_DIMENSION_LABELS[dim];
                const previewVal = clampScore(
                  todayEnergy[dim] + selectedMatch.item.deltas[dim]
                );
                return (
                  <div
                    key={dim}
                    className="rounded-2xl border border-stone-200 p-3.5"
                    style={{ backgroundColor: meta.bgLight }}
                  >
                    <MeterBar
                      label={`${meta.label} (Εκτίμηση)`}
                      value={todayEnergy[dim]}
                      previewValue={previewVal}
                      color={meta.color}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-stone-500">{WHAT_IF_ESTIMATE_NOTE}</p>

          {/* 3 Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-100">
            <button
              type="button"
              disabled={
                saving || (selectedMatch.kind === 'relationship' && !activePerson)
              }
              onClick={() => void handleConfirmDone()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Το έκανα (+5 XP)
            </button>
            <button
              type="button"
              disabled={
                saving || (selectedMatch.kind === 'relationship' && !activePerson)
              }
              onClick={() => void handlePlanForLater()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              Θα το κάνω αργότερα
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
              Δεν θα το κάνω
            </button>
          </div>
        </section>
      )}

      {/* Private «Θα το κάνω» List */}
      <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-bm-secondary" />
          <h2 className="text-lg font-bold text-stone-900">
            Η ιδιωτική μου λίστα «Θα το κάνω» ({plans.length})
          </h2>
        </div>

        {plans.length === 0 ? (
          <p className="text-xs text-stone-500">
            Όταν διαλέγεις «Θα το κάνω αργότερα» από την προσομοίωση, τα πλάνα σου συγκεντρώνονται εδώ χωρίς να επηρεάζουν τις μπάρες σου μέχρι να τα κάνεις.
          </p>
        ) : (
          <div className="space-y-2.5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-stone-200 bg-bm-canvas px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onTogglePlanDone(plan.id, !plan.done)}
                      aria-label={plan.done ? 'Αναίρεση ολοκλήρωσης' : 'Σημείωσε ως έτοιμο'}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                        plan.done
                          ? 'bg-bm-secondary border-bm-secondary text-white'
                          : 'bg-white border-stone-300'
                      }`}
                    >
                      {plan.done && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <p
                      className={`text-sm font-semibold ${
                        plan.done ? 'line-through text-stone-400' : 'text-stone-900'
                      }`}
                    >
                      {plan.actionTitle}
                      {plan.personName && (
                        <span className="ml-1.5 text-xs font-normal text-stone-500">
                          · για {plan.personName}
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="text-xs text-stone-500 pl-7">{plan.whyText}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void onDeletePlan(plan.id)}
                  aria-label="Διαγραφή πλάνου"
                  className="p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
