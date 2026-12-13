import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  CelebrationPayload,
  HumanNeedId,
  NeedScoresMap,
  WhatDoINeedReflections,
  WhatDoINeedState,
} from '../../types';
import { formatShortGreekDate, getTodayDateKey } from '../my-bars/data';
import {
  HUMAN_NEEDS,
  NEED_BY_ID,
  NEED_SITUATIONS,
  REFLECTION_Q1_OPTIONS,
  REFLECTION_Q2_OPTIONS,
  REFLECTION_Q3_OPTIONS,
  TONY_ROBBINS_TOOL_NOTE,
  TOP_NEEDS_FRAMING,
} from './data';

interface WhatDoINeedGameProps {
  gameState: WhatDoINeedState;
  onSaveGameState: (patch: Partial<WhatDoINeedState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

function computeScores(answers: string[]): NeedScoresMap {
  const scores: NeedScoresMap = {
    certainty: 0,
    variety: 0,
    significance: 0,
    connection: 0,
    growth: 0,
    contribution: 0,
  };
  for (const a of answers) {
    if (a in scores) {
      scores[a as HumanNeedId] += 1;
    }
  }
  return scores;
}

function computeTopNeeds(scores: NeedScoresMap): HumanNeedId[] {
  return [...HUMAN_NEEDS]
    .sort((a, b) => scores[b.id] - scores[a.id])
    .slice(0, 2)
    .map((n) => n.id);
}

const RADAR_SIZE = 280;
const RADAR_CENTER = RADAR_SIZE / 2;
const RADAR_RADIUS = 88;
const MAX_AXIS = 8;

const NeedsRadarChart: React.FC<{ scores: NeedScoresMap }> = ({ scores }) => {
  const angleStep = (Math.PI * 2) / HUMAN_NEEDS.length;

  const getPoint = (index: number, valueRatio: number) => {
    const angle = -Math.PI / 2 + index * angleStep;
    const r = RADAR_RADIUS * valueRatio;
    return {
      x: RADAR_CENTER + r * Math.cos(angle),
      y: RADAR_CENTER + r * Math.sin(angle),
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = HUMAN_NEEDS.map((need, idx) => {
    const val = Math.min(MAX_AXIS, scores[need.id] || 0);
    return getPoint(idx, Math.max(0.08, val / MAX_AXIS));
  });
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${RADAR_SIZE} ${RADAR_SIZE}`}
        className="w-full max-w-[300px] h-auto overflow-visible"
        role="img"
        aria-label="Γράφημα 6 αναγκών"
      >
        {rings.map((ratio) => {
          const pts = HUMAN_NEEDS.map((_, idx) => getPoint(idx, ratio))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={ratio}
              points={pts}
              fill="none"
              stroke="#E7E5E4"
              strokeWidth={1}
            />
          );
        })}

        {HUMAN_NEEDS.map((need, idx) => {
          const outer = getPoint(idx, 1);
          const labelPt = getPoint(idx, 1.27);
          return (
            <g key={need.id}>
              <line
                x1={RADAR_CENTER}
                y1={RADAR_CENTER}
                x2={outer.x}
                y2={outer.y}
                stroke="#D6D3D1"
                strokeWidth={1}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-stone-800 text-[11px] font-bold"
              >
                {need.title}
              </text>
            </g>
          );
        })}

        <polygon
          points={polygonStr}
          fill="#0D9488"
          fillOpacity={0.22}
          stroke="#0D9488"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {dataPoints.map((pt, idx) => (
          <circle
            key={HUMAN_NEEDS[idx].id}
            cx={pt.x}
            cy={pt.y}
            r={4.5}
            fill={HUMAN_NEEDS[idx].color}
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </div>
  );
};

export const WhatDoINeedGame: React.FC<WhatDoINeedGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const [saving, setSaving] = useState(false);
  const [reflections, setReflections] = useState<WhatDoINeedReflections>(
    gameState.reflections
  );

  const currentSituation =
    NEED_SITUATIONS[gameState.currentQuestionIndex] || NEED_SITUATIONS[0];
  const answeredCount = gameState.answers.filter(Boolean).length;
  const scores = useMemo(
    () => computeScores(gameState.answers),
    [gameState.answers]
  );
  const topNeeds = useMemo(() => computeTopNeeds(scores), [scores]);

  const handleSelectSituationOption = async (need: HumanNeedId) => {
    if (saving) return;
    setSaving(true);
    try {
      const nextAnswers = [...gameState.answers];
      while (nextAnswers.length < NEED_SITUATIONS.length) {
        nextAnswers.push('');
      }
      nextAnswers[gameState.currentQuestionIndex] = need;

      const nextAnsweredCount = nextAnswers.filter(Boolean).length;
      const isLast =
        gameState.currentQuestionIndex >= NEED_SITUATIONS.length - 1;
      const nextIndex = isLast
        ? gameState.currentQuestionIndex
        : gameState.currentQuestionIndex + 1;
      const nextStep = isLast ? 2 : 1;

      const nextCelebrations = [...gameState.celebrationsEarned];
      let celebration: CelebrationPayload | null = null;

      if (
        nextAnsweredCount === 6 &&
        !nextCelebrations.includes('halfway_6')
      ) {
        nextCelebrations.push('halfway_6');
        celebration = {
          level: 'small',
          title: 'Μισός δρόμος στις 6 ανάγκες!',
          message:
            'Απάντησες ήδη σε 6 καταστάσεις με ειλικρίνεια. Ας δούμε και τις υπόλοιπες!',
          xpEarned: XP_CONFIG.GAMES.what_do_i_need.stepXp,
          gameId: 'what_do_i_need',
        };
      } else if (isLast && !nextCelebrations.includes('finished_quiz')) {
        nextCelebrations.push('finished_quiz');
        celebration = {
          level: 'medium',
          title: 'Έφτιαξες τον χάρτη των αναγκών σου!',
          message: TOP_NEEDS_FRAMING,
          xpEarned: XP_CONFIG.GAMES.what_do_i_need.finishedQuizXp,
          gameId: 'what_do_i_need',
        };
      }

      await onSaveGameState({
        step: nextStep,
        currentQuestionIndex: nextIndex,
        answers: nextAnswers,
        celebrationsEarned: nextCelebrations,
      });

      if (celebration) {
        await onTriggerCelebration(celebration);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReflectionAndFinish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const nextCelebrations = [...gameState.celebrationsEarned];
      const firstBig = !nextCelebrations.includes('big_milestone');
      if (firstBig) nextCelebrations.push('big_milestone');

      const top1 = NEED_BY_ID[topNeeds[0]];
      const top2 = NEED_BY_ID[topNeeds[1]];
      const summaryLine = `${top1.title} & ${top2.title}. ${
        reflections.q3Note.trim() ||
        reflections.q3Choice ||
        reflections.q1Choice ||
        'Παρατηρώ με καλοσύνη τι με τροφοδοτεί αυτή τη στιγμή.'
      }`;

      const newSnapshot = {
        date: getTodayDateKey(),
        topNeeds,
        scores,
        reflectionNote: summaryLine.slice(0, 200),
      };
      const updatedRecent = [newSnapshot, ...gameState.recentResults].slice(0, 3);

      await onSaveGameState({
        step: 3,
        reflections,
        recentResults: updatedRecent,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες το «Τι χρειάζομαι;»!',
        message: `${top1.title} και ${top2.title} — ${TOP_NEEDS_FRAMING}`,
        xpEarned: firstBig ? XP_CONFIG.GAMES.what_do_i_need.milestoneXp : 0,
        gameId: 'what_do_i_need',
        saveToLibrary: {
          gameId: 'what_do_i_need',
          title: `Τι χρειάζομαι: ${top1.title} & ${top2.title}`,
          subtitle: TOP_NEEDS_FRAMING,
          commitmentText: summaryLine.slice(0, 500),
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReplayQuiz = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const emptyRefl: WhatDoINeedReflections = {
        q1Choice: '',
        q1Note: '',
        q2Choice: '',
        q2Note: '',
        q3Choice: '',
        q3Note: '',
      };
      setReflections(emptyRefl);
      await onSaveGameState({
        step: 1,
        currentQuestionIndex: 0,
        answers: [],
        reflections: emptyRefl,
      });
    } finally {
      setSaving(false);
    }
  };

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
            Τι χρειάζομαι;
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            6 ανθρώπινες ανάγκες, 12 καθημερινές καταστάσεις — ένας χάρτης σκέψης για το τι σε τραβάει τώρα.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 tabular-nums">
            Βήμα {gameState.step}/3
          </span>
        </div>
      </div>

      {/* Verbatim Framing Note */}
      <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 text-xs sm:text-sm text-stone-800">
        {TONY_ROBBINS_TOOL_NOTE}
      </div>

      {/* Reference Legend of the 6 Needs */}
      <details className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
        <summary className="text-xs font-bold text-stone-800 cursor-pointer flex items-center gap-2">
          <Compass className="w-4 h-4 text-bm-secondary" />
          Δες τι σημαίνει καθεμία από τις 6 ανάγκες
        </summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-3">
          {HUMAN_NEEDS.map((n) => (
            <div
              key={n.id}
              className="rounded-xl border border-stone-200 bg-bm-canvas p-3 text-xs"
            >
              <span className="font-bold text-stone-900">{n.title}: </span>
              <span className="text-stone-600">{n.explanation}</span>
            </div>
          ))}
        </div>
      </details>

      {/* STEP 1: 12 SITUATIONS */}
      {gameState.step === 1 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-bold text-bm-secondary tabular-nums">
              Κατάσταση {gameState.currentQuestionIndex + 1} από {NEED_SITUATIONS.length}
            </span>
            <span className="tabular-nums">{answeredCount}/12 απαντήσεις</span>
          </div>

          <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-bm-secondary transition-all duration-300"
              style={{
                width: `${((gameState.currentQuestionIndex + 1) / NEED_SITUATIONS.length) * 100}%`,
              }}
            />
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
            {currentSituation.prompt}
          </h2>

          <div className="grid grid-cols-1 gap-3">
            {currentSituation.options.map((opt) => {
              const selected =
                gameState.answers[gameState.currentQuestionIndex] === opt.need;
              return (
                <button
                  key={opt.need}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSelectSituationOption(opt.need)}
                  className={`text-left p-4 rounded-2xl border text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    selected
                      ? 'bg-bm-secondary-soft border-bm-secondary text-stone-900 font-semibold'
                      : 'bg-bm-canvas border-stone-200 text-stone-800 hover:border-stone-400'
                  }`}
                >
                  <span>{opt.text}</span>
                  <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={gameState.currentQuestionIndex === 0 || saving}
              onClick={() =>
                void onSaveGameState({
                  currentQuestionIndex: Math.max(
                    0,
                    gameState.currentQuestionIndex - 1
                  ),
                })
              }
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              Προηγούμενη
            </button>
            <span className="text-xs text-stone-400">
              Διάλεξε ό,τι νιώθεις πιο κοντά σου
            </span>
          </div>
        </div>
      )}

      {/* STEP 2: TOP 2 + RADAR + 3 REFLECTION QUESTIONS */}
      {gameState.step === 2 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wide text-bm-secondary">
                Η εικόνα σου τώρα
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                {TOP_NEEDS_FRAMING}
              </h2>
              <div className="space-y-3">
                {topNeeds.map((nId, idx) => {
                  const def = NEED_BY_ID[nId];
                  return (
                    <div
                      key={nId}
                      className="rounded-2xl border border-stone-200 bg-bm-canvas p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-stone-900">
                          {idx + 1}. {def.title}
                        </span>
                        <span
                          className="text-xs font-bold px-2.5 py-0.5 rounded-full text-white tabular-nums"
                          style={{ backgroundColor: def.color }}
                        >
                          {scores[nId]}/8
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 mt-1">
                        {def.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <NeedsRadarChart scores={scores} />
            </div>
          </div>

          {/* 3 Short MC + Optional Text Reflections */}
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-stone-900">
                3 ερωτήσεις σκέψης για τη βασική σου ανάγκη ({NEED_BY_ID[topNeeds[0]].title})
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Οι γραπτές σημειώσεις είναι προαιρετικές και απολύτως ιδιωτικές.
              </p>
            </div>

            {/* Q1 */}
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-stone-900">
                1. Πώς καλύπτεις αυτήν την ανάγκη σήμερα;
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {REFLECTION_Q1_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setReflections((prev) => ({ ...prev, q1Choice: opt }))
                    }
                    className={`text-left p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                      reflections.q1Choice === opt
                        ? 'bg-bm-secondary-soft border-bm-secondary text-stone-900 font-semibold'
                        : 'bg-bm-canvas border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reflections.q1Note}
                onChange={(e) =>
                  setReflections((prev) => ({
                    ...prev,
                    q1Note: e.target.value.slice(0, 200),
                  }))
                }
                maxLength={200}
                placeholder="Προαιρετική σημείωση..."
                className="w-full rounded-xl border border-stone-300 bg-bm-canvas px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-bm-secondary"
              />
            </div>

            {/* Q2 */}
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-stone-900">
                2. Υπάρχει κάτι που την καλύπτει αλλά σε εμποδίζει σε κάτι άλλο;
              </p>
              <div className="grid grid-cols-1 gap-2">
                {REFLECTION_Q2_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setReflections((prev) => ({ ...prev, q2Choice: opt }))
                    }
                    className={`text-left p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                      reflections.q2Choice === opt
                        ? 'bg-[#FFFBEB] border-[#D97706] text-stone-900 font-semibold'
                        : 'bg-bm-canvas border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reflections.q2Note}
                onChange={(e) =>
                  setReflections((prev) => ({
                    ...prev,
                    q2Note: e.target.value.slice(0, 200),
                  }))
                }
                maxLength={200}
                placeholder="Προαιρετική σημείωση..."
                className="w-full rounded-xl border border-stone-300 bg-bm-canvas px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-bm-secondary"
              />
            </div>

            {/* Q3 */}
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-stone-900">
                3. Ποιος άλλος, πιο ωφέλιμος τρόπος θα την κάλυπτε;
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {REFLECTION_Q3_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setReflections((prev) => ({ ...prev, q3Choice: opt }))
                    }
                    className={`text-left p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                      reflections.q3Choice === opt
                        ? 'bg-bm-secondary-soft border-bm-secondary text-stone-900 font-semibold'
                        : 'bg-bm-canvas border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reflections.q3Note}
                onChange={(e) =>
                  setReflections((prev) => ({
                    ...prev,
                    q3Note: e.target.value.slice(0, 200),
                  }))
                }
                maxLength={200}
                placeholder="Προαιρετική ιδέα..."
                className="w-full rounded-xl border border-stone-300 bg-bm-canvas px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-bm-secondary"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleReplayQuiz()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ξανά από την αρχή
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveReflectionAndFinish()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Αποθήκευση & Κάρτα στη Βιβλιοθήκη
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: SAVED + LAST 3 RESULTS */}
      {gameState.step === 3 && (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-bm-secondary shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xl font-bold text-stone-900">
                  Η εικόνα σου αποθηκεύτηκε!
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  {TOP_NEEDS_FRAMING}{' '}
                  <strong>
                    {NEED_BY_ID[topNeeds[0]].title} & {NEED_BY_ID[topNeeds[1]].title}
                  </strong>
                  . Μπορείς να το ξανακάνεις όποτε αλλάζει η φάση σου.
                </p>
              </div>
            </div>

            <NeedsRadarChart scores={scores} />

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleReplayQuiz()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Παίξε ξανά αργότερα
              </button>
              <button
                type="button"
                onClick={onExitToHub}
                className="px-5 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
              >
                Πίσω στα παιχνίδια
              </button>
            </div>
          </div>

          {gameState.recentResults.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-stone-900">
                Τα 3 τελευταία μου αποτελέσματα
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {gameState.recentResults.map((res, idx) => (
                  <div
                    key={`${res.date}-${idx}`}
                    className="rounded-2xl border border-stone-200 bg-bm-canvas p-3.5 text-xs space-y-1"
                  >
                    <div className="text-stone-500 font-semibold tabular-nums">
                      {formatShortGreekDate(res.date)}
                    </div>
                    <div className="font-bold text-stone-900">
                      {res.topNeeds
                        .map((id) => NEED_BY_ID[id]?.title || id)
                        .join(' & ')}
                    </div>
                    {res.reflectionNote && (
                      <p className="text-stone-600 line-clamp-2">
                        {res.reflectionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
