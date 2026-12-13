import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Hand,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  CelebrationPayload,
  CircleZone,
  ThreeCirclesPlacement,
  ThreeCirclesState,
} from '../../types';
import {
  CIRCLE_ZONE_META,
  DEPENDS_NOTE,
  ENERGY_POWER_LINE,
  WORRY_CARDS,
} from './data';

interface ThreeCirclesGameProps {
  gameState: ThreeCirclesState;
  onSaveGameState: (patch: Partial<ThreeCirclesState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const ZONE_ORDER: CircleZone[] = ['control', 'influence', 'concern'];

export const ThreeCirclesGame: React.FC<ThreeCirclesGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [dragCardId, setDragCardId] = useState<number | null>(null);
  const [lastDependsCardText, setLastDependsCardText] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [pickedConcernId, setPickedConcernId] = useState<number>(
    gameState.pickedConcernCardId || 0
  );
  const [smallStepNote, setSmallStepNote] = useState<string>(
    gameState.smallStepNote || ''
  );

  const placementMap = useMemo(() => {
    const map = new Map<number, CircleZone>();
    for (const p of gameState.placements) {
      map.set(p.cardId, p.zone);
    }
    return map;
  }, [gameState.placements]);

  const unplacedCards = useMemo(
    () => WORRY_CARDS.filter((c) => !placementMap.has(c.id)),
    [placementMap]
  );

  const activeCardId = useMemo(() => {
    if (selectedCardId !== null) return selectedCardId;
    return unplacedCards[0]?.id ?? null;
  }, [selectedCardId, unplacedCards]);

  const activeCard = useMemo(
    () => WORRY_CARDS.find((c) => c.id === activeCardId) || null,
    [activeCardId]
  );

  const counts = useMemo(() => {
    const c = { control: 0, influence: 0, concern: 0 };
    for (const p of gameState.placements) {
      if (p.zone === 'control') c.control += 1;
      else if (p.zone === 'influence') c.influence += 1;
      else c.concern += 1;
    }
    return c;
  }, [gameState.placements]);

  const concernCards = useMemo(() => {
    const inConcern = gameState.placements
      .filter((p) => p.zone === 'concern')
      .map((p) => WORRY_CARDS.find((w) => w.id === p.cardId))
      .filter((w): w is (typeof WORRY_CARDS)[number] => Boolean(w));
    return inConcern.length > 0 ? inConcern : WORRY_CARDS.slice(0, 6);
  }, [gameState.placements]);

  const hasPlacedConcernCards = counts.concern > 0;
  const allPlaced = gameState.placements.length >= WORRY_CARDS.length;

  const handlePlaceCard = async (cardId: number, zone: CircleZone) => {
    if (saving) return;
    setSaving(true);
    try {
      const card = WORRY_CARDS.find((c) => c.id === cardId);
      setLastDependsCardText(card?.ambiguous ? `${card.text} — ${DEPENDS_NOTE}` : '');

      const filtered = gameState.placements.filter((p) => p.cardId !== cardId);
      const nextPlacements: ThreeCirclesPlacement[] = [...filtered, { cardId, zone }];
      const nextCelebrations = [...gameState.celebrationsEarned];

      let awardPayload: CelebrationPayload | null = null;
      if (
        nextPlacements.length >= 10 &&
        !nextCelebrations.includes('halfway_10')
      ) {
        nextCelebrations.push('halfway_10');
        awardPayload = {
          level: 'small',
          title: 'Μισός δρόμος στους 3 κύκλους!',
          message:
            'Έβαλες ήδη 10 κάρτες στη θέση που ταιριάζει σε σένα. Συνέχισε με τον δικό σου ρυθμό.',
          xpEarned: XP_CONFIG.GAMES.three_circles.stepXp,
          gameId: 'three_circles',
        };
      } else if (
        nextPlacements.length >= WORRY_CARDS.length &&
        !nextCelebrations.includes('sorted_20')
      ) {
        nextCelebrations.push('sorted_20');
        awardPayload = {
          level: 'medium',
          title: 'Όλες οι κάρτες μπήκαν στους κύκλους!',
          message: ENERGY_POWER_LINE,
          xpEarned: XP_CONFIG.GAMES.three_circles.finishedXp,
          gameId: 'three_circles',
        };
      }

      await onSaveGameState({
        placements: nextPlacements,
        celebrationsEarned: nextCelebrations,
      });

      setSelectedCardId(null);
      setDragCardId(null);

      if (awardPayload) {
        await onTriggerCelebration(awardPayload);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoToStep2 = async () => {
    if (!allPlaced || saving) return;
    const defaultPick =
      pickedConcernId && concernCards.some((c) => c.id === pickedConcernId)
        ? pickedConcernId
        : concernCards[0]?.id || 0;
    setPickedConcernId(defaultPick);
    await onSaveGameState({ step: 2, pickedConcernCardId: defaultPick });
  };

  const handleSubmitStep2 = async () => {
    if (saving || !pickedConcernId) return;
    setSaving(true);
    try {
      const nextCelebrations = [...gameState.celebrationsEarned];
      const shouldCelebrate = !nextCelebrations.includes('small_step');
      if (shouldCelebrate) nextCelebrations.push('small_step');

      await onSaveGameState({
        step: 3,
        pickedConcernCardId: pickedConcernId,
        smallStepNote: smallStepNote.trim().slice(0, 200),
        celebrationsEarned: nextCelebrations,
      });

      if (shouldCelebrate) {
        await onTriggerCelebration({
          level: 'small',
          title: 'Ένα μικρό βήμα!',
          message:
            'Έδωσες προσοχή σε ό,τι μπορείς εσύ να αγγίξεις. Αυτό αλλάζει το πώς νιώθεις.',
          xpEarned: XP_CONFIG.GAMES.three_circles.stepXp,
          gameId: 'three_circles',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishMilestone = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const pickedCard = WORRY_CARDS.find((c) => c.id === (pickedConcernId || gameState.pickedConcernCardId));
      const nextCelebrations = [...gameState.celebrationsEarned];
      const firstBig = !nextCelebrations.includes('big_milestone');
      if (firstBig) nextCelebrations.push('big_milestone');

      await onSaveGameState({
        step: 3,
        celebrationsEarned: nextCelebrations,
      });

      const summaryLine = pickedCard
        ? `Ελέγχω: ${counts.control} · Επηρεάζω: ${counts.influence} · Απασχολεί: ${counts.concern}. Μικρό βήμα για «${pickedCard.text}»: ${smallStepNote.trim() || 'Κρατάω την ενέργειά μου εκεί που έχω δύναμη.'}`
        : `Ελέγχω: ${counts.control} · Επηρεάζω: ${counts.influence} · Απασχολεί: ${counts.concern}. ${ENERGY_POWER_LINE}`;

      await onTriggerCelebration({
        level: 'big',
        title: 'Οι Τρεις Κύκλοι σου ολοκληρώθηκαν!',
        message: ENERGY_POWER_LINE,
        xpEarned: firstBig ? XP_CONFIG.GAMES.three_circles.milestoneXp : 0,
        gameId: 'three_circles',
        saveToLibrary: {
          gameId: 'three_circles',
          title: 'Τρεις κύκλοι: Πού πάει η ενέργειά μου',
          subtitle: ENERGY_POWER_LINE,
          commitmentText: summaryLine.slice(0, 500),
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetGame = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setSelectedCardId(null);
      setPickedConcernId(0);
      setSmallStepNote('');
      setLastDependsCardText('');
      await onSaveGameState({
        step: 1,
        placements: [],
        pickedConcernCardId: 0,
        smallStepNote: '',
      });
    } finally {
      setSaving(false);
    }
  };

  const cardsInZone = (zone: CircleZone) =>
    gameState.placements
      .filter((p) => p.zone === zone)
      .map((p) => WORRY_CARDS.find((w) => w.id === p.cardId))
      .filter((w): w is (typeof WORRY_CARDS)[number] => Boolean(w));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <button
            type="button"
            onClick={onExitToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Πίσω στα παιχνίδια
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
            Τρεις κύκλοι
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Ξεχώρισε τι ελέγχεις, τι μπορείς να επηρεάσεις και τι απλώς σε απασχολεί — χωρίς σωστό και λάθος.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((stepNum) => (
            <button
              key={stepNum}
              type="button"
              onClick={() => {
                if (stepNum === 1) void onSaveGameState({ step: 1 });
                else if (stepNum === 2 && allPlaced) void handleGoToStep2();
                else if (stepNum === 3 && allPlaced && gameState.pickedConcernCardId > 0) {
                  void onSaveGameState({ step: 3 });
                }
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                gameState.step === stepNum
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              Βήμα {stepNum}/3
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: SORT 20 CARDS INTO 3 CONCENTRIC CIRCLES */}
      {gameState.step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Current Card & Unplaced Deck */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-stone-500 mb-3">
                <span className="font-semibold text-bm-secondary">
                  Κάρτες: {gameState.placements.length}/{WORRY_CARDS.length}
                </span>
                <span>Σύρε ή πάτησε κύκλο</span>
              </div>

              {activeCard ? (
                <div
                  draggable
                  onDragStart={() => setDragCardId(activeCard.id)}
                  onDragEnd={() => setDragCardId(null)}
                  className="bg-bm-canvas border-2 border-stone-900 rounded-2xl p-5 cursor-grab active:cursor-grabbing select-none"
                >
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-stone-500 mb-2">
                    <Hand className="w-3.5 h-3.5 text-bm-primary" />
                    <span>
                      {selectedCardId !== null
                        ? `Επιλεγμένη κάρτα #${activeCard.id}`
                        : `Επόμενη κάρτα (#${activeCard.id})`}
                    </span>
                  </div>
                  <p className="text-lg font-bold text-stone-900 leading-snug">
                    {activeCard.text}
                  </p>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {ZONE_ORDER.map((zone) => {
                      const meta = CIRCLE_ZONE_META[zone];
                      return (
                        <button
                          key={zone}
                          type="button"
                          disabled={saving}
                          onClick={() => void handlePlaceCard(activeCard.id, zone)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${meta.ringBg} ${meta.ringBorder} text-stone-900 hover:opacity-90`}
                        >
                          {meta.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-bm-secondary-dark">
                    <CheckCircle2 className="w-5 h-5" />
                    Όλες οι 20 κάρτες μπήκαν στους κύκλους!
                  </div>
                  <p className="text-sm font-semibold text-stone-900">
                    «{ENERGY_POWER_LINE}»
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    {ZONE_ORDER.map((z) => (
                      <div
                        key={z}
                        className="bg-white border border-stone-200 rounded-xl p-2"
                      >
                        <div className="text-lg font-bold text-stone-900 tabular-nums">
                          {counts[z]}
                        </div>
                        <div className="text-[11px] text-stone-600 leading-tight">
                          {CIRCLE_ZONE_META[z].title}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-stone-600">
                    Αν θέλεις να μετακινήσεις κάποια κάρτα, πάτησέ την μέσα στον κύκλο της.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleGoToStep2()}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                  >
                    Συνέχεια στο Βήμα 2
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {lastDependsCardText && (
                <div className="mt-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-3.5 text-xs text-stone-800">
                  <span className="font-bold text-[#B45309]">Σημείωση: </span>
                  {lastDependsCardText}
                </div>
              )}
            </div>

            {unplacedCards.length > 1 && (
              <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-xs">
                <p className="text-xs font-bold text-stone-500 uppercase tracking-wide mb-3">
                  Υπόλοιπες κάρτες ({unplacedCards.length})
                </p>
                <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1">
                  {unplacedCards.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      draggable
                      onDragStart={() => setDragCardId(c.id)}
                      onDragEnd={() => setDragCardId(null)}
                      onClick={() => setSelectedCardId(c.id)}
                      className={`text-left px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        activeCard?.id === c.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-bm-canvas text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {c.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: 3 Concentric Circles Canvas */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-stone-900">
                Οι 3 ομόκεντροι κύκλοι σου
              </h2>
              <span className="text-xs text-stone-500">
                Πάτησε σε κύκλο για να βάλεις την κάρτα
              </span>
            </div>

            {/* Concentric Target Rings (Outer = Concern, Middle = Influence, Inner = Control) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragCardId !== null) void handlePlaceCard(dragCardId, 'concern');
              }}
              onClick={() => {
                if (activeCard) void handlePlaceCard(activeCard.id, 'concern');
              }}
              className="rounded-3xl border-2 border-bm-primary/60 bg-bm-primary-soft p-4 sm:p-5 transition-colors cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-bm-primary text-white text-xs font-bold">
                    3. {CIRCLE_ZONE_META.concern.title} ({counts.concern})
                  </span>
                  <p className="text-xs text-stone-600 mt-1">
                    {CIRCLE_ZONE_META.concern.shortHint}
                  </p>
                </div>
              </div>

              {cardsInZone('concern').length > 0 && (
                <div
                  className="flex flex-wrap gap-1.5 mb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {cardsInZone('concern').map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSelectedCardId(card.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                        activeCard?.id === card.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-800 border-bm-primary/30 hover:border-bm-primary'
                      }`}
                    >
                      {card.text}
                    </button>
                  ))}
                </div>
              )}

              {/* Middle Ring: Influence */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragCardId !== null) void handlePlaceCard(dragCardId, 'influence');
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeCard) void handlePlaceCard(activeCard.id, 'influence');
                }}
                className="rounded-3xl border-2 border-[#D97706]/70 bg-[#FFFBEB] p-4 sm:p-5 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D97706] text-white text-xs font-bold">
                      2. {CIRCLE_ZONE_META.influence.title} ({counts.influence})
                    </span>
                    <p className="text-xs text-stone-600 mt-1">
                      {CIRCLE_ZONE_META.influence.shortHint}
                    </p>
                  </div>
                </div>

                {cardsInZone('influence').length > 0 && (
                  <div
                    className="flex flex-wrap gap-1.5 mb-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {cardsInZone('influence').map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setSelectedCardId(card.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                          activeCard?.id === card.id
                            ? 'bg-stone-900 text-white border-stone-900'
                            : 'bg-white text-stone-800 border-[#D97706]/30 hover:border-[#D97706]'
                        }`}
                      >
                        {card.text}
                      </button>
                    ))}
                  </div>
                )}

                {/* Inner Ring: Control */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragCardId !== null) void handlePlaceCard(dragCardId, 'control');
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeCard) void handlePlaceCard(activeCard.id, 'control');
                  }}
                  className="rounded-3xl border-2 border-bm-secondary bg-bm-secondary-soft p-4 sm:p-5 transition-colors cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-bm-secondary text-white text-xs font-bold">
                        1. {CIRCLE_ZONE_META.control.title} ({counts.control})
                      </span>
                      <p className="text-xs text-stone-600 mt-1">
                        {CIRCLE_ZONE_META.control.shortHint}
                      </p>
                    </div>
                  </div>

                  {cardsInZone('control').length > 0 ? (
                    <div
                      className="flex flex-wrap gap-1.5 mt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {cardsInZone('control').map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setSelectedCardId(card.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                            activeCard?.id === card.id
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-white text-stone-800 border-bm-secondary/30 hover:border-bm-secondary'
                          }`}
                        >
                          {card.text}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500 mt-2">
                      Πάτησε ή άφησε εδώ όσα εξαρτώνται καθαρά από εσένα.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: ONE STEP */}
      {gameState.step === 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 max-w-3xl mx-auto">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary mb-1">
              Βήμα 2 · Ένα μικρό βήμα
            </p>
            <h2 className="text-2xl font-bold text-stone-900">
              {hasPlacedConcernCards
                ? 'Διάλεξε 1 κάρτα από το «Απλά με απασχολεί»'
                : 'Διάλεξε 1 κάρτα για να τη δεις πιο κοντά'}
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              «{ENERGY_POWER_LINE}»
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {concernCards.map((c) => {
              const selected = pickedConcernId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPickedConcernId(c.id)}
                  className={`text-left p-3.5 rounded-2xl border text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-bm-primary-soft border-bm-primary text-stone-900 font-semibold'
                      : 'bg-bm-canvas border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {c.text}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="three-circles-step-note"
              className="block text-sm font-bold text-stone-900"
            >
              Υπάρχει κάτι μικρό που μπορείς να ελέγξεις ή να επηρεάσεις σε αυτό;
            </label>
            <textarea
              id="three-circles-step-note"
              value={smallStepNote}
              onChange={(e) => setSmallStepNote(e.target.value.slice(0, 200))}
              maxLength={200}
              rows={3}
              placeholder="Προαιρετική ιδιωτική σημείωση (έως 200 χαρακτήρες)..."
              className="w-full rounded-2xl border border-stone-300 bg-bm-canvas px-4 py-3 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
            />
            <div className="flex justify-between text-xs text-stone-400">
              <span>Μένει μόνο δική σου</span>
              <span>{smallStepNote.length}/200</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 1 })}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Πίσω στους κύκλους
            </button>
            <button
              type="button"
              disabled={saving || !pickedConcernId}
              onClick={() => void handleSubmitStep2()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
            >
              Κράτα το μικρό βήμα
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: MILESTONE & LIBRARY SAVE */}
      {gameState.step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 max-w-3xl mx-auto">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bm-secondary-soft border border-bm-secondary-border text-xs font-bold text-bm-secondary-dark">
              <Sparkles className="w-3.5 h-3.5" />
              Ο Χάρτης των Κύκλων σου
            </div>
            <h2 className="text-2xl font-bold text-stone-900">
              «{ENERGY_POWER_LINE}»
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ZONE_ORDER.map((z) => {
              const meta = CIRCLE_ZONE_META[z];
              return (
                <div
                  key={z}
                  className={`rounded-2xl border p-4 text-center ${meta.ringBg} ${meta.ringBorder}`}
                >
                  <div className="text-3xl font-bold text-stone-900 tabular-nums">
                    {counts[z]}
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1">
                    {meta.title}
                  </div>
                </div>
              );
            })}
          </div>

          {pickedConcernId > 0 && (
            <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-1.5">
              <p className="text-xs font-bold text-bm-secondary uppercase">
                Η κάρτα που διάλεξες & το μικρό σου βήμα
              </p>
              <p className="text-sm font-bold text-stone-900">
                {WORRY_CARDS.find((c) => c.id === pickedConcernId)?.text}
              </p>
              {smallStepNote.trim() && (
                <p className="text-sm text-stone-700">{smallStepNote.trim()}</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handleResetGame()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ξανά από την αρχή
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleFinishMilestone()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-bm-secondary-dark transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Αποθήκευση κάρτας στη Βιβλιοθήκη
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
