import React, { useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  FlaskConical,
  HeartHandshake,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  FailureLabLesson,
  FailureLabState,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  CUSTOM_SUGGESTIONS,
  FAILURE_LAB_SCENARIOS,
  FailureScenarioDef,
} from './data';

interface FailureLabGameProps {
  gameState: FailureLabState;
  lessons: FailureLabLesson[];
  onSaveGameState: (patch: Partial<FailureLabState>) => Promise<void>;
  onCreateLesson: (data: {
    mode: 'custom' | 'scenario';
    situation: string;
    facts: string;
    controlNote: string;
    nextStep: string;
  }) => Promise<FailureLabLesson>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onOpenSupport: () => void;
  onExitToHub: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const FailureLabGame: React.FC<FailureLabGameProps> = ({
  gameState,
  lessons,
  onSaveGameState,
  onCreateLesson,
  onTriggerCelebration,
  onOpenSupport,
  onExitToHub,
}) => {
  const [mode, setMode] = useState<'custom' | 'scenario'>('scenario');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    FAILURE_LAB_SCENARIOS[0].id
  );
  const [customSituation, setCustomSituation] = useState('');

  const [facts, setFacts] = useState('');
  const [controlNote, setControlNote] = useState('');
  const [nextStep, setNextStep] = useState('');

  const [saving, setSaving] = useState(false);
  const [justSavedLesson, setJustSavedLesson] = useState<FailureLabLesson | null>(null);

  const selectedScenario: FailureScenarioDef =
    FAILURE_LAB_SCENARIOS.find((s) => s.id === selectedScenarioId) ||
    FAILURE_LAB_SCENARIOS[0];

  const today = getTodayDateString();
  const todaysCount =
    gameState.dailyDebriefDate === today ? gameState.dailyDebriefCount : 0;
  const maxDaily = XP_CONFIG.GAMES.failure_lab.maxDailyDebriefs;
  const remainingDailyXp = Math.max(0, maxDaily - todaysCount);

  const activeSituationText =
    mode === 'custom'
      ? customSituation.trim().slice(0, 200)
      : `${selectedScenario.title}: ${selectedScenario.summary}`.slice(0, 200);

  const factSuggestions =
    mode === 'custom' ? CUSTOM_SUGGESTIONS.facts : selectedScenario.factSuggestions;
  const controlSuggestions =
    mode === 'custom' ? CUSTOM_SUGGESTIONS.control : selectedScenario.controlSuggestions;
  const nextStepSuggestions =
    mode === 'custom' ? CUSTOM_SUGGESTIONS.nextStep : selectedScenario.nextStepSuggestions;

  const canSave =
    Boolean(activeSituationText) &&
    Boolean(facts.trim()) &&
    Boolean(controlNote.trim()) &&
    Boolean(nextStep.trim()) &&
    !saving;

  const handleResetForm = () => {
    setCustomSituation('');
    setFacts('');
    setControlNote('');
    setNextStep('');
    setJustSavedLesson(null);
  };

  const handleSaveLesson = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const saved = await onCreateLesson({
        mode,
        situation: activeSituationText,
        facts: facts.trim().slice(0, 250),
        controlNote: controlNote.trim().slice(0, 250),
        nextStep: nextStep.trim().slice(0, 250),
      });

      const nextTotal = Math.min(500, (gameState.totalDebriefs || 0) + 1);
      const nextDailyCount =
        gameState.dailyDebriefDate === today
          ? (gameState.dailyDebriefCount || 0) + 1
          : 1;
      const canEarnDebriefXp = todaysCount < maxDaily;
      const debriefXp = canEarnDebriefXp
        ? XP_CONFIG.GAMES.failure_lab.debriefStepXp
        : 0;

      const hasFirstLessonCel =
        gameState.celebrationsEarned.includes('first_lesson_saved');
      const hasThreeDebriefsCel =
        gameState.celebrationsEarned.includes('three_debriefs_milestone');

      let nextCelebrations = [...gameState.celebrationsEarned];
      if (!hasFirstLessonCel) nextCelebrations.push('first_lesson_saved');
      if (nextTotal >= 3 && !hasThreeDebriefsCel) {
        nextCelebrations.push('three_debriefs_milestone');
      }

      await onSaveGameState({
        totalDebriefs: nextTotal,
        dailyDebriefDate: today,
        dailyDebriefCount: nextDailyCount,
        celebrationsEarned: nextCelebrations.slice(0, 15),
      });

      setJustSavedLesson(saved);

      // Single rich celebration per save depending on milestone reached
      if (nextTotal >= 3 && !hasThreeDebriefsCel) {
        await onTriggerCelebration({
          level: 'big',
          gameId: 'failure_lab',
          title: '3 αναλύσεις στο Εργαστήριο αποτυχιών!',
          message:
            'Έκανες 3 αναλύσεις με ψυχραιμία και ειλικρίνεια. Η κάρτα ορόσημο αποθηκεύτηκε στη Βιβλιοθήκη σου!',
          xpEarned:
            XP_CONFIG.GAMES.failure_lab.milestoneXp +
            (!hasFirstLessonCel ? XP_CONFIG.GAMES.failure_lab.saveLessonXp : 0) +
            debriefXp,
          saveToLibrary: {
            gameId: 'failure_lab',
            title: 'Εργαστήριο αποτυχιών',
            subtitle: 'Αναλύω όσα δεν πήγαν καλά για να κρατάω το μάθημα και το επόμενο βήμα',
            commitmentText: saved.nextStep,
          },
        });
      } else if (!hasFirstLessonCel) {
        await onTriggerCelebration({
          level: 'medium',
          gameId: 'failure_lab',
          title: 'Αποθήκευσες το πρώτο σου μάθημα!',
          message:
            'Κέρδισες XP για την ανάλυσή σου — όχι για το αποτέλεσμα. Μπορείς να το βλέπεις στη Βιβλιοθήκη («Τα μαθήματά μου»).',
          xpEarned: XP_CONFIG.GAMES.failure_lab.saveLessonXp + debriefXp,
        });
      } else {
        await onTriggerCelebration({
          level: 'small',
          gameId: 'failure_lab',
          title: 'Νέο μάθημα αποθηκεύτηκε!',
          message: canEarnDebriefXp
            ? 'Άλλο ένα καθαρό ξεκαθάρισμα για το τι ελέγχεις και ποιο είναι το επόμενο μικρό βήμα σου.'
            : 'Το μάθημά σου αποθηκεύτηκε στα «Τα μαθήματά μου»! (Τα 5 ημερήσια μπόνους XP συμπληρώθηκαν για σήμερα — αύριο ξανά!)',
          xpEarned: debriefXp,
        });
      }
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
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-stone-500 tabular-nums">
            <span>Αναλύσεις: {gameState.totalDebriefs}/3 για ορόσημο</span>
            <span aria-hidden="true">·</span>
            <span>Μαθήματα: {lessons.length}</span>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border text-bm-secondary-dark flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
              Εργαστήριο αποτυχιών
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              Εδώ οι πόντοι XP δίνονται για την <strong>ανάλυση</strong>, όχι για το αποτέλεσμα. Κάνε όσες αναλύσεις θες και κράτα τα μαθήματά σου ιδιωτικά.
            </p>
          </div>
        </div>
      </div>

      {/* SAVED CONFIRMATION CARD */}
      {justSavedLesson && (
        <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-3xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <BookmarkCheck className="w-6 h-6 text-bm-secondary-dark shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Το μάθημα αποθηκεύτηκε στα «Τα μαθήματά μου»!
              </h2>
              <p className="text-sm text-stone-700 mt-0.5">
                {gameState.totalDebriefs < 3
                  ? `Ολοκλήρωσες ${gameState.totalDebriefs}/3 αναλύσεις. Στις 3 αναλύσεις ξεκλειδώνεις την κάρτα ορόσημο στη Βιβλιοθήκη!`
                  : 'Μπορείς να βλέπεις όλα τα μαθήματά σου στη Βιβλιοθήκη, στην καρτέλα «Τα μαθήματά μου».'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 text-sm space-y-1.5">
            <p className="font-bold text-stone-900">{justSavedLesson.situation}</p>
            <p className="text-stone-700">
              <strong>Γεγονότα:</strong> {justSavedLesson.facts}
            </p>
            <p className="text-stone-700">
              <strong>Έλεγχος:</strong> {justSavedLesson.controlNote}
            </p>
            <p className="text-bm-secondary-dark font-medium">
              <strong>Επόμενο βήμα:</strong> {justSavedLesson.nextStep}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-xs font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Κάνε άλλη ανάλυση
            </button>

            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4 text-bm-secondary" />
              Θέλω να μιλήσω με κάποιον
            </button>
          </div>
        </div>
      )}

      {/* MAIN LAB FORM */}
      {!justSavedLesson && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-7">
          {/* Mode selector */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Βήμα 1 · Τι θα αναλύσεις;
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  mode === 'custom'
                    ? 'border-bm-primary bg-bm-primary-soft'
                    : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                }`}
              >
                <p className="text-sm font-bold text-stone-900">
                  Κάτι που μου συνέβη πρόσφατα
                </p>
                <p className="text-xs text-stone-600 mt-0.5">
                  Γράφεις ένα δικό σου περιστατικό (100% ιδιωτικό).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('scenario')}
                className={`p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  mode === 'scenario'
                    ? 'border-bm-secondary bg-bm-secondary-soft'
                    : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                }`}
              >
                <p className="text-sm font-bold text-stone-900">
                  Έτοιμο σενάριο
                </p>
                <p className="text-xs text-stone-600 mt-0.5">
                  Διάλεξε ένα από 6 καθημερινά παραδείγματα για εξάσκηση.
                </p>
              </button>
            </div>
          </div>

          {/* Custom text OR 6 ready scenarios */}
          {mode === 'custom' ? (
            <div className="space-y-2">
              <label
                htmlFor="custom-situation-input"
                className="block text-sm font-bold text-stone-900"
              >
                Περίγραψε σύντομα τι συνέβη ({customSituation.length}/200)
              </label>
              <textarea
                id="custom-situation-input"
                rows={2}
                maxLength={200}
                value={customSituation}
                onChange={(e) => setCustomSituation(e.target.value.slice(0, 200))}
                placeholder="Π.χ. Δίστασα να απαντήσω στην τάξη / Δεν πήγε καλά η πρόβα..."
                className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-stone-600">
                Διάλεξε ένα από τα 6 σενάρια:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {FAILURE_LAB_SCENARIOS.map((sc) => {
                  const active = sc.id === selectedScenario.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setSelectedScenarioId(sc.id);
                        setFacts('');
                        setControlNote('');
                        setNextStep('');
                      }}
                      className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-bm-secondary bg-bm-secondary-soft'
                          : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                      }`}
                    >
                      <p className="text-sm font-bold text-stone-900 mb-1">
                        {sc.title}
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        {sc.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3 Questions */}
          <div className="space-y-6 pt-4 border-t border-stone-100">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Βήμα 2 · Οι 3 ερωτήσεις του εργαστηρίου
            </p>

            {/* Q1 */}
            <div className="space-y-2.5 bg-bm-canvas border border-stone-200 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="lab-q1"
                  className="text-sm sm:text-base font-bold text-stone-900"
                >
                  1. «Τι ακριβώς έγινε;»
                </label>
                <span className="text-[11px] font-medium text-stone-500">
                  Μόνο γεγονότα, χωρίς «είμαι ανίκανη»
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {factSuggestions.map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setFacts(sug.slice(0, 250))}
                    className={`text-left text-xs px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                      facts === sug
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    + {sug}
                  </button>
                ))}
              </div>

              <textarea
                id="lab-q1"
                rows={2}
                maxLength={250}
                value={facts}
                onChange={(e) => setFacts(e.target.value.slice(0, 250))}
                placeholder="Γράψε τι συνέβη σαν να το βλέπει μια κάμερα..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
              />
              <p className="text-[11px] text-stone-500 text-right tabular-nums">
                {facts.length}/250
              </p>
            </div>

            {/* Q2 */}
            <div className="space-y-2.5 bg-bm-canvas border border-stone-200 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="lab-q2"
                  className="text-sm sm:text-base font-bold text-stone-900"
                >
                  2. «Τι από αυτό το ελέγχω εγώ και τι όχι;»
                </label>
                <span className="text-[11px] font-medium text-stone-500">
                  Κύκλος ελέγχου
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {controlSuggestions.map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setControlNote(sug.slice(0, 250))}
                    className={`text-left text-xs px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                      controlNote === sug
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    + {sug}
                  </button>
                ))}
              </div>

              <textarea
                id="lab-q2"
                rows={2}
                maxLength={250}
                value={controlNote}
                onChange={(e) => setControlNote(e.target.value.slice(0, 250))}
                placeholder="Ξεχώρισε τι είναι στο χέρι σου και τι δεν εξαρτάται από σένα..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
              />
              <p className="text-[11px] text-stone-500 text-right tabular-nums">
                {controlNote.length}/250
              </p>
            </div>

            {/* Q3 */}
            <div className="space-y-2.5 bg-bm-canvas border border-stone-200 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="lab-q3"
                  className="text-sm sm:text-base font-bold text-stone-900"
                >
                  3. «Ποιο είναι ένα μικρό επόμενο βήμα;»
                </label>
                <span className="text-[11px] font-medium text-stone-500">
                  Κάτι πρακτικό και μικρό
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {nextStepSuggestions.map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setNextStep(sug.slice(0, 250))}
                    className={`text-left text-xs px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                      nextStep === sug
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    + {sug}
                  </button>
                ))}
              </div>

              <textarea
                id="lab-q3"
                rows={2}
                maxLength={250}
                value={nextStep}
                onChange={(e) => setNextStep(e.target.value.slice(0, 250))}
                placeholder="Π.χ. Θα δοκιμάσω..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
              />
              <p className="text-[11px] text-stone-500 text-right tabular-nums">
                {nextStep.length}/250
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <Lightbulb className="w-4 h-4 text-bm-secondary shrink-0" />
              <span>
                {remainingDailyXp > 0
                  ? `Μπορείς να πάρεις +${XP_CONFIG.GAMES.failure_lab.debriefStepXp} XP για έως ${remainingDailyXp} ακόμη αναλύσεις σήμερα.`
                  : 'Συμπλήρωσες τα 5 ημερήσια μπόνους XP — μπορείς να συνεχίσεις να αποθηκεύεις μαθήματα!'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Καθαρισμός
              </button>

              <button
                type="button"
                disabled={!canSave}
                onClick={() => void handleSaveLesson()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Αποθήκευση μαθήματος
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Support Card Trigger at the end of Game C */}
      <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-600">
          Αν νιώθεις ότι κάτι σε βαραίνει και δεν θες να το κρατήσεις μόνο σου:
        </p>
        <button
          type="button"
          onClick={onOpenSupport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-800 hover:border-bm-secondary hover:text-bm-secondary-dark transition-colors cursor-pointer"
        >
          <HeartHandshake className="w-4 h-4 text-bm-secondary" />
          Θέλω να μιλήσω με κάποιον
        </button>
      </div>
    </div>
  );
};
