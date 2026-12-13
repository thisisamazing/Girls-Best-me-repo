import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CelebrationPayload,
  WhosOnMyTeamReflections,
  WhosOnMyTeamState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import { ALL_VALUES } from '../my-criteria/data';
import {
  MAXWELL_INFO_TEXT,
  TEAM_NPC_CANDIDATES,
  TEAM_REFLECTION_QUESTIONS,
} from './data';

interface WhosOnMyTeamGameProps {
  gameState: WhosOnMyTeamState;
  game1SelectedValues: string[];
  onSaveGameState: (patch: Partial<WhosOnMyTeamState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const VALUE_NAME_MAP = new Map(ALL_VALUES.map((v) => [v.id, v.name]));

export const WhosOnMyTeamGame: React.FC<WhosOnMyTeamGameProps> = ({
  gameState,
  game1SelectedValues,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const [selectedIds, setSelectedIds] = useState<string[]>(
    gameState.selectedNpcIds || []
  );
  const [fallbackValues, setFallbackValues] = useState<string[]>(
    gameState.fallbackValues || []
  );
  const [reflections, setReflections] = useState<WhosOnMyTeamReflections>(
    gameState.reflections || { q1: '', q2: '', q3: '' }
  );
  const [closingText, setClosingText] = useState<string>(
    gameState.closingCommitment || ''
  );
  const [saving, setSaving] = useState(false);

  const hasGame1Values = game1SelectedValues.length === 5;
  const activePlayerValues = hasGame1Values ? game1SelectedValues : fallbackValues;
  const needsFallbackValues = !hasGame1Values && fallbackValues.length < 5;

  const chosenTeam = useMemo(
    () => TEAM_NPC_CANDIDATES.filter((c) => selectedIds.includes(c.id)),
    [selectedIds]
  );

  // Count how many chosen NPCs carry each value
  const teamValueCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const npc of chosenTeam) {
      for (const vid of npc.valueIds) {
        counts.set(vid, (counts.get(vid) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([valueId, count]) => ({
        valueId,
        name: VALUE_NAME_MAP.get(valueId) || valueId,
        count,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'el'));
  }, [chosenTeam]);

  const representedValues = useMemo(
    () =>
      activePlayerValues.filter((vid) =>
        teamValueCounts.some((tv) => tv.valueId === vid)
      ),
    [activePlayerValues, teamValueCounts]
  );

  const missingValues = useMemo(
    () =>
      activePlayerValues.filter(
        (vid) => !teamValueCounts.some((tv) => tv.valueId === vid)
      ),
    [activePlayerValues, teamValueCounts]
  );

  const toggleNpc = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const toggleFallbackValue = (valueId: string) => {
    setFallbackValues((prev) => {
      const next = prev.includes(valueId)
        ? prev.filter((v) => v !== valueId)
        : prev.length < 5
        ? [...prev, valueId]
        : prev;
      void onSaveGameState({ fallbackValues: next });
      return next;
    });
  };

  const handleConfirmTeam = async () => {
    if (selectedIds.length !== 5 || saving) return;
    setSaving(true);
    try {
      const celKey = 'team_picked';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 2,
        selectedNpcIds: selectedIds,
        fallbackValues,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Έφτιαξες την ομάδα των 5!',
          message:
            'Πάμε να δούμε το πορτρέτο των αξιών που έφερες γύρω σου και τι αποκαλύπτει για σένα.',
          xpEarned: XP_CONFIG.GAMES.whos_on_my_team.pickTeamXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReflectionsAndContinue = async () => {
    if (saving || needsFallbackValues) return;
    setSaving(true);
    try {
      const celKey = 'portrait_reflected';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 3,
        fallbackValues,
        reflections: {
          q1: reflections.q1.slice(0, 400),
          q2: reflections.q2.slice(0, 400),
          q3: reflections.q3.slice(0, 400),
        },
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Καθαρή ματιά στην ομάδα σου!',
          message:
            'Παρατήρησες τις αξίες που μοιράζεσαι με την παρέα σου και όσες θες να καλλιεργήσεις περισσότερο.',
          xpEarned: XP_CONFIG.GAMES.whos_on_my_team.reflectionSummaryXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishClosing = async () => {
    const trimmed = closingText.trim().slice(0, 200);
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
        title: 'Ποιος είναι στην ομάδα μου; — Ολοκληρώθηκε!',
        message:
          'Ξέρεις πια τι αξίες φέρνεις εσύ στην ομάδα σου. Η νέα σου κάρτα προστέθηκε στη Βιβλιοθήκη σου!',
        xpEarned: alreadyEarned
          ? 10
          : XP_CONFIG.GAMES.whos_on_my_team.milestoneXp,
        saveToLibrary: {
          gameId: 'whos_on_my_team',
          title: 'Ποιος είναι στην ομάδα μου;',
          subtitle: 'Είδα ποιες αξίες γεμίζουν την ομάδα μου και τι φέρνω εγώ σε αυτήν',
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
      setSelectedIds([]);
      setReflections({ q1: '', q2: '', q3: '' });
      setClosingText('');
      await onSaveGameState({
        step: 1,
        selectedNpcIds: [],
        reflections: { q1: '', q2: '', q3: '' },
        closingCommitment: '',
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
            Βήμα {step}/3
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Ποιος είναι στην ομάδα μου;
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Διάλεξε 5 φίλες' },
            { num: 2, label: '2. Πορτρέτο & Σκέψεις' },
            { num: 3, label: '3. Κλείσιμο' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && selectedIds.length === 5) ||
              (item.num === 3 &&
                (step === 3 || gameState.celebrationsEarned.includes('portrait_reflected')));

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

      {/* STEP 1: PICK 5 FROM 12 NPCs */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Διάλεξε 5 από τους 12 χαρακτήρες για την ομάδα σου
              </h2>
              <p className="text-sm text-stone-600 mt-0.5">
                Καθεμία έχει 2 δυνατές αξίες και μία μικρή ανθρώπινη συνήθεια. Διάλεξε όποιες σε τραβούν!
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="px-3.5 py-2 rounded-xl bg-bm-canvas border border-stone-200 text-xs font-bold text-stone-800 tabular-nums">
                {selectedIds.length}/5 επιλεγμένες
              </span>
              <button
                type="button"
                disabled={selectedIds.length !== 5 || saving}
                onClick={() => void handleConfirmTeam()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-xs sm:text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-45 transition-colors cursor-pointer"
              >
                Δες την ομάδα σου
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {TEAM_NPC_CANDIDATES.map((npc) => {
              const isSelected = selectedIds.includes(npc.id);
              const disabled = !isSelected && selectedIds.length >= 5;
              const v1 = VALUE_NAME_MAP.get(npc.valueIds[0]) || npc.valueIds[0];
              const v2 = VALUE_NAME_MAP.get(npc.valueIds[1]) || npc.valueIds[1];

              return (
                <button
                  key={npc.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleNpc(npc.id)}
                  className={`text-left rounded-2xl p-4 border-2 transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-bm-secondary bg-bm-secondary-soft shadow-xs cursor-pointer'
                      : disabled
                      ? 'border-stone-200/70 bg-stone-50/70 opacity-60 cursor-not-allowed'
                      : 'border-stone-200 bg-white hover:border-stone-400 cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/50 border border-stone-200/70 rounded-xl p-1">
                        <AvatarCanvas
                          avatar={npc.avatar}
                          expression={isSelected ? 'happy' : 'neutral'}
                          size={76}
                          interactive={false}
                        />
                      </div>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center border text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-bm-secondary text-white border-bm-secondary'
                            : 'bg-white text-stone-400 border-stone-200'
                        }`}
                      >
                        {isSelected ? <Check className="w-4 h-4" /> : '+'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-stone-900 mb-1.5">
                      {npc.name}
                    </h3>

                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-800">
                        {v1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-800">
                        {v2}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-stone-600 leading-snug pt-2 border-t border-stone-200/60">
                    «{npc.quirk}»
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 2: TEAM PORTRAIT + FALLBACK VALUES (IF GAME 1 NOT DONE) + 3 REFLECTIONS + MAXWELL CARD */}
      {step === 2 && (
        <div className="space-y-6">
          {/* Quick Fallback Value Picker if player hasn't picked 5 values in Game 1 */}
          {!hasGame1Values && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Ποιες είναι οι δικές σου 5 βασικές αξίες;
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Επειδή δεν έχεις διαλέξει ακόμα τις 5 αξίες στο «Τα κριτήριά μου», διάλεξε 5 εδώ για να δεις τη σύγκριση με την ομάδα σου.
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-900 tabular-nums">
                  {fallbackValues.length}/5
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {ALL_VALUES.map((val) => {
                  const picked = fallbackValues.includes(val.id);
                  const blocked = !picked && fallbackValues.length >= 5;
                  return (
                    <button
                      key={val.id}
                      type="button"
                      disabled={blocked}
                      onClick={() => toggleFallbackValue(val.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        picked
                          ? 'bg-stone-900 text-white border-stone-900 cursor-pointer'
                          : blocked
                          ? 'bg-white/50 text-stone-400 border-stone-200 cursor-not-allowed'
                          : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400 cursor-pointer'
                      }`}
                    >
                      {val.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chosen Team Strip + Value Portrait */}
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-bm-secondary" />
                <h2 className="text-xl font-bold text-stone-900">
                  Το πορτρέτο της ομάδας σου
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 1 })}
                className="text-xs font-semibold text-bm-primary hover:underline cursor-pointer"
              >
                Αλλαγή επιλογών
              </button>
            </div>

            {/* 5 chosen NPCs row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {chosenTeam.map((npc) => (
                <div
                  key={npc.id}
                  className="bg-bm-canvas border border-stone-200 rounded-2xl p-3 text-center flex flex-col items-center"
                >
                  <AvatarCanvas
                    avatar={npc.avatar}
                    expression="happy"
                    size={68}
                    interactive={false}
                  />
                  <p className="text-sm font-bold text-stone-900 mt-1">{npc.name}</p>
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    {VALUE_NAME_MAP.get(npc.valueIds[0])} ·{' '}
                    {VALUE_NAME_MAP.get(npc.valueIds[1])}
                  </p>
                </div>
              ))}
            </div>

            {/* Bar Chart of Team Values vs Player's 5 Values */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-7 bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-stone-900">
                  Ποιες αξίες ξεχωρίζουν στην ομάδα σου;
                </h3>
                <div className="space-y-2.5">
                  {teamValueCounts.map((item) => {
                    const isMine = activePlayerValues.includes(item.valueId);
                    return (
                      <div key={item.valueId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-stone-800">
                            {item.name}
                            {isMine && (
                              <span className="ml-2 text-[11px] font-bold text-bm-secondary">
                                (Δική σου αξία)
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-stone-600 tabular-nums">
                            {item.count}/5 άτομα
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isMine ? 'bg-bm-secondary' : 'bg-bm-primary'
                            }`}
                            style={{ width: `${(item.count / 5) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-stone-900">
                  Σύγκριση με τις 5 δικές σου αξίες
                </h3>
                {needsFallbackValues ? (
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Διάλεξε τις 5 αξίες σου στο κουτί από πάνω για να δεις ποιες εμφανίζονται στην ομάδα και ποιες λείπουν.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-bm-secondary-dark mb-1.5">
                        Εκπροσωπούνται στην ομάδα ({representedValues.length}/5)
                      </p>
                      {representedValues.length === 0 ? (
                        <p className="text-xs text-stone-500">Καμία από τις 5.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {representedValues.map((vid) => (
                            <span
                              key={vid}
                              className="px-2.5 py-1 rounded-lg bg-bm-secondary-soft border border-bm-secondary-border text-xs font-semibold text-bm-secondary-dark"
                            >
                              {VALUE_NAME_MAP.get(vid) || vid}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-stone-600 mb-1.5">
                        Λείπουν από αυτή την ομάδα ({missingValues.length}/5)
                      </p>
                      {missingValues.length === 0 ? (
                        <p className="text-xs text-stone-600">
                          Όλες οι 5 αξίες σου υπάρχουν στην ομάδα!
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {missingValues.map((vid) => (
                            <span
                              key={vid}
                              className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-stone-700"
                            >
                              {VALUE_NAME_MAP.get(vid) || vid}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Maxwell Short Info Card */}
            <div className="bg-[#EFF6FF]/75 border border-blue-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <p className="text-sm text-stone-800 leading-relaxed">
                {MAXWELL_INFO_TEXT}
              </p>
            </div>

            {/* 3 Reflection Questions */}
            <div className="space-y-4 pt-2 border-t border-stone-100">
              <h3 className="text-base font-bold text-stone-900">
                3 ερωτήσεις για να το σκεφτείς (προαιρετικές & ιδιωτικές)
              </h3>
              <div className="space-y-4">
                {TEAM_REFLECTION_QUESTIONS.map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <label
                      htmlFor={`team-reflection-${item.key}`}
                      className="block text-sm font-semibold text-stone-800"
                    >
                      {item.question}
                    </label>
                    <textarea
                      id={`team-reflection-${item.key}`}
                      rows={2}
                      maxLength={400}
                      value={reflections[item.key]}
                      onChange={(e) =>
                        setReflections((prev) => ({
                          ...prev,
                          [item.key]: e.target.value.slice(0, 400),
                        }))
                      }
                      placeholder={item.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 1 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στην επιλογή ομάδας
              </button>
              <button
                type="button"
                disabled={needsFallbackValues || saving}
                onClick={() => void handleSaveReflectionsAndContinue()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-45 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Συνέχεια στο κλείσιμο
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: CLOSING */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Τι θες να φέρεις εσύ στην ομάδα σου από αύριο;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Μια μικρή σκέψη ή κίνηση που σε εκφράζει — μένει απολύτως ιδιωτική στον λογαριασμό σου.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              'Να δείχνω πρώτη τη στήριξη και την ειλικρίνεια που θέλω να βλέπω γύρω μου.',
              'Να επιλέγω παρέες που με κάνουν να νιώθω ασφαλής να είμαι ο εαυτός μου.',
              'Να προσέχω να ακούω και να είμαι συνεπής στα ραντεβού μου.',
              'Να μένω κοντά σε ανθρώπους με διαφορετικές δυνάμεις από τις δικές μου.',
            ].map((idea, idx) => {
              const selected = closingText.trim() === idea;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setClosingText(idea)}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <p className="text-sm font-medium text-stone-900 leading-relaxed">
                    {idea}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="team-closing-custom"
              className="block text-xs font-semibold text-stone-700"
            >
              Ή γράψε τη δική σου φράση (έως 200 χαρακτήρες)
            </label>
            <textarea
              id="team-closing-custom"
              rows={2}
              maxLength={200}
              value={closingText}
              onChange={(e) => setClosingText(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θέλω να είμαι η φίλη που ενθαρρύνει και στέκεται σταθερή..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {closingText.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 2 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στο πορτρέτο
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
              disabled={!closingText.trim() || saving}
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
