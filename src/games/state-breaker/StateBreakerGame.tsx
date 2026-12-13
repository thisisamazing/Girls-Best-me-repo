import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Wind,
} from 'lucide-react';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  CelebrationPayload,
  StateBreakerRun,
  StateBreakerState,
  StateBreakerToolId,
} from '../../types';
import { formatShortGreekDate, getTodayDateKey } from '../my-bars/data';
import {
  FOCUS_QUICK_IDEAS,
  STATE_BREAKER_DISCLAIMER,
  STATE_BREAKER_NO_CHANGE_LINE,
  STATE_BREAKER_TOOLS,
  TOOL_LABELS,
} from './data';

interface StateBreakerGameProps {
  gameState: StateBreakerState;
  runs: StateBreakerRun[];
  onSaveGameState: (patch: Partial<StateBreakerState>) => Promise<void>;
  onCreateRun: (data: {
    tool: StateBreakerToolId;
    beforeScore: number;
    afterScore: number;
    focusNote?: string;
    date?: string;
  }) => Promise<StateBreakerRun>;
  onLogEnergyE10: () => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onOpenSupport: () => void;
  onExitToHub: () => void;
}

type Stage = 'setup' | 'running' | 'after' | 'done';
type SequenceSubStep = 'breath' | 'posture' | 'focus';

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const StateBreakerGame: React.FC<StateBreakerGameProps> = ({
  gameState,
  runs,
  onSaveGameState,
  onCreateRun,
  onLogEnergyE10,
  onTriggerCelebration,
  onOpenSupport,
  onExitToHub,
}) => {
  const todayKey = getTodayDateKey();
  const [stage, setStage] = useState<Stage>('setup');
  const [beforeScore, setBeforeScore] = useState<number>(5);
  const [afterScore, setAfterScore] = useState<number>(4);
  const [selectedTool, setSelectedTool] = useState<StateBreakerToolId>('breath_2m');
  const [focusNote, setFocusNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Active timer state
  const [subStep, setSubStep] = useState<SequenceSubStep>('breath');
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const [totalDuration, setTotalDuration] = useState<number>(120);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [e10LoggedToast, setE10LoggedToast] = useState<boolean>(false);

  const todayXpRuns =
    gameState.dailyDate === todayKey ? gameState.dailyXpRuns : 0;
  const dailyCapReached =
    todayXpRuns >= XP_CONFIG.GAMES.state_breaker.maxDailyRuns;

  useEffect(() => {
    if (stage !== 'running' || isPaused) return;
    if (
      selectedTool === 'focus_question' ||
      (selectedTool === 'all_three' && subStep === 'focus')
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage, isPaused, selectedTool, subStep]);

  // Handle timer hitting 0 naturally
  useEffect(() => {
    if (stage !== 'running' || secondsLeft > 0) return;
    if (
      selectedTool === 'breath_2m' ||
      selectedTool === 'breath_3m_e10' ||
      selectedTool === 'posture_30s'
    ) {
      setAfterScore(beforeScore);
      setStage('after');
    } else if (selectedTool === 'all_three') {
      if (subStep === 'breath') {
        setSubStep('posture');
        setTotalDuration(30);
        setSecondsLeft(30);
      } else if (subStep === 'posture') {
        setSubStep('focus');
      }
    }
  }, [secondsLeft, stage, selectedTool, subStep, beforeScore]);

  const startTool = (tool: StateBreakerToolId) => {
    setSelectedTool(tool);
    setFocusNote('');
    setIsPaused(false);
    setE10LoggedToast(false);

    if (tool === 'breath_2m') {
      setSubStep('breath');
      setTotalDuration(120);
      setSecondsLeft(120);
    } else if (tool === 'breath_3m_e10') {
      setSubStep('breath');
      setTotalDuration(180);
      setSecondsLeft(180);
    } else if (tool === 'posture_30s') {
      setSubStep('posture');
      setTotalDuration(30);
      setSecondsLeft(30);
    } else if (tool === 'focus_question') {
      setSubStep('focus');
    } else {
      setSubStep('breath');
      setTotalDuration(120);
      setSecondsLeft(120);
    }
    setStage('running');
  };

  const handleStopAnytime = () => {
    setIsPaused(false);
    setAfterScore(beforeScore);
    setStage('after');
  };

  const handleCompleteCurrentStep = () => {
    if (selectedTool === 'all_three') {
      if (subStep === 'breath') {
        setSubStep('posture');
        setTotalDuration(30);
        setSecondsLeft(30);
        return;
      }
      if (subStep === 'posture') {
        setSubStep('focus');
        return;
      }
    }
    setAfterScore(beforeScore);
    setStage('after');
  };

  const handleSaveAfterRun = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onCreateRun({
        tool: selectedTool,
        beforeScore,
        afterScore,
        focusNote,
        date: todayKey,
      });

      if (selectedTool === 'breath_3m_e10') {
        await onLogEnergyE10();
        setE10LoggedToast(true);
      }

      const nextTotalRuns = gameState.totalRuns + 1;
      const nextDailyXpRuns =
        gameState.dailyDate === todayKey ? gameState.dailyXpRuns : 0;
      const eligibleForRunXp =
        nextDailyXpRuns < XP_CONFIG.GAMES.state_breaker.maxDailyRuns;
      const updatedDailyXpRuns = eligibleForRunXp
        ? nextDailyXpRuns + 1
        : nextDailyXpRuns;

      const nextCelebrations = [...gameState.celebrationsEarned];
      const earnedRunXp = eligibleForRunXp
        ? XP_CONFIG.GAMES.state_breaker.runXp
        : 0;

      let celebration: CelebrationPayload;
      if (nextTotalRuns >= 10 && !nextCelebrations.includes('runs_10')) {
        nextCelebrations.push('runs_10');
        celebration = {
          level: 'big',
          title: '10 State Breaker ολοκληρώθηκαν!',
          message:
            'Έχεις χτίσει ένα δικό σου, σταθερό εργαλείο ηρεμίας για όποια στιγμή το χρειάζεσαι.',
          xpEarned:
            earnedRunXp + XP_CONFIG.GAMES.state_breaker.tenRunsMilestoneXp,
          gameId: 'state_breaker',
          saveToLibrary: {
            gameId: 'state_breaker',
            title: 'State Breaker: 10 στιγμές ηρεμίας',
            subtitle: 'Χτίζω τη δική μου παύση όποτε την χρειάζομαι',
            commitmentText: `Ολοκλήρωσα 10 γύρους State Breaker. ${
              focusNote.trim()
                ? `Σημείωση εστίασης: ${focusNote.trim()}`
                : 'Μικρές παύσεις αναπνοής, στάσης σώματος και εστίασης.'
            }`.slice(0, 500),
          },
        };
      } else if (nextTotalRuns >= 3 && !nextCelebrations.includes('runs_3')) {
        nextCelebrations.push('runs_3');
        celebration = {
          level: 'medium',
          title: '3 γύροι State Breaker!',
          message:
            'Δοκίμασες 3 φορές να κάνεις μια μικρή παύση για σένα. Αυτή η εξάσκηση μένει δική σου.',
          xpEarned: earnedRunXp + XP_CONFIG.GAMES.state_breaker.threeRunsXp,
          gameId: 'state_breaker',
        };
      } else {
        celebration = {
          level: 'small',
          title: 'Έκανες μια παύση για σένα!',
          message:
            selectedTool === 'breath_3m_e10'
              ? 'Η 3λεπτη αναπνοή αποθηκεύτηκε και καταγράφηκε και ως Ε10 στις «Μπάρες ενέργειας».'
              : 'Αφιέρωσες χρόνο στον εαυτό σου, όποιο κι αν ήταν το αποτέλεσμα.',
          xpEarned: earnedRunXp,
          gameId: 'state_breaker',
        };
      }

      await onSaveGameState({
        totalRuns: nextTotalRuns,
        dailyDate: todayKey,
        dailyXpRuns: updatedDailyXpRuns,
        celebrationsEarned: nextCelebrations,
      });

      setStage('done');
      await onTriggerCelebration(celebration);
    } finally {
      setSaving(false);
    }
  };

  // Breathing phase calculation (4s in, 6s out = 10s cycle)
  const elapsedSeconds = Math.max(0, totalDuration - secondsLeft);
  const cycleSecond = elapsedSeconds % 10;
  const isInhale = cycleSecond < 4;
  const phaseRemaining = isInhale ? 4 - cycleSecond : 10 - cycleSecond;

  const progressTo3 = Math.min(3, gameState.totalRuns);
  const progressTo10 = Math.min(10, gameState.totalRuns);
  const scoreDiff = afterScore - beforeScore;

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
            State Breaker
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Μια γρήγορη, ήπια παύση 2 λεπτών για το σώμα και το μυαλό — αυτό είναι παιχνίδι, όχι θεραπεία.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-bm-secondary-soft border border-bm-secondary-border font-semibold text-bm-secondary-dark tabular-nums">
            Χορός: {progressTo3}/3 · Ορόσημο: {progressTo10}/10
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 font-semibold tabular-nums">
            Σήμερα XP: {Math.min(todayXpRuns, 5)}/5
          </div>
        </div>
      </div>

      {/* Verbatim Disclaimer Banner */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 text-xs sm:text-sm text-stone-800 leading-relaxed">
        {STATE_BREAKER_DISCLAIMER}
      </div>

      {/* STAGE 1: SETUP & TOOL PICKER */}
      {stage === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Before Slider */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sb-before-slider"
                  className="text-base font-bold text-stone-900"
                >
                  Πώς νιώθεις τώρα;
                </label>
                <span className="text-xl font-bold text-bm-secondary tabular-nums">
                  {beforeScore}/10
                </span>
              </div>
              <input
                id="sb-before-slider"
                type="range"
                min={0}
                max={10}
                value={beforeScore}
                onChange={(e) => setBeforeScore(Number(e.target.value))}
                className="w-full accent-bm-secondary cursor-pointer"
              />
              <div className="flex justify-between text-xs text-stone-500">
                <span>0 (πολύ ήρεμη)</span>
                <span>5 (ενδιάμεσα)</span>
                <span>10 (πολύ αγχωμένη)</span>
              </div>
            </div>

            {/* Tool Cards */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-stone-900">
                  Διάλεξε ένα εργαλείο
                </h2>
                <button
                  type="button"
                  onClick={() => startTool('breath_3m_e10')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bm-secondary text-white text-xs font-semibold hover:bg-bm-secondary-dark transition-colors cursor-pointer"
                >
                  <Wind className="w-3.5 h-3.5" />
                  Άμεση Αναπνοή 3′ (Ε10)
                </button>
              </div>

              {dailyCapReached && (
                <p className="text-xs text-stone-500 bg-stone-50 border border-stone-200 rounded-xl p-3">
                  Πήρες ήδη τα 5 ημερήσια +10 XP σήμερα — μπορείς όμως να κάνεις όσους γύρους θες και να συνεχίσεις προς το ορόσημο!
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STATE_BREAKER_TOOLS.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => startTool(tool.id)}
                    className="text-left p-4 rounded-2xl border border-stone-200 bg-bm-canvas hover:border-bm-secondary hover:bg-bm-secondary-soft/50 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-bold text-stone-900">
                          {tool.title}
                        </span>
                        <span className="text-[11px] font-semibold text-bm-secondary shrink-0">
                          {tool.durationLabel}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>
                    {tool.badge && (
                      <span className="inline-block w-fit px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-semibold text-stone-700">
                        {tool.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Private Recent History & Support */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-stone-900">
                Τα State Breaker μου ({gameState.totalRuns})
              </h2>
              {runs.length === 0 ? (
                <p className="text-xs text-stone-500 leading-relaxed">
                  Δεν έχεις κάνει κάποιον γύρο ακόμη. Διάλεξε ένα από τα εργαλεία αριστερά για να δοκιμάσεις!
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {runs.slice(0, 8).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-stone-200 bg-bm-canvas p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900">
                          {TOOL_LABELS[r.tool]}
                        </span>
                        <span className="text-stone-500 tabular-nums">
                          {formatShortGreekDate(r.date)}
                        </span>
                      </div>
                      <div className="text-stone-600 tabular-nums">
                        Πριν: <strong>{r.beforeScore}/10</strong> → Μετά:{' '}
                        <strong>{r.afterScore}/10</strong>
                      </div>
                      {r.focusNote && (
                        <p className="text-stone-600 italic">«{r.focusNote}»</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: ACTIVE RUNNING TOOL */}
      {stage === 'running' && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-10 shadow-xs max-w-2xl mx-auto text-center space-y-6">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>{TOOL_LABELS[selectedTool]}</span>
            <button
              type="button"
              onClick={handleStopAnytime}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <Square className="w-3 h-3" />
              Σταματάω όποτε θέλω
            </button>
          </div>

          {subStep === 'breath' && (
            <div className="space-y-6 py-2">
              <div className="flex justify-center">
                <div
                  className={`w-48 h-48 rounded-full flex flex-col items-center justify-center border-4 transition-all duration-1000 ${
                    isInhale
                      ? 'scale-110 bg-bm-secondary-soft border-bm-secondary'
                      : 'scale-90 bg-[#EFF6FF] border-[#3B82F6]'
                  }`}
                >
                  <span className="text-base font-bold text-stone-900">
                    {isInhale ? 'Εισπνοή' : 'Εκπνοή'}
                  </span>
                  <span className="text-3xl font-bold text-bm-secondary tabular-nums mt-1">
                    {phaseRemaining}″
                  </span>
                  <span className="text-[11px] text-stone-500 mt-1">
                    {isInhale ? '4 δευτερόλεπτα μέσα' : '6 δευτερόλεπτα έξω'}
                  </span>
                </div>
              </div>

              <div className="text-3xl font-bold font-mono text-stone-900 tabular-nums">
                {formatTimer(secondsLeft)}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-4 h-4" />
                      Συνέχεια
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      Παύση
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCompleteCurrentStep}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bm-secondary text-white text-xs font-semibold hover:bg-bm-secondary-dark cursor-pointer"
                >
                  {selectedTool === 'all_three'
                    ? 'Επόμενο: Στάση σώματος'
                    : 'Ολοκλήρωσα'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {subStep === 'posture' && (
            <div className="space-y-5 py-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#B45309]">
                <Clock className="w-3.5 h-3.5" />
                Στάση σώματος · 30 δευτερόλεπτα
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                Σήκω όρθια, χαλάρωσε τους ώμους, σήκωσε το κεφάλι και πάρε μια βαθιά ανάσα.
              </h2>
              <div className="text-4xl font-bold font-mono text-[#D97706] tabular-nums">
                {formatTimer(secondsLeft)}
              </div>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  {isPaused ? 'Συνέχεια' : 'Παύση'}
                </button>
                <button
                  type="button"
                  onClick={handleCompleteCurrentStep}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-xs font-semibold hover:bg-bm-primary-hover cursor-pointer"
                >
                  {selectedTool === 'all_three'
                    ? 'Επόμενο: Ερώτηση εστίασης'
                    : 'Τελείωσα τα 30″'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {subStep === 'focus' && (
            <div className="space-y-5 text-left">
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900 text-center">
                Τι μπορώ να ελέγξω αυτή τη στιγμή;
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FOCUS_QUICK_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setFocusNote(idea.slice(0, 150))}
                    className={`text-left p-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      focusNote === idea
                        ? 'bg-bm-secondary-soft border-bm-secondary text-stone-900'
                        : 'bg-bm-canvas border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {idea}
                  </button>
                ))}
              </div>
              <div>
                <textarea
                  value={focusNote}
                  onChange={(e) => setFocusNote(e.target.value.slice(0, 150))}
                  maxLength={150}
                  rows={2}
                  placeholder="Ή γράψε κάτι δικό σου (προαιρετικά, έως 150 χαρακτήρες)..."
                  className="w-full rounded-2xl border border-stone-300 bg-bm-canvas px-4 py-3 text-sm text-stone-900 focus:outline-none focus:border-bm-secondary"
                />
                <div className="text-right text-xs text-stone-400 mt-1">
                  {focusNote.length}/150
                </div>
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setAfterScore(beforeScore);
                    setStage('after');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-bm-secondary-dark cursor-pointer"
                >
                  Συνέχεια στο «Μετά»
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 3: AFTER CHECK-IN */}
      {stage === 'after' && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">
              Βλέπεις κάποια διαφορά;
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Πριν ξεκινήσεις είχες σημειώσει <strong>{beforeScore}/10</strong>. Πώς νιώθεις τώρα;
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="sb-after-slider"
                className="text-sm font-bold text-stone-900"
              >
                Τώρα
              </label>
              <span className="text-2xl font-bold text-bm-secondary tabular-nums">
                {afterScore}/10
              </span>
            </div>
            <input
              id="sb-after-slider"
              type="range"
              min={0}
              max={10}
              value={afterScore}
              onChange={(e) => setAfterScore(Number(e.target.value))}
              className="w-full accent-bm-secondary cursor-pointer"
            />
            <div className="flex justify-between text-xs text-stone-500">
              <span>0 (πολύ ήρεμη)</span>
              <span>10 (πολύ αγχωμένη)</span>
            </div>
          </div>

          {scoreDiff >= 0 ? (
            <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 text-sm text-stone-700">
              {STATE_BREAKER_NO_CHANGE_LINE}
            </div>
          ) : (
            <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-2xl p-4 text-sm text-bm-secondary-dark">
              Ο αριθμός κατέβηκε κατά {Math.abs(scoreDiff)} μονάδες — κράτα αυτό το εργαλείο για όποτε το θες.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Αλλαγή εργαλείου
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveAfterRun()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Αποθήκευση γύρου
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: DONE SUMMARY + HISTORY + PERMANENT SUPPORT BUTTON */}
      {stage === 'done' && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-bm-secondary shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xl font-bold text-stone-900">
                Ο γύρος αποθηκεύτηκε ιδιωτικά!
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                {TOOL_LABELS[selectedTool]} · Πριν: {beforeScore}/10 → Μετά: {afterScore}/10
              </p>
              {e10LoggedToast && (
                <p className="text-xs font-semibold text-bm-secondary-dark mt-1">
                  Καταγράφηκε και ως «Ε10 · Αναπνοή 3 λεπτά» στις Μπάρες Ενέργειας (+5 XP).
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Δοκίμασε ξανά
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
      )}

      {/* Permanent Support Button visible at the end of Game B */}
      <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <p className="text-sm font-bold text-stone-900">
            Αν νιώθεις ότι κάτι σε βαραίνει πολύ, δεν χρειάζεται να το κρατάς μόνη.
          </p>
          <p className="text-xs text-stone-600 mt-0.5">
            Δες ιδέες για το πώς να ανοίξεις μια συζήτηση με έναν ενήλικα που εμπιστεύεσαι ή γραμμές στήριξης.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSupport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-bm-secondary text-xs font-bold text-bm-secondary-dark hover:bg-bm-secondary-soft/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <HeartHandshake className="w-4 h-4" />
          Θέλω να μιλήσω με κάποιον
        </button>
      </div>
    </div>
  );
};
