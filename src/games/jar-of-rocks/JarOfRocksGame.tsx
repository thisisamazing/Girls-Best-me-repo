import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { CelebrationPayload, JarOfRocksState } from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  JAR_OF_ROCKS_HELP,
  JarItemKind,
  JarPlayableItem,
  PRESET_BIG_ROCKS,
  buildAllJarItems,
  simulateJarPacking,
} from './data';

interface JarOfRocksGameProps {
  gameState: JarOfRocksState;
  onSaveGameState: (patch: Partial<JarOfRocksState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const KIND_META: Record<
  JarItemKind,
  {
    badge: string;
    chipClass: string;
    stoneClass: string;
    sizeLabel: string;
  }
> = {
  rock: {
    badge: 'Πέτρα',
    chipClass: 'bg-bm-primary-soft border-[#F8B4AA] text-[#B43C2D]',
    stoneClass: 'bg-gradient-to-br from-bm-primary to-[#C84432] text-white border-[#B43C2D]',
    sizeLabel: 'Μεγάλη',
  },
  pebble: {
    badge: 'Βότσαλο',
    chipClass: 'bg-bm-secondary-soft border-bm-secondary-border text-bm-secondary-dark',
    stoneClass: 'bg-gradient-to-br from-bm-secondary to-bm-secondary-dark text-white border-bm-secondary-dark',
    sizeLabel: 'Μεσαίο',
  },
  sand: {
    badge: 'Άμμος',
    chipClass: 'bg-amber-50 border-amber-200 text-amber-800',
    stoneClass: 'bg-gradient-to-br from-amber-300 to-amber-400 text-stone-900 border-amber-500/70',
    sizeLabel: 'Μικρή',
  },
};

export const JarOfRocksGame: React.FC<JarOfRocksGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(4, gameState.step || 1));
  const [selectedRocks, setSelectedRocks] = useState<string[]>(gameState.bigRocks || []);
  const [customRockInput, setCustomRockInput] = useState(gameState.customRock || '');
  const [rarestRock, setRarestRock] = useState(gameState.rarestRock || '');
  const [closingNote, setClosingNote] = useState(gameState.closingNote || '');
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [isOverJar, setIsOverJar] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeRocks = gameState.bigRocks.length === 4 ? gameState.bigRocks : selectedRocks;
  const allItems = useMemo(() => buildAllJarItems(activeRocks), [activeRocks]);

  // Display tray in mixed realistic order (sand & pebbles near top so player naturally experiments in Round 1)
  const mixedTrayItems = useMemo(() => {
    const rocks = allItems.filter((i) => i.kind === 'rock');
    const pebbles = allItems.filter((i) => i.kind === 'pebble');
    const sand = allItems.filter((i) => i.kind === 'sand');
    return [...sand.slice(0, 2), ...pebbles.slice(0, 2), ...rocks.slice(0, 2), ...sand.slice(2), ...pebbles.slice(2), ...rocks.slice(2)];
  }, [allItems]);

  const currentRoundOrder = step === 2 ? gameState.round1Order : gameState.round2Order;
  const packing = useMemo(
    () => simulateJarPacking(currentRoundOrder, allItems),
    [currentRoundOrder, allItems]
  );

  const remainingItems = mixedTrayItems.filter((it) => !currentRoundOrder.includes(it.id));
  const itemById = useMemo(
    () => new Map(allItems.map((it) => [it.id, it])),
    [allItems]
  );

  // Step 1 handlers: pick 4 big rocks
  const toggleRockChoice = (label: string) => {
    setSelectedRocks((prev) => {
      if (prev.includes(label)) {
        return prev.filter((item) => item !== label);
      }
      if (prev.length >= 4) return prev;
      return [...prev, label];
    });
  };

  const handleAddCustomRock = () => {
    const trimmed = customRockInput.trim().slice(0, 40);
    if (!trimmed) return;
    if (selectedRocks.includes(trimmed)) return;
    if (selectedRocks.length >= 4) {
      // Replace the last slot so adding custom is effortless
      setSelectedRocks((prev) => [...prev.slice(0, 3), trimmed]);
    } else {
      setSelectedRocks((prev) => [...prev, trimmed]);
    }
  };

  const handleConfirmRocks = async () => {
    if (selectedRocks.length !== 4 || saving) return;
    setSaving(true);
    try {
      await onSaveGameState({
        step: 2,
        bigRocks: selectedRocks.slice(0, 4),
        customRock: customRockInput.trim().slice(0, 40),
      });
    } finally {
      setSaving(false);
    }
  };

  // Jar Drop / Tap handlers for Round 1 (step 2) & Round 2 (step 3)
  const handleDropItemIntoJar = async (itemId: string) => {
    if (saving || currentRoundOrder.includes(itemId)) return;
    const nextOrder = [...currentRoundOrder, itemId].slice(0, 13);
    const nextPacking = simulateJarPacking(nextOrder, allItems);

    setSaving(true);
    try {
      if (step === 2) {
        await onSaveGameState({
          round1Order: nextOrder,
          round1OverflowCount: nextPacking.overflowIds.length,
        });
      } else if (step === 3) {
        const celKey = 'round2_all_fit';
        const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
        const shouldCelebrateFit = nextPacking.allFit && !alreadyEarned;
        const nextCelebrations = shouldCelebrateFit
          ? [...gameState.celebrationsEarned, celKey]
          : gameState.celebrationsEarned;

        await onSaveGameState({
          round2Order: nextOrder,
          round2AllFit: nextPacking.allFit,
          celebrationsEarned: nextCelebrations,
        });

        if (shouldCelebrateFit) {
          await onTriggerCelebration({
            level: 'medium',
            title: 'Χώρεσαν όλα μέσα στο βάζο!',
            message:
              'Η άμμος χωράει πάντα, όταν μπαίνει τελευταία. Δεν χρειάζεται να τη διώξεις — απλώς να δίνεις πρώτα χώρο στις 4 πέτρες σου.',
            xpEarned: XP_CONFIG.GAMES.jar_of_rocks.fitJarXp,
          });
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUndoLastDrop = async () => {
    if (saving || currentRoundOrder.length === 0) return;
    const nextOrder = currentRoundOrder.slice(0, -1);
    const nextPacking = simulateJarPacking(nextOrder, allItems);
    setSaving(true);
    try {
      if (step === 2) {
        await onSaveGameState({
          round1Order: nextOrder,
          round1OverflowCount: nextPacking.overflowIds.length,
        });
      } else if (step === 3) {
        await onSaveGameState({
          round2Order: nextOrder,
          round2AllFit: nextPacking.allFit,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetCurrentJar = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (step === 2) {
        await onSaveGameState({ round1Order: [], round1OverflowCount: 0 });
      } else if (step === 3) {
        await onSaveGameState({ round2Order: [], round2AllFit: false });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishRound1 = async () => {
    if (saving || gameState.round1Order.length < allItems.length) return;
    setSaving(true);
    try {
      const celKey = 'round1_done';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 3,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Πείραμα Γύρου 1 έτοιμο!',
          message:
            packing.overflowIds.length > 0
              ? 'Είδες στην πράξη τι γίνεται όταν τα μικρά γεμίζουν πρώτα τον χώρο. Τώρα δοκίμασε τον Γύρο 2 με άλλη σειρά!'
              : 'Μπράβο! Έβαλες ήδη τις μεγάλες πέτρες πρώτες. Δες και στον Γύρο 2 το μυστικό του βάζου.',
          xpEarned: XP_CONFIG.GAMES.jar_of_rocks.roundStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteGame = async () => {
    if (!rarestRock || saving) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const trimmedNote = closingNote.trim().slice(0, 200);
      await onSaveGameState({
        step: 4,
        rarestRock: rarestRock.slice(0, 40),
        closingNote: trimmedNote,
        celebrationsEarned: nextCelebrations,
      });

      const summaryLine = trimmedNote
        ? `Πέτρα που έμεινε τελευταία: «${rarestRock}» — ${trimmedNote}`
        : `Πέτρα που έμεινε τελευταία αυτή την εβδομάδα: «${rarestRock}»`;

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες το «Το βάζο με τις πέτρες»!',
        message:
          'Θυμήσου: τίποτα από όσα αγαπάς δεν χρειάζεται να λείπει — αρκεί οι μεγάλες πέτρες να μπαίνουν πρώτες.',
        xpEarned: alreadyEarned
          ? XP_CONFIG.STEP_COMPLETED
          : XP_CONFIG.GAMES.jar_of_rocks.milestoneXp,
        saveToLibrary: {
          gameId: 'jar_of_rocks',
          title: 'Το βάζο με τις πέτρες',
          subtitle: `Οι 4 πέτρες μου: ${activeRocks.join(' · ')}`,
          commitmentText: summaryLine,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRestartGame = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSaveGameState({
        step: 1,
        bigRocks: [],
        customRock: '',
        round1Order: [],
        round1OverflowCount: 0,
        round2Order: [],
        round2AllFit: false,
        rarestRock: '',
        closingNote: '',
      });
      setSelectedRocks([]);
      setCustomRockInput('');
      setRarestRock('');
      setClosingNote('');
    } finally {
      setSaving(false);
    }
  };

  const renderInteractiveJar = (roundNumber: 1 | 2) => {
    const insideItems = packing.insideIds
      .map((id) => itemById.get(id))
      .filter((x): x is JarPlayableItem => Boolean(x));
    const overflowItems = packing.overflowIds
      .map((id) => itemById.get(id))
      .filter((x): x is JarPlayableItem => Boolean(x));

    const fillPercent = Math.round((packing.usedCapacity / packing.maxCapacity) * 100);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Items Tray */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                {roundNumber === 1
                  ? 'Γύρος 1: Βάλε τα μέσα με όποια σειρά θες'
                  : 'Γύρος 2: Δοκίμασε ξανά με άλλη σειρά'}
              </h2>
              <p className="text-xs text-stone-600 mt-0.5">
                Σύρε κάθε κάρτα μέσα στο βάζο ή πάτησέ την για να πέσει μέσα.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-stone-500 tabular-nums">
              {currentRoundOrder.length}/{allItems.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-stone-600 pb-2 border-b border-stone-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-stone-800">
              <span className="w-5 h-4 rounded-md bg-bm-primary inline-block" />
              Πέτρα = πολύ μεγάλη
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-full bg-bm-secondary inline-block" />
              Βότσαλο = μεσαίο
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
              Άμμος = μικροσκοπική
            </span>
          </div>

          {remainingItems.length === 0 ? (
            <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 text-center space-y-2">
              <p className="text-sm font-bold text-stone-900">
                Έβαλες και τα {allItems.length} στοιχεία!
              </p>
              <p className="text-xs text-stone-600">
                {packing.overflowIds.length > 0
                  ? `${packing.overflowIds.length} μεγάλα κομμάτια δεν χώρεσαν μέσα και έμειναν έξω από το βάζο.`
                  : 'Όλα χώρεσαν όμορφα μέσα στο βάζο!'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {remainingItems.map((item) => {
                const meta = KIND_META[item.kind];
                const previewIcon =
                  item.kind === 'rock' ? (
                    <span className="w-7 h-5 rounded-lg bg-bm-primary border border-[#B43C2D] shrink-0 shadow-xs" />
                  ) : item.kind === 'pebble' ? (
                    <span className="w-4 h-3 rounded-full bg-bm-secondary border border-bm-secondary-dark shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400 border border-amber-500 shrink-0" />
                  );
                return (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDraggedItemId(item.id);
                      e.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragEnd={() => {
                      setDraggedItemId(null);
                      setIsOverJar(false);
                    }}
                    onClick={() => void handleDropItemIntoJar(item.id)}
                    className={`text-left p-3 rounded-2xl border transition-transform active:scale-[0.98] hover:-translate-y-0.5 cursor-pointer flex items-center justify-between gap-2.5 ${
                      item.kind === 'rock'
                        ? 'bg-bm-primary-soft border-[#F8B4AA]'
                        : item.kind === 'pebble'
                        ? 'bg-bm-secondary-soft border-bm-secondary-border'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {previewIcon}
                      <div className="min-w-0">
                        <span className="block text-[11px] font-bold opacity-80">
                          {meta.badge} ({meta.sizeLabel})
                        </span>
                        <span className="block text-xs sm:text-sm font-semibold text-stone-900 truncate">
                          {item.label}
                        </span>
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-stone-500 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={currentRoundOrder.length === 0 || saving}
              onClick={() => void handleUndoLastDrop()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Αναίρεση τελευταίου
            </button>
            <button
              type="button"
              disabled={currentRoundOrder.length === 0 || saving}
              onClick={() => void handleResetCurrentJar()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Άδειασμα βάζου
            </button>
          </div>
        </div>

        {/* Right: Animated Jar & Overflow Tray */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsOverJar(true);
            }}
            onDragLeave={() => setIsOverJar(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsOverJar(false);
              const id = e.dataTransfer.getData('text/plain') || draggedItemId;
              if (id) void handleDropItemIntoJar(id);
            }}
            className={`bg-white border-2 rounded-3xl p-5 sm:p-6 transition-colors ${
              isOverJar ? 'border-bm-secondary bg-bm-secondary-soft/40' : 'border-stone-200'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-stone-900">Το βάζο σου</span>
              <span className="text-xs font-mono font-semibold text-stone-500 tabular-nums">
                Γέμισμα: {fillPercent}%
              </span>
            </div>

            {/* Jar Visual Container (proportioned so rocks + pebbles + sand fill right up to the neck) */}
            <div className="mx-auto max-w-[330px]">
              {/* Jar Rim */}
              <div className="mx-auto w-2/3 h-4 bg-stone-200/80 border-2 border-stone-300 rounded-t-xl" />
              {/* Jar Body */}
              <div className="relative h-[272px] bg-gradient-to-b from-sky-50/40 via-white to-stone-50 border-3 border-stone-300 rounded-b-[2rem] rounded-t-lg p-2.5 flex flex-col-reverse justify-start overflow-hidden shadow-inner">
                {/* Physical volume level backdrop matching packing capacity */}
                {fillPercent > 0 && (
                  <div
                    style={{ height: `${Math.min(100, fillPercent)}%` }}
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-300 ${
                      overflowItems.length > 0
                        ? 'bg-gradient-to-t from-amber-200/55 via-amber-100/35 to-amber-50/15 border-t border-amber-300/60'
                        : 'bg-gradient-to-t from-stone-200/35 via-sky-50/20 to-transparent'
                    }`}
                  />
                )}

                {insideItems.length === 0 ? (
                  <div className="relative z-10 my-auto text-center px-4 py-10 text-xs text-stone-400">
                    Ρίξε εδώ τις Πέτρες, τα Βότσαλα και την Άμμο σου
                  </div>
                ) : (
                  <div className="relative z-10 flex flex-wrap-reverse items-end justify-center gap-1.5 content-start">
                    {insideItems.map((item) => {
                      const meta = KIND_META[item.kind];
                      const sizeClass =
                        item.kind === 'rock'
                          ? 'w-[47%] min-h-[68px] px-2.5 py-2 text-xs sm:text-[13px] font-bold rounded-[1.35rem] flex items-center justify-center text-center leading-tight shadow-md'
                          : item.kind === 'pebble'
                          ? 'min-h-[26px] px-2.5 py-1 text-[10.5px] font-semibold rounded-full shadow-xs'
                          : 'px-1.5 py-0.5 text-[9px] font-medium rounded-full leading-none opacity-95';

                      return (
                        <div
                          key={item.id}
                          className={`border transition-all duration-200 animate-[bounce_0.35s_ease-out_1] ${meta.stoneClass} ${sizeClass}`}
                        >
                          {item.kind === 'sand' ? `· ${item.label}` : item.label}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Overflow items outside the jar */}
            {overflowItems.length > 0 && (
              <div className="mt-4 bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-stone-800">
                  Έξω από το βάζο (δεν χωράνε από πάνω):
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {overflowItems.map((item) => (
                    <span
                      key={item.id}
                      className={`border font-bold ${KIND_META[item.kind].chipClass} ${
                        item.kind === 'rock'
                          ? 'px-4 py-3 rounded-2xl text-xs sm:text-sm'
                          : item.kind === 'pebble'
                          ? 'px-2.5 py-1 rounded-full text-[11px]'
                          : 'px-2 py-0.5 rounded-full text-[10px]'
                      }`}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Δεν πειράζει! Όταν τα μικρότερα μπαίνουν νωρίς, παίρνουν τη θέση στον πάτο και οι πέτρες μένουν απ’ έξω.
                </p>
              </div>
            )}

            {/* Round 1 Proceed */}
            {roundNumber === 1 && currentRoundOrder.length === allItems.length && (
              <div className="mt-4 pt-4 border-t border-stone-100 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleFinishRound1()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Πάμε στον Γύρο 2
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Round 2 Reveal & Proceed */}
            {roundNumber === 2 && currentRoundOrder.length === allItems.length && (
              <div className="mt-4 pt-4 border-t border-stone-100 space-y-4">
                {packing.allFit ? (
                  <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4 space-y-1.5">
                    <p className="text-sm font-bold text-bm-secondary-dark">
                      Η άμμος χωράει πάντα, όταν μπαίνει τελευταία. Δεν χρειάζεται να τη διώξεις.
                    </p>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Το scrolling, το group chat ή μια βόλτα χωρίς σχέδιο δεν είναι απαγορευμένα — απλώς χωράνε τέλεια όταν μπουν μετά από όσα μετρούν πιο πολύ για σένα.
                    </p>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      Κάποια στοιχεία έμειναν ακόμα έξω!
                    </p>
                    <p className="text-xs text-amber-800">
                      Δοκίμασε να αδειάσεις το βάζο και να βάλεις πρώτα και τις 4 Πέτρες, μετά τα Βότσαλα και τελευταία την Άμμο.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!packing.allFit && (
                    <button
                      type="button"
                      onClick={() => void handleResetCurrentJar()}
                      className="text-xs font-semibold text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      Δοκίμασε άλλη σειρά
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onSaveGameState({ step: 4 })}
                    className="ml-auto inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                  >
                    Συνέχεια στο κλείσιμο
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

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

          <span className="text-xs font-medium text-stone-500">
            Προτεραιότητες · Παιχνίδι Α
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Το βάζο με τις πέτρες
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 4 πέτρες μου' },
            { num: 2, label: '2. Γύρος 1' },
            { num: 3, label: '3. Γύρος 2' },
            { num: 4, label: '4. Κλείσιμο' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && gameState.bigRocks.length === 4) ||
              (item.num === 3 && gameState.round1Order.length > 0) ||
              (item.num === 4 && (gameState.round2Order.length > 0 || step === 4));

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

      {/* STEP 1: PICK 4 BIG ROCKS */}
      {step === 1 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <p className="text-xs font-bold text-bm-primary mb-1">
              Βήμα 1 από 4 · Επιλογή {selectedRocks.length}/4
            </p>
            <h2 className="text-xl font-bold text-stone-900 mb-1">
              Ποιες είναι οι 4 μεγάλες πέτρες σου;
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Διάλεξε 4 πράγματα που έχουν τη μεγαλύτερη σημασία για τη ζωή και τη βδομάδα σου. Τα αποθηκεύουμε ιδιωτικά και θα τα ξαναδείς και σε επόμενο παιχνίδι.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PRESET_BIG_ROCKS.map((rock) => {
              const selected = selectedRocks.includes(rock);
              return (
                <button
                  key={rock}
                  type="button"
                  onClick={() => toggleRockChoice(rock)}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300 text-stone-800'
                  }`}
                >
                  <span className="text-sm font-semibold">{rock}</span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-bm-secondary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom 1 rock input (max 40 chars) */}
          <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-2">
            <label
              htmlFor="custom-big-rock"
              className="block text-xs font-semibold text-stone-800"
            >
              Θέλεις να προσθέσεις 1 δική σου μεγάλη πέτρα; (προαιρετικό, έως 40 χαρακτήρες)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="custom-big-rock"
                type="text"
                maxLength={40}
                value={customRockInput}
                onChange={(e) => setCustomRockInput(e.target.value.slice(0, 40))}
                placeholder="Π.χ. Μουσική, Ο σκύλος μου, Σχεδιασμός..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
              />
              <button
                type="button"
                disabled={!customRockInput.trim()}
                onClick={handleAddCustomRock}
                className="px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Προσθήκη στις 4
              </button>
            </div>
            {selectedRocks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {selectedRocks.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRockChoice(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-bm-secondary text-xs font-semibold text-stone-900 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 text-bm-secondary" />
                    <span>{r}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={selectedRocks.length !== 4 || saving}
              onClick={() => void handleConfirmRocks()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
            >
              Αποθήκευση 4 πετρών & Πάμε στο βάζο
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 & 3: INTERACTIVE JAR ROUNDS */}
      {step === 2 && renderInteractiveJar(1)}
      {step === 3 && renderInteractiveJar(2)}

      {/* STEP 4: CLOSING */}
      {step === 4 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto space-y-6">
          <div>
            <p className="text-xs font-bold text-bm-secondary mb-1">
              Κλείσιμο · Μόνο για εσένα
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Ποια από τις 4 πέτρες σου έχει μπει πιο συχνά τελευταία αυτή την εβδομάδα;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Χωρίς κριτική — απλώς παρατήρησε ποια από τις μεγάλες σου πέτρες έμεινε πίσω τις τελευταίες μέρες.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeRocks.map((rock) => {
              const selected = rarestRock === rock;
              return (
                <button
                  key={rock}
                  type="button"
                  onClick={() => setRarestRock(rock)}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft text-stone-900'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300 text-stone-800'
                  }`}
                >
                  <span className="text-sm font-bold">{rock}</span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-bm-secondary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="jar-closing-note"
              className="block text-xs font-semibold text-stone-700"
            >
              Μια μικρή ιδιωτική σκέψη (προαιρετικό, έως 200 χαρακτήρες)
            </label>
            <textarea
              id="jar-closing-note"
              rows={2}
              maxLength={200}
              value={closingNote}
              onChange={(e) => setClosingNote(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Αυτή την εβδομάδα άφησα τον ύπνο για πιο αργά — θέλω να του δώσω χώρο..."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {closingNote.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => void handleRestartGame()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Παίξε ξανά από την αρχή
            </button>

            <button
              type="button"
              disabled={!rarestRock || saving}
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
