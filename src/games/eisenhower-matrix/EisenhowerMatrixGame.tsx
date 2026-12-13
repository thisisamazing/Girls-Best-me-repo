import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  EisenhowerMatrixState,
  EisenhowerPlacement,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  EISENHOWER_BOXES,
  EISENHOWER_CARDS,
  EISENHOWER_REASONS,
} from './data';

interface EisenhowerMatrixGameProps {
  gameState: EisenhowerMatrixState;
  onSaveGameState: (patch: Partial<EisenhowerMatrixState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

export const EisenhowerMatrixGame: React.FC<EisenhowerMatrixGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const placements = gameState.placements || [];

  const placedIds = useMemo(
    () => new Set(placements.map((p) => p.cardId)),
    [placements]
  );

  const nextCard = useMemo(
    () => EISENHOWER_CARDS.find((c) => !placedIds.has(c.id)) || null,
    [placedIds]
  );

  const [fallY, setFallY] = useState(0); // 0..100 % inside chute
  const [speedLevel, setSpeedLevel] = useState(2); // 1..5
  const [paused, setPaused] = useState(false);
  const [hoverBox, setHoverBox] = useState<number | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<number | null>(null);

  // Brief "Γιατί εδώ;" prompt right after placing a card
  const [pendingPlacement, setPendingPlacement] = useState<{
    cardId: number;
    box: number;
    reason: string;
    dependsNote: string;
  } | null>(null);

  const [desiredBox, setDesiredBox] = useState<number>(gameState.desiredBox || 0);
  const [closingNote, setClosingNote] = useState<string>(gameState.closingNote || '');
  const [saving, setSaving] = useState(false);

  // Gentle falling loop during step 1 when a card is active and no modal/pause is open
  useEffect(() => {
    if (step !== 1 || paused || pendingPlacement || !nextCard) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallY(35);
      return;
    }

    const timer = window.setInterval(() => {
      setFallY((prev) => {
        if (prev >= 82) return 82; // Rest gently at bottom — never game over!
        const delta = 0.7 * speedLevel;
        return Math.min(82, prev + delta);
      });
    }, 80);

    return () => window.clearInterval(timer);
  }, [step, paused, pendingPlacement, nextCard, speedLevel]);

  // Reset fall position whenever nextCard changes
  useEffect(() => {
    setFallY(8);
  }, [nextCard?.id]);

  const handleSelectBoxForCard = (boxId: number) => {
    if (!nextCard || pendingPlacement || saving) return;
    setPendingPlacement({
      cardId: nextCard.id,
      box: boxId,
      reason: '',
      dependsNote: '',
    });
  };

  const handleConfirmPlacement = async () => {
    if (!pendingPlacement || saving) return;
    setSaving(true);
    try {
      const cleanEntry: EisenhowerPlacement = {
        cardId: pendingPlacement.cardId,
        box: pendingPlacement.box,
        reason: (pendingPlacement.reason || EISENHOWER_REASONS[0]).slice(0, 60),
        dependsNote:
          pendingPlacement.reason === 'Εξαρτάται'
            ? pendingPlacement.dependsNote.trim().slice(0, 150)
            : '',
      };

      const nextPlacements = [
        ...placements.filter((p) => p.cardId !== cleanEntry.cardId),
        cleanEntry,
      ];

      const isHalfway = nextPlacements.length === 10;
      const isAllDone = nextPlacements.length === EISENHOWER_CARDS.length;

      let nextCelebrations = [...gameState.celebrationsEarned];
      let triggerPayload: CelebrationPayload | null = null;

      if (isHalfway && !nextCelebrations.includes('halfway_10')) {
        nextCelebrations.push('halfway_10');
        triggerPayload = {
          level: 'small',
          title: 'Στα μισά της διαδρομής (10/20)!',
          message:
            'Έβαλες ήδη 10 κάρτες στα κουτιά τους. Παρατηρείς καθαρά πώς ξεχωρίζεις το επείγον από το σημαντικό.',
          xpEarned: XP_CONFIG.GAMES.eisenhower_matrix.halfwayStepXp,
        };
      } else if (isAllDone && !nextCelebrations.includes('all_20_sorted')) {
        nextCelebrations.push('all_20_sorted');
        triggerPayload = {
          level: 'medium',
          title: 'Ταξινόμησες και τις 20 κάρτες!',
          message:
            'Δεν υπήρχαν «σωστές» απαντήσεις — μόνο η δική σου ματιά στον χρόνο σου. Πάμε να δούμε τη σύνοψή σου!',
          xpEarned: XP_CONFIG.GAMES.eisenhower_matrix.sortedAllXp,
        };
      }

      await onSaveGameState({
        step: isAllDone ? 2 : 1,
        placements: nextPlacements,
        celebrationsEarned: nextCelebrations,
      });

      setPendingPlacement(null);

      if (triggerPayload) {
        await onTriggerCelebration(triggerPayload);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishSummary = async () => {
    if (!desiredBox || saving) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const trimmedNote = closingNote.trim().slice(0, 200);
      const chosenBoxObj = EISENHOWER_BOXES.find((b) => b.id === desiredBox);

      await onSaveGameState({
        step: 3,
        desiredBox,
        closingNote: trimmedNote,
        celebrationsEarned: nextCelebrations,
      });

      const summaryLine = trimmedNote
        ? `Θέλω περισσότερα στο «${chosenBoxObj?.title || ''}»: ${trimmedNote}`
        : `Θέλω περισσότερο χώρο στο κουτί: «${chosenBoxObj?.title || ''}»`;

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες τη «Μήτρα Επείγοντος / Σημαντικού»!',
        message:
          'Τώρα έχεις μια καθαρή εικόνα για το τι σου παίρνει χρόνο και τι θέλεις να χωρέσεις περισσότερο. Η κάρτα σου αποθηκεύτηκε στη Βιβλιοθήκη!',
        xpEarned: alreadyEarned
          ? XP_CONFIG.STEP_COMPLETED
          : XP_CONFIG.GAMES.eisenhower_matrix.milestoneXp,
        saveToLibrary: {
          gameId: 'eisenhower_matrix',
          title: 'Μήτρα Επείγοντος / Σημαντικού',
          subtitle: `20 κάρτες ταξινομημένες · Στόχος: ${chosenBoxObj?.title || ''}`,
          commitmentText: summaryLine,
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
        placements: [],
        desiredBox: 0,
        closingNote: '',
      });
      setPendingPlacement(null);
      setDesiredBox(0);
      setClosingNote('');
      setPaused(false);
    } finally {
      setSaving(false);
    }
  };

  const activeCardDef = pendingPlacement
    ? EISENHOWER_CARDS.find((c) => c.id === pendingPlacement.cardId)
    : nextCard;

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
            Προτεραιότητες · Παιχνίδι Β · {placements.length}/{EISENHOWER_CARDS.length} κάρτες
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Μήτρα Επείγοντος / Σημαντικού
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Ταξινόμηση (20 κάρτες)' },
            { num: 2, label: '2. Σύνοψη & Σκέψη' },
          ].map((item) => {
            const active = step === item.num || (step === 3 && item.num === 2);
            const canClick =
              item.num === 1 || placements.length === EISENHOWER_CARDS.length;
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

      {/* STEP 1: TETRIS-STYLE FALLING CARD SORT */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Falling Chute + Speed & Pause Controls */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer"
              >
                {paused ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Συνέχεια
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Παύση
                  </>
                )}
              </button>

              <div className="flex items-center gap-2.5 flex-1 justify-end max-w-[220px]">
                <label
                  htmlFor="eisenhower-speed"
                  className="text-xs font-semibold text-stone-600 whitespace-nowrap"
                >
                  Ταχύτητα: {speedLevel}
                </label>
                <input
                  id="eisenhower-speed"
                  type="range"
                  min={1}
                  max={5}
                  value={speedLevel}
                  onChange={(e) => setSpeedLevel(Number(e.target.value))}
                  className="w-24 accent-bm-primary cursor-pointer"
                />
              </div>
            </div>

            {/* Falling Stage */}
            <div className="relative h-[300px] bg-gradient-to-b from-bm-canvas to-stone-100/80 border border-stone-200 rounded-2xl overflow-hidden px-4">
              {nextCard && !pendingPlacement ? (
                <div
                  style={{ top: `${fallY}%` }}
                  draggable
                  onDragStart={(e) => {
                    setDraggingCardId(nextCard.id);
                    e.dataTransfer.setData('text/plain', String(nextCard.id));
                  }}
                  onDragEnd={() => {
                    setDraggingCardId(null);
                    setHoverBox(null);
                  }}
                  className="absolute inset-x-4 -translate-y-1/2 bg-white border-2 border-bm-primary rounded-2xl p-4 shadow-md cursor-grab active:cursor-grabbing select-none transition-[top] duration-75"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-bm-primary mb-1">
                    <span>Κάρτα {placements.length + 1} από 20</span>
                    {nextCard.ambiguous && (
                      <span className="text-bm-secondary">Πολύπλευρο</span>
                    )}
                  </div>
                  <p className="text-base font-bold text-stone-900 leading-snug">
                    {nextCard.text}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-1.5">
                    {fallY >= 80
                      ? 'Περιμένει ήρεμα — σύρε την ή πάτησε ένα από τα 4 κουτιά!'
                      : 'Σύρε την σε ένα κουτί ή πάτησε το κουτί δεξιά.'}
                  </p>
                </div>
              ) : pendingPlacement && activeCardDef ? (
                /* Brief "Γιατί εδώ;" overlay */
                <div className="h-full flex flex-col justify-center py-2 overflow-y-auto space-y-3">
                  <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-xs">
                    <div>
                      <p className="text-xs font-bold text-bm-secondary">
                        Γιατί εδώ;
                      </p>
                      <p className="text-sm font-bold text-stone-900 mt-0.5">
                        {activeCardDef.text}
                      </p>
                      {activeCardDef.ambiguous && (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5">
                          Εξαρτάται από εσένα και από την περίσταση.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {[...EISENHOWER_REASONS, 'Εξαρτάται'].map((reason) => {
                        const selected = pendingPlacement.reason === reason;
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() =>
                              setPendingPlacement((prev) =>
                                prev ? { ...prev, reason } : prev
                              )
                            }
                            className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'border-stone-900 bg-stone-900 text-white'
                                : 'border-stone-200 bg-bm-canvas text-stone-800 hover:border-stone-400'
                            }`}
                          >
                            {reason}
                          </button>
                        );
                      })}
                    </div>

                    {pendingPlacement.reason === 'Εξαρτάται' && (
                      <input
                        type="text"
                        maxLength={150}
                        value={pendingPlacement.dependsNote}
                        onChange={(e) =>
                          setPendingPlacement((prev) =>
                            prev
                              ? { ...prev, dependsNote: e.target.value.slice(0, 150) }
                              : prev
                          )
                        }
                        placeholder="Από τι εξαρτάται; (προαιρετικό, έως 150 χαρ.)"
                        className="w-full px-3 py-2 rounded-xl bg-bm-canvas border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
                      />
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPendingPlacement(null)}
                        className="text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
                      >
                        Αλλαγή κουτιού
                      </button>
                      <button
                        type="button"
                        disabled={!pendingPlacement.reason || saving}
                        onClick={() => void handleConfirmPlacement()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bm-primary text-white text-xs font-semibold hover:bg-bm-primary-hover disabled:opacity-40 cursor-pointer"
                      >
                        Επόμενη κάρτα
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                  <p className="text-base font-bold text-stone-900">
                    Έτοιμη! Ταξινόμησες και τις 20 κάρτες!
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSaveGameState({ step: 2 })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-secondary text-white text-sm font-semibold cursor-pointer"
                  >
                    Δες τη σύνοψη
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: 4 Matrix Drop Boxes */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {EISENHOWER_BOXES.map((box) => {
              const count = placements.filter((p) => p.box === box.id).length;
              const isHover = hoverBox === box.id;
              return (
                <button
                  key={box.id}
                  type="button"
                  disabled={!nextCard || Boolean(pendingPlacement)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setHoverBox(box.id);
                  }}
                  onDragLeave={() => setHoverBox(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setHoverBox(null);
                    if (draggingCardId || nextCard) {
                      handleSelectBoxForCard(box.id);
                    }
                  }}
                  onClick={() => handleSelectBoxForCard(box.id)}
                  className={`text-left p-5 rounded-3xl border-2 transition-all min-h-[146px] flex flex-col justify-between cursor-pointer disabled:cursor-default ${
                    isHover
                      ? 'border-bm-secondary bg-bm-secondary-soft scale-[1.01]'
                      : `${box.cardClass} hover:border-stone-400`
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${box.badgeClass}`}
                      >
                        {box.shortTitle}
                      </span>
                      <span className="text-xs font-mono font-semibold text-stone-600 tabular-nums">
                        {count} κάρτες
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-stone-900">
                      {box.title}
                    </h3>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed mt-2">
                    {box.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 2 & 3: SUMMARY + REFLECTION */}
      {step >= 2 && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="text-xl font-bold text-stone-900 mb-1">
                Πώς μοίρασες τις 20 κάρτες σου
              </h2>
              <p className="text-sm text-stone-600">
                Μια ιδέα από τον Stephen Covey (όχι κανόνας!): το Κουτί 2 («Σημαντικό, όχι επείγον») μεγαλώνει όταν οργανώνουμε λίγο από πριν, πριν γίνουν όλα επείγοντα.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {EISENHOWER_BOXES.map((box) => {
                const boxItems = placements.filter((p) => p.box === box.id);
                return (
                  <div
                    key={box.id}
                    className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-stone-900">
                        {box.shortTitle}: {box.title}
                      </h3>
                      <span className="text-xs font-mono font-bold text-bm-secondary tabular-nums">
                        {boxItems.length}
                      </span>
                    </div>
                    {boxItems.length === 0 ? (
                      <p className="text-xs text-stone-400">Καμία κάρτα εδώ.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {boxItems.map((item) => {
                          const def = EISENHOWER_CARDS.find(
                            (c) => c.id === item.cardId
                          );
                          return (
                            <li
                              key={item.cardId}
                              className="bg-white border border-stone-200/80 rounded-xl px-3 py-2 text-xs text-stone-800"
                            >
                              <span className="font-semibold">{def?.text}</span>
                              {item.dependsNote && (
                                <span className="block text-[11px] text-amber-800 mt-0.5">
                                  Εξαρτάται: {item.dependsNote}
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Reflection question */}
            <div className="pt-4 border-t border-stone-100 space-y-4">
              <h3 className="text-lg font-bold text-stone-900">
                Ποιο κουτί θα ήθελες να έχει περισσότερα;
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EISENHOWER_BOXES.map((box) => {
                  const selected = desiredBox === box.id;
                  return (
                    <button
                      key={box.id}
                      type="button"
                      onClick={() => setDesiredBox(box.id)}
                      className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-bm-secondary bg-bm-secondary-soft'
                          : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                      }`}
                    >
                      <span className="text-sm font-bold text-stone-900">
                        {box.shortTitle}: {box.title}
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
                  htmlFor="eisenhower-closing-note"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Ιδιωτική σημείωση (προαιρετικό, έως 200 χαρακτήρες)
                </label>
                <textarea
                  id="eisenhower-closing-note"
                  rows={2}
                  maxLength={200}
                  value={closingNote}
                  onChange={(e) => setClosingNote(e.target.value.slice(0, 200))}
                  placeholder="Π.χ. Θέλω να βάζω στο ημερολόγιο το διάβασμα νωρίτερα για να μένει χώρος για φίλες..."
                  className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                />
                <p className="text-[11px] text-stone-500 text-right tabular-nums">
                  {closingNote.length}/200
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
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
                  disabled={!desiredBox || saving}
                  onClick={() => void handleFinishSummary()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Αποθήκευση & Μεγάλος Εορτασμός
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
