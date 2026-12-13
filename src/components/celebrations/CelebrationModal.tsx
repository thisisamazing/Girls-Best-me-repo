import React, { useEffect, useState } from 'react';
import { BookMarked, Crown, Sparkles, X } from 'lucide-react';
import { AvatarConfig, AvatarExpression, CelebrationPayload } from '../../types';
import { AvatarCanvas } from '../avatar/AvatarCanvas';
import { QuoteCard } from '../quotes/QuoteCard';

interface CelebrationModalProps {
  celebration: CelebrationPayload | null;
  avatar: AvatarConfig;
  favoriteQuoteIds?: number[];
  onToggleFavoriteQuote?: (quoteId: number) => void;
  onClose: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', color: '#FF493C' },
  { left: '18%', delay: '0.25s', color: '#00B894' },
  { left: '29%', delay: '0.12s', color: '#FFA800' },
  { left: '42%', delay: '0.4s', color: '#3B49DF' },
  { left: '55%', delay: '0.08s', color: '#FF493C' },
  { left: '68%', delay: '0.32s', color: '#00B894' },
  { left: '79%', delay: '0.18s', color: '#FFA800' },
  { left: '90%', delay: '0.45s', color: '#EC2F89' },
];

const FUNNY_EXPRESSIONS: AvatarExpression[] = [
  'crown-funny-1',
  'crown-funny-2',
  'crown-funny-3',
];

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  celebration,
  avatar,
  favoriteQuoteIds = [],
  onToggleFavoriteQuote,
  onClose,
}) => {
  const [funnyIndex, setFunnyIndex] = useState(0);

  useEffect(() => {
    if (!celebration || celebration.level !== 'big') return;
    const timer = setInterval(() => {
      setFunnyIndex((prev) => (prev + 1) % FUNNY_EXPRESSIONS.length);
    }, 1050);
    return () => clearInterval(timer);
  }, [celebration]);

  if (!celebration) return null;

  const expression: AvatarExpression =
    celebration.level === 'small'
      ? 'happy'
      : celebration.level === 'medium'
      ? 'dance'
      : FUNNY_EXPRESSIONS[funnyIndex];

  const levelBadgeText =
    celebration.level === 'small'
      ? 'Μικρή νίκη βήματος'
      : celebration.level === 'medium'
      ? 'Ολοκλήρωση ενότητας'
      : 'Μεγάλο ορόσημο!';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
    >
      <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center shadow-2xl">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-3 sm:hidden" />

        {/* Confetti for small & big */}
        {(celebration.level === 'small' || celebration.level === 'big') && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                className="animate-bestme-confetti absolute top-0 w-2.5 h-4 rounded-xs"
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  backgroundColor: piece.color,
                }}
              />
            ))}
          </div>
        )}

        {/* Fireworks bursts for big */}
        {celebration.level === 'big' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="animate-bestme-firework absolute top-10 left-8 w-16 h-16 rounded-full border-4 border-dashed border-amber-400/80" />
            <span
              className="animate-bestme-firework absolute top-14 right-8 w-20 h-20 rounded-full border-4 border-dashed border-bm-primary/70"
              style={{ animationDelay: '0.5s' }}
            />
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Κλείσιμο"
          className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative z-10 flex flex-col items-center">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-bm-secondary-dark mb-2">
            {celebration.level === 'big' ? (
              <Crown className="w-4 h-4 text-amber-500" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{levelBadgeText}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">+{celebration.xpEarned} XP</span>
          </div>

          <div
            className="my-1 rounded-2xl px-4 py-1 border border-slate-200/70"
            style={{
              background:
                'linear-gradient(180deg, var(--bm-hero-glow-b) 0%, var(--bm-hero-glow-a) 100%)',
            }}
          >
            <AvatarCanvas
              avatar={avatar}
              expression={expression}
              size={148}
              showCrown={celebration.level === 'big'}
              interactive
            />
          </div>

          {/* Quote card directly under the avatar */}
          {celebration.quote && (
            <div className="w-full mt-4">
              <QuoteCard
                text={celebration.quote.text}
                author={celebration.quote.author}
                confidence={celebration.quote.confidence}
                theme={celebration.quote.theme}
                isFavorite={favoriteQuoteIds.includes(celebration.quote.id)}
                onToggleFavorite={
                  onToggleFavoriteQuote
                    ? () => onToggleFavoriteQuote(celebration.quote!.id)
                    : undefined
                }
                compact
              />
            </div>
          )}

          <h2 id="celebration-title" className="text-xl sm:text-2xl font-bold text-slate-900 mt-4 mb-1.5">
            {celebration.title}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            {celebration.message}
          </p>

          {celebration.saveToLibrary && (
            <div className="w-full bg-bm-canvas border border-slate-200 rounded-2xl px-4 py-3 mb-5 flex items-center justify-center gap-2 text-xs font-medium text-slate-700">
              <BookMarked className="w-4 h-4 text-bm-primary shrink-0" />
              <span>Αποθηκεύτηκε νέα κάρτα στη Βιβλιοθήκη σου!</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] py-3 px-6 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.99] transition-all cursor-pointer"
          >
            Συνέχεια
          </button>
        </div>
      </div>
    </div>
  );
};
