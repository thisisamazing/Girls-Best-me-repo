import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  Heart,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CelebrationPayload,
  MirrorChoice,
  MirrorOrWarningState,
  MirrorStoryEntry,
} from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import { AvatarCanvas } from '../../components/avatar/AvatarCanvas';
import { createDefaultMirrorStories } from '../../services/playerData';
import { MIRROR_STORIES } from './data';

interface MirrorOrWarningGameProps {
  gameState: MirrorOrWarningState;
  onSaveGameState: (patch: Partial<MirrorOrWarningState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const CHOICE_META: {
  id: MirrorChoice;
  label: string;
  hint: string;
  activeClass: string;
  columnBadgeClass: string;
}[] = [
  {
    id: 'mimoumai',
    label: 'Μιμούμαι',
    hint: 'Μου ταιριάζει, θέλω να το κρατήσω',
    activeClass: 'border-bm-secondary bg-bm-secondary-soft text-stone-900',
    columnBadgeClass: 'bg-bm-secondary-soft border-bm-secondary-border text-bm-secondary-dark',
  },
  {
    id: 'apofeugo',
    label: 'Αποφεύγω',
    hint: 'Δεν μου ταιριάζει αυτή η συμπεριφορά',
    activeClass: 'border-bm-primary bg-bm-primary-soft text-stone-900',
    columnBadgeClass: 'bg-bm-primary-soft border-[#FECDD3] text-[#BE123C]',
  },
  {
    id: 'exartatai',
    label: 'Εξαρτάται',
    hint: 'Ανάλογα με την περίσταση',
    activeClass: 'border-amber-500 bg-amber-50 text-stone-900',
    columnBadgeClass: 'bg-amber-50 border-amber-200 text-amber-800',
  },
];

export const MirrorOrWarningGame: React.FC<MirrorOrWarningGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const stories: MirrorStoryEntry[] =
    gameState.stories && gameState.stories.length === 6
      ? gameState.stories
      : createDefaultMirrorStories();

  const currentIndex = Math.max(0, Math.min(5, gameState.currentStoryIndex || 0));
  const currentStoryDef = MIRROR_STORIES[currentIndex];
  const currentEntry = stories[currentIndex];

  const [saving, setSaving] = useState(false);
  const [closingText, setClosingText] = useState(gameState.closingChoice || '');

  const completedCount = stories.filter((s) => s.completed).length;
  const allStoriesCompleted = completedCount === 6;

  const updateStoryEntry = async (
    index: number,
    updater: (entry: MirrorStoryEntry) => MirrorStoryEntry,
    extraPatch?: Partial<MirrorOrWarningState>
  ) => {
    const nextStories = stories.map((entry, idx) =>
      idx === index ? updater(entry) : entry
    );
    await onSaveGameState({
      stories: nextStories,
      ...extraPatch,
    });
  };

  const handleSelectChoice = async (choice: MirrorChoice) => {
    if (saving) return;
    setSaving(true);
    try {
      await updateStoryEntry(currentIndex, (entry) => ({
        ...entry,
        choice,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleDependsNoteChange = (val: string) => {
    const trimmed = val.slice(0, 200);
    void updateStoryEntry(currentIndex, (entry) => ({
      ...entry,
      dependsOnNote: trimmed,
    }));
  };

  const handleReflectionNoteChange = (val: string) => {
    const trimmed = val.slice(0, 300);
    void updateStoryEntry(currentIndex, (entry) => ({
      ...entry,
      reflectionNote: trimmed,
    }));
  };

  const handleRevealOutcome = async () => {
    if (!currentEntry.choice || saving) return;
    setSaving(true);
    try {
      await updateStoryEntry(currentIndex, (entry) => ({
        ...entry,
        revealed: true,
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteStory = async () => {
    if (!currentEntry.revealed || saving) return;
    setSaving(true);
    try {
      const celKey = `story_${currentStoryDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const nextIndex = currentIndex < 5 ? currentIndex + 1 : currentIndex;

      await updateStoryEntry(
        currentIndex,
        (entry) => ({
          ...entry,
          completed: true,
        }),
        {
          currentStoryIndex: nextIndex,
          celebrationsEarned: nextCelebrations,
        }
      );

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'small',
          title: `Ιστορία ${currentStoryDef.id}/6 ολοκληρώθηκε!`,
          message: `Παρατήρησες προσεκτικά τη συμπεριφορά της ${currentStoryDef.npcName}. Κάθε ματιά στον καθρέφτη σε βοηθά να ξέρεις τι θες στις φιλίες σου.`,
          xpEarned: XP_CONFIG.GAMES.mirror_or_warning.storyStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGoToSummary = async () => {
    if (saving || !allStoriesCompleted) return;
    setSaving(true);
    try {
      const celKey = 'summary_done';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      await onSaveGameState({
        step: 2,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned) {
        await onTriggerCelebration({
          level: 'medium',
          title: 'Εξαιρετική παρατήρηση!',
          message:
            'Ολοκλήρωσες και τις 6 ιστορίες! Τώρα μπορείς να δεις καθαρά τι θέλεις να μιμείσαι και τι προτιμάς να αποφεύγεις.',
          xpEarned: XP_CONFIG.GAMES.mirror_or_warning.summaryXp,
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
        closingChoice: trimmed,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        title: 'Ολοκλήρωσες το «Καθρέφτης ή προειδοποίηση»!',
        message:
          'Ξέρεις πια τι είδους φίλη θέλεις να είσαι εσύ. Η νέα σου κάρτα προστέθηκε στη Βιβλιοθήκη σου!',
        xpEarned: alreadyEarned ? 10 : XP_CONFIG.GAMES.mirror_or_warning.milestoneXp,
        saveToLibrary: {
          gameId: 'mirror_or_warning',
          title: 'Καθρέφτης ή προειδοποίηση',
          subtitle: 'Παρατήρησα 6 συμπεριφορές και διάλεξα ποια φίλη θέλω να είμαι',
          commitmentText: trimmed,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRestartFromBeginning = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSaveGameState({
        step: 1,
        currentStoryIndex: 0,
        stories: createDefaultMirrorStories(),
        closingChoice: '',
      });
      setClosingText('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Progress */}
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

          <div className="text-xs font-medium text-stone-500 tabular-nums">
            {completedCount}/6 ιστορίες
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-4">
          Καθρέφτης ή προειδοποίηση
        </h1>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 6 ιστορίες' },
            { num: 2, label: '2. Σύνοψη' },
            { num: 3, label: '3. Κλείσιμο' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allStoriesCompleted) ||
              (item.num === 3 && (step === 3 || gameState.celebrationsEarned.includes('summary_done')));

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

      {/* STEP 1: 6 STORIES ONE AT A TIME */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Story switcher pills */}
          <div className="flex flex-wrap items-center gap-2">
            {MIRROR_STORIES.map((storyDef, idx) => {
              const entry = stories[idx];
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={storyDef.id}
                  type="button"
                  onClick={() => void onSaveGameState({ currentStoryIndex: idx })}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-bm-primary text-white border-bm-primary'
                      : entry.completed
                      ? 'bg-bm-secondary-soft text-bm-secondary-dark border-bm-secondary-border'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {entry.completed && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {storyDef.id}. {storyDef.npcName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
              {/* NPC Avatar */}
              <div className="flex flex-col items-center shrink-0">
                <div className="bg-gradient-to-b from-[#EFF6FF] to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl px-3 pt-2 pb-1">
                  <AvatarCanvas
                    avatar={currentStoryDef.avatar}
                    expression="neutral"
                    size={132}
                    interactive
                  />
                </div>
                <p className="text-sm font-bold text-stone-900 mt-2">
                  {currentStoryDef.npcName}
                </p>
                <p className="text-[11px] text-stone-500">Χαρακτήρας παιχνιδιού (NPC)</p>
              </div>

              {/* Story Body */}
              <div className="flex-1 space-y-5 w-full">
                <div>
                  <span className="inline-block text-xs font-semibold text-bm-primary mb-1">
                    Ιστορία {currentStoryDef.id} από 6 · {currentStoryDef.shortTag}
                  </span>
                  <p className="text-base sm:text-lg text-stone-800 leading-relaxed">
                    {currentStoryDef.story}
                  </p>
                </div>

                {/* 3 Choices */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-stone-600">
                    Πώς στέκεσαι απέναντι σε αυτή τη συμπεριφορά;
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {CHOICE_META.map((opt) => {
                      const selected = currentEntry.choice === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void handleSelectChoice(opt.id)}
                          className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                            selected
                              ? opt.activeClass
                              : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-bold text-stone-900">
                              {opt.label}
                            </span>
                            {selected && <CheckCircle2 className="w-4 h-4 text-stone-900 shrink-0" />}
                          </div>
                          <p className="text-xs text-stone-600">{opt.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional input when "Εξαρτάται" */}
                {currentEntry.choice === 'exartatai' && (
                  <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-2">
                    <label
                      htmlFor={`depends-note-${currentStoryDef.id}`}
                      className="block text-xs font-semibold text-stone-800"
                    >
                      Από τι εξαρτάται; (προαιρετικό)
                    </label>
                    <input
                      id={`depends-note-${currentStoryDef.id}`}
                      type="text"
                      maxLength={200}
                      value={currentEntry.dependsOnNote}
                      onChange={(e) => handleDependsNoteChange(e.target.value)}
                      placeholder="Π.χ. Αν μου το εξηγήσει νωρίς ή αν συμβαίνει μόνο μία φορά..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
                    />
                    <p className="text-[11px] text-stone-500 text-right tabular-nums">
                      {currentEntry.dependsOnNote.length}/200
                    </p>
                  </div>
                )}

                {/* Reveal Outcome button */}
                {currentEntry.choice && !currentEntry.revealed && (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleRevealOutcome()}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Δες τι συνέβη μετά
                    </button>
                  </div>
                )}

                {/* Outcome & Reflection */}
                {currentEntry.revealed && (
                  <div className="space-y-4 pt-2 border-t border-stone-100">
                    <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-5 space-y-2">
                      <p className="text-xs font-bold text-bm-secondary">
                        Τι συνέβη μετά
                      </p>
                      <p className="text-sm sm:text-base text-stone-800 leading-relaxed">
                        {currentStoryDef.outcome}
                      </p>
                    </div>

                    <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                      <p className="text-sm font-semibold text-stone-900">
                        {currentStoryDef.question}
                      </p>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={currentEntry.reflectionNote}
                        onChange={(e) => handleReflectionNoteChange(e.target.value)}
                        placeholder="Προαιρετική ιδιωτική σημείωση — μόνο εσύ τη βλέπεις..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
                      />
                      <p className="text-[11px] text-stone-500 text-right tabular-nums">
                        {currentEntry.reflectionNote.length}/300
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleCompleteStory()}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        {currentEntry.completed
                          ? currentIndex < 5
                            ? 'Συνέχεια στην επόμενη ιστορία'
                            : 'Αποθήκευση σημείωσης'
                          : currentIndex < 5
                          ? 'Ολοκλήρωση & Επόμενη ιστορία'
                          : 'Ολοκλήρωση 6ης ιστορίας'}
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      {allStoriesCompleted && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleGoToSummary()}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-bm-secondary text-white text-sm font-semibold hover:bg-[#0b7e74] transition-colors cursor-pointer"
                        >
                          Δες τη σύνοψη των 6 ιστοριών
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: 3-COLUMN SUMMARY */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
            <h2 className="text-xl font-bold text-stone-900 mb-1">
              Ο χάρτης των επιλογών σου
            </h2>
            <p className="text-sm text-stone-600 mb-6">
              Έτσι χώρισες τις 6 συμπεριφορές. Μπορείς να πατήσεις σε οποιαδήποτε κάρτα αν θες να ξαναδείς την ιστορία της.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CHOICE_META.map((col) => {
                const items = MIRROR_STORIES.filter(
                  (def, idx) => stories[idx]?.choice === col.id
                );
                return (
                  <div
                    key={col.id}
                    className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 space-y-3"
                  >
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl border text-xs font-bold ${col.columnBadgeClass}`}
                    >
                      <span>{col.label}</span>
                      <span className="tabular-nums">({items.length})</span>
                    </div>

                    {items.length === 0 ? (
                      <p className="text-xs text-stone-500 py-4">
                        Καμία ιστορία σε αυτή τη στήλη.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {items.map((def) => {
                          const entry = stories[def.id - 1];
                          return (
                            <button
                              key={def.id}
                              type="button"
                              onClick={() =>
                                void onSaveGameState({
                                  step: 1,
                                  currentStoryIndex: def.id - 1,
                                })
                              }
                              className="w-full text-left bg-white border border-stone-200 rounded-xl p-3.5 hover:border-stone-400 transition-colors cursor-pointer space-y-2"
                            >
                              <div className="flex items-center gap-3">
                                <div className="bg-[#EFF6FF] rounded-xl p-1 shrink-0">
                                  <AvatarCanvas
                                    avatar={def.avatar}
                                    expression="neutral"
                                    size={52}
                                    interactive={false}
                                  />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-stone-900">
                                    {def.npcName}
                                  </p>
                                  <p className="text-xs text-stone-600">
                                    {def.shortTag}
                                  </p>
                                </div>
                              </div>
                              {entry.dependsOnNote && (
                                <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5">
                                  Εξαρτάται: «{entry.dependsOnNote}»
                                </p>
                              )}
                              {entry.reflectionNote && (
                                <p className="text-xs text-stone-600 italic">
                                  Σκέψη σου: «{entry.reflectionNote}»
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 1 })}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Πίσω στις ιστορίες
              </button>

              <button
                type="button"
                onClick={() => void onSaveGameState({ step: 3 })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
              >
                Πάμε στο κλείσιμο
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: CLOSING */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-bm-primary-soft border border-[#FECDD3] text-bm-primary flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                Ποια από αυτές τις συμπεριφορές θες να είσαι εσύ για τις φίλες σου;
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Διάλεξε μία από τις παρακάτω ιδέες ή γράψε τη δική σου πρόταση. Μένει ιδιωτικά στο προφίλ σου.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MIRROR_STORIES.map((storyDef) => {
              const selected = closingText.trim() === storyDef.asFriendOption;
              return (
                <button
                  key={storyDef.id}
                  type="button"
                  onClick={() => setClosingText(storyDef.asFriendOption)}
                  className={`text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-stone-500 mb-1">
                    Εμπνευσμένο από την ιστορία της {storyDef.npcName}
                  </p>
                  <p className="text-sm font-medium text-stone-900 leading-relaxed">
                    {storyDef.asFriendOption}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="mirror-closing-custom"
              className="block text-xs font-semibold text-stone-700"
            >
              Ή γράψε τη δική σου φράση (έως 200 χαρακτήρες)
            </label>
            <textarea
              id="mirror-closing-custom"
              rows={2}
              maxLength={200}
              value={closingText}
              onChange={(e) => setClosingText(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Θέλω οι φίλες μου να ξέρουν ότι μπορούν να βασίζονται πάνω μου..."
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
                Πίσω στη σύνοψη
              </button>
              <button
                type="button"
                onClick={() => void handleRestartFromBeginning()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Παίξε ξανά από την αρχή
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
