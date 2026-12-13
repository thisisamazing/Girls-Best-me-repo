import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CelebrationPayload, InnerCriticState } from '../../types';
import { XP_CONFIG } from '../../config/xpConfig';
import {
  CriticChoiceOption,
  INNER_CRITIC_ROUNDS,
  VERBATIM_NOT_YET_CARD,
  getShuffledCriticOptions,
} from './data';

interface InnerCriticGameProps {
  gameState: InnerCriticState;
  onSaveGameState: (patch: Partial<InnerCriticState>) => Promise<void>;
  onTriggerCelebration: (payload: CelebrationPayload) => Promise<void>;
  onExitToHub: () => void;
}

const CriticCartoon: React.FC<{ sizeLevel: number }> = ({ sizeLevel }) => {
  // sizeLevel 1..10 -> visual scale 0.55 .. 1.28
  const clamped = Math.max(1, Math.min(10, sizeLevel));
  const scale = 0.52 + ((clamped - 1) / 9) * 0.76;

  return (
    <div className="flex flex-col items-center justify-center h-48 sm:h-52">
      <div
        className="transition-transform duration-500 ease-out"
        style={{ transform: `scale(${scale})` }}
      >
        <svg
          width="140"
          height="140"
          viewBox="0 0 140 140"
          fill="none"
          aria-label="Καρτούν Εσωτερικός Κριτής"
        >
          {/* Soft shadow */}
          <ellipse cx="70" cy="128" rx="42" ry="7" fill="#E7E5E4" />
          {/* Spiky cloud body representing inner chatter */}
          <path
            d="M70 16 C83 14 94 23 102 31 C115 35 123 48 120 62 C126 75 119 92 106 99 C99 113 84 119 70 116 C56 119 41 113 34 99 C21 92 14 75 20 62 C17 48 25 35 38 31 C46 23 57 14 70 16 Z"
            fill="#6366F1"
            stroke="#312E81"
            strokeWidth="3"
          />
          {/* Inner highlight */}
          <ellipse cx="58" cy="48" rx="22" ry="14" fill="#818CF8" opacity="0.45" />
          {/* Cartoon brows & eyes */}
          <path d="M44 52 L60 58" stroke="#1E1B4B" strokeWidth="4" strokeLinecap="round" />
          <path d="M96 52 L80 58" stroke="#1E1B4B" strokeWidth="4" strokeLinecap="round" />
          <circle cx="53" cy="64" r="6" fill="#FFFFFF" />
          <circle cx="87" cy="64" r="6" fill="#FFFFFF" />
          <circle cx="54" cy="64" r="3" fill="#1E1B4B" />
          <circle cx="86" cy="64" r="3" fill="#1E1B4B" />
          {/* Grumpy wavy mouth */}
          <path
            d="M52 86 Q61 80 70 86 Q79 92 88 85"
            stroke="#1E1B4B"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Tiny megaphone */}
          <path d="M104 72 L126 62 L126 84 L104 76 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
        </svg>
      </div>
      <p className="text-[11px] font-semibold text-stone-500 mt-1 tabular-nums">
        Μέγεθος εσωτερικής φωνούλας: {clamped}/10
      </p>
    </div>
  );
};

export const InnerCriticGame: React.FC<InnerCriticGameProps> = ({
  gameState,
  onSaveGameState,
  onTriggerCelebration,
  onExitToHub,
}) => {
  const step = Math.max(1, Math.min(3, gameState.step || 1));
  const currentRound = Math.max(0, Math.min(4, gameState.currentRound || 0));
  const criticSize = Math.max(1, Math.min(10, gameState.criticSize || 5));
  const completedRounds = gameState.completedRounds || [];

  const roundDef = INNER_CRITIC_ROUNDS[currentRound];
  const shuffledOptions = getShuffledCriticOptions(roundDef.id, roundDef.options);

  const [lastChoice, setLastChoice] = useState<CriticChoiceOption | null>(null);
  const [saving, setSaving] = useState(false);

  const [mostFrequentId, setMostFrequentId] = useState(
    gameState.mostFrequentPhraseId || ''
  );
  const [friendReplyNote, setFriendReplyNote] = useState(
    gameState.friendReplyNote || ''
  );

  const allRoundsCompleted = completedRounds.length >= 5;

  const handleChooseOption = async (option: CriticChoiceOption) => {
    if (saving) return;
    setSaving(true);
    try {
      const nextSize = Math.max(1, Math.min(10, criticSize + option.sizeDelta));
      const nextChoices = [...(gameState.roundChoices || [])];
      nextChoices[currentRound] = option.id;

      const nextCompleted = completedRounds.includes(currentRound)
        ? completedRounds
        : [...completedRounds, currentRound];

      const celKey = `round_${roundDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      setLastChoice(option);

      await onSaveGameState({
        criticSize: nextSize,
        roundChoices: nextChoices.slice(0, 5),
        completedRounds: nextCompleted,
        celebrationsEarned: nextCelebrations,
      });

      if (!alreadyEarned && option.type !== 'agree') {
        await onTriggerCelebration({
          level: 'small',
          gameId: 'inner_critic',
          title: `Γύρος ${roundDef.id}/5 — Μίκρυνες τον Κριτή!`,
          message:
            option.sizeDelta < 0
              ? 'Απάντησες στη φωνούλα με ρεαλισμό ή καλοσύνη και έχασε τη δύναμή της.'
              : 'Κράτησες την ψυχραιμία σου και προχώρησες.',
          xpEarned: XP_CONFIG.GAMES.inner_critic.roundStepXp,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRetryRound = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const retryKey = `retry_r_${roundDef.id}`;
      const alreadyEarned = gameState.celebrationsEarned.includes(retryKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, retryKey];

      setLastChoice(null);
      await onSaveGameState({
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'small',
        gameId: 'inner_critic',
        title: 'Δοκιμάζεις ξανά — αυτό μετράει!',
        message:
          'Το να αλλάζεις τρόπο απάντησης στη φωνούλα μέσα σου θέλει εξάσκηση. Διάλεξε όποια άλλη κάρτα θες.',
        xpEarned: alreadyEarned ? 0 : XP_CONFIG.GAMES.inner_critic.retryStepXp,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleNextRoundOrSummary = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setLastChoice(null);
      if (currentRound < 4) {
        await onSaveGameState({ currentRound: currentRound + 1 });
      } else {
        const celKey = 'rounds_done';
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
            gameId: 'inner_critic',
            title: 'Αντιμετώπισες και τις 5 φράσεις!',
            message:
              'Είδες πώς οι σκέψεις σου αλλάζουν όταν προσθέτεις ένα «ακόμα» ή μιλάς στον εαυτό σου σαν σε φίλη.',
            xpEarned: XP_CONFIG.GAMES.inner_critic.summaryXp,
          });
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFinishClosing = async () => {
    if (saving || !mostFrequentId) return;
    setSaving(true);
    try {
      const celKey = 'big_milestone';
      const alreadyEarned = gameState.celebrationsEarned.includes(celKey);
      const nextCelebrations = alreadyEarned
        ? gameState.celebrationsEarned
        : [...gameState.celebrationsEarned, celKey];

      const chosenPhrase =
        INNER_CRITIC_ROUNDS.find((r) => r.phraseId === mostFrequentId)?.criticSentence ||
        '';
      const trimmedNote = friendReplyNote.trim().slice(0, 200);

      await onSaveGameState({
        step: 3,
        mostFrequentPhraseId: mostFrequentId,
        friendReplyNote: trimmedNote,
        celebrationsEarned: nextCelebrations,
      });

      await onTriggerCelebration({
        level: 'big',
        gameId: 'inner_critic',
        title: 'Ο Εσωτερικός Κριτής — Ολοκληρώθηκε!',
        message:
          'Θυμήσου: ό,τι σου λέει ο εσωτερικός κριτής είναι απλώς μια σκέψη, όχι η αλήθεια. Η κάρτα σου μπήκε στη Βιβλιοθήκη!',
        xpEarned: alreadyEarned ? 10 : XP_CONFIG.GAMES.inner_critic.milestoneXp,
        saveToLibrary: {
          gameId: 'inner_critic',
          title: 'Ο Εσωτερικός Κριτής',
          subtitle: VERBATIM_NOT_YET_CARD,
          commitmentText:
            trimmedNote ||
            `Όταν ακούω ${chosenPhrase}, μιλάω στον εαυτό μου όπως σε μια καλή φίλη.`,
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
      setLastChoice(null);
      setMostFrequentId('');
      setFriendReplyNote('');
      await onSaveGameState({
        step: 1,
        currentRound: 0,
        criticSize: 5,
        roundChoices: [],
        completedRounds: [],
        mostFrequentPhraseId: '',
        friendReplyNote: '',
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
            {completedRounds.length}/5 γύροι
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mb-3">
          Ο Εσωτερικός Κριτής
        </h1>

        <p className="text-xs text-stone-600 mb-4">
          Ο Εσωτερικός Κριτής είναι η δική μας εσωτερική φωνούλα αμφιβολίας — όχι κάποιο άλλο πρόσωπο. Δες πώς αντιδρά ανάλογα με το τι της απαντάς!
        </p>

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1, label: '1. Οι 5 γύροι' },
            { num: 2, label: '2. Η φιλική απάντηση' },
            { num: 3, label: '3. Ολοκλήρωση' },
          ].map((item) => {
            const active = step === item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && allRoundsCompleted) ||
              (item.num === 3 &&
                (step === 3 || gameState.celebrationsEarned.includes('big_milestone')));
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

      {/* Info Card (Verbatim) */}
      <div className="bg-[#EFF6FF] border border-blue-200 rounded-2xl p-4 flex items-center gap-3">
        <Lightbulb className="w-5 h-5 text-blue-700 shrink-0" />
        <p className="text-sm font-semibold text-stone-900">
          «{VERBATIM_NOT_YET_CARD}»
        </p>
      </div>

      {/* STEP 1: 5 ROUNDS */}
      {step === 1 && (
        <div className="space-y-5">
          {/* Round progress pills */}
          <div className="flex flex-wrap gap-2">
            {INNER_CRITIC_ROUNDS.map((r, idx) => {
              const isDone = completedRounds.includes(idx);
              const isCurrent = idx === currentRound;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setLastChoice(null);
                    void onSaveGameState({ currentRound: idx });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-bm-primary text-white border-bm-primary'
                      : isDone
                      ? 'bg-bm-secondary-soft text-bm-secondary-dark border-bm-secondary-border'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {isDone && <Check className="w-3.5 h-3.5" />}
                  <span>Γύρος {r.id}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 bg-bm-canvas border border-stone-200 rounded-2xl p-4">
                <CriticCartoon sizeLevel={criticSize} />
              </div>

              <div className="md:col-span-7 space-y-3">
                <span className="text-xs font-bold text-bm-primary">
                  Γύρος {roundDef.id} από 5 · Η εσωτερική φωνούλα λέει:
                </span>
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5">
                  <p className="text-lg sm:text-xl font-bold text-stone-900 leading-relaxed">
                    {roundDef.criticSentence}
                  </p>
                </div>

                {lastChoice && (
                  <div
                    className={`rounded-2xl p-4 border space-y-3 ${
                      lastChoice.type === 'agree'
                        ? 'bg-amber-50 border-amber-200'
                        : lastChoice.sizeDelta < 0
                        ? 'bg-bm-secondary-soft border-bm-secondary-border'
                        : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <p className="text-sm font-medium text-stone-900">
                      {lastChoice.reaction}
                    </p>

                    {lastChoice.type === 'agree' && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <p className="text-xs font-bold text-amber-900">
                          Θες να το δοκιμάσεις με άλλη απάντηση;
                        </p>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRetryRound()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Δοκίμασε άλλη απάντηση
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-stone-100">
              <p className="text-xs font-semibold text-stone-600">
                Τι απαντάς στον Εσωτερικό Κριτή;
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {shuffledOptions.map((opt) => {
                  const isSelected =
                    lastChoice?.id === opt.id ||
                    gameState.roundChoices?.[currentRound] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={saving}
                      onClick={() => void handleChooseOption(opt)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? opt.sizeDelta < 0
                            ? 'border-bm-secondary bg-bm-secondary-soft'
                            : opt.type === 'agree'
                            ? 'border-amber-400 bg-amber-50'
                            : 'border-stone-500 bg-stone-50'
                          : 'border-stone-200 bg-white hover:border-bm-primary'
                      }`}
                    >
                      <p className="text-sm font-medium text-stone-900 leading-relaxed">
                        {opt.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-stone-500">
                Μπορείς να αλλάξεις απάντηση όσες φορές θέλεις.
              </span>

              {(completedRounds.includes(currentRound) || lastChoice) && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleNextRoundOrSummary()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                >
                  {currentRound < 4
                    ? 'Επόμενη φράση'
                    : 'Συνέχεια στο κλείσιμο'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: CLOSING REFLECTION */}
      {step === 2 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-3xl mx-auto space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 mb-1">
              Ποια φράση του Κριτή ακούς πιο συχνά;
            </h2>
            <p className="text-sm text-stone-600">
              Διάλεξε τη φράση που εμφανίζεται πιο συχνά στις δικές σου σκέψεις.
            </p>
          </div>

          <div className="space-y-2.5">
            {INNER_CRITIC_ROUNDS.map((r) => {
              const selected = mostFrequentId === r.phraseId;
              return (
                <button
                  key={r.phraseId}
                  type="button"
                  onClick={() => setMostFrequentId(r.phraseId)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-bm-secondary bg-bm-secondary-soft'
                      : 'border-stone-200 bg-bm-canvas hover:border-stone-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-stone-900">
                    {r.criticSentence}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-2 border-t border-stone-100">
            <label
              htmlFor="friend-reply-note"
              className="block text-sm font-bold text-stone-900"
            >
              Τι θα της έλεγες σαν φίλη; (προαιρετικό, ιδιωτικό)
            </label>
            <textarea
              id="friend-reply-note"
              rows={3}
              maxLength={200}
              value={friendReplyNote}
              onChange={(e) => setFriendReplyNote(e.target.value.slice(0, 200))}
              placeholder="Π.χ. Δεν χρειάζεται να το κάνεις τέλεια, σημασία έχει ότι προσπαθείς."
              className="w-full px-4 py-3 rounded-xl bg-bm-canvas border border-stone-200 text-sm text-stone-900 focus:outline-none focus:border-stone-900 resize-none"
            />
            <p className="text-[11px] text-stone-500 text-right tabular-nums">
              {friendReplyNote.length}/200
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => void onSaveGameState({ step: 1 })}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Πίσω στους γύρους
            </button>

            <button
              type="button"
              disabled={!mostFrequentId || saving}
              onClick={() => void handleFinishClosing()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Αποθήκευση & Μεγάλος Εορτασμός
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: DONE */}
      {step === 3 && (
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto text-center space-y-5">
          <CriticCartoon sizeLevel={Math.min(3, criticSize)} />
          <h2 className="text-2xl font-bold text-stone-900">
            Τον μίκρυνες!
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            «{VERBATIM_NOT_YET_CARD}»
          </p>
          {gameState.friendReplyNote && (
            <div className="bg-bm-canvas border border-stone-200 rounded-2xl p-4 text-sm text-stone-800">
              <p className="text-xs font-bold text-stone-500 mb-1">
                Η φιλική σου απάντηση:
              </p>
              <p>«{gameState.friendReplyNote}»</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onExitToHub}
              className="px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
            >
              Πίσω στα παιχνίδια
            </button>
            <button
              type="button"
              onClick={() => void handleRestart()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Παίξε ξανά
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
