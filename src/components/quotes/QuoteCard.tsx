import React, { useState } from 'react';
import { Heart, Info, Quote } from 'lucide-react';
import { QuoteConfidence } from '../../types';
import {
  CONFIDENCE_B_NOTICE,
  THEME_LABELS_EL,
  formatQuoteAuthor,
} from '../../utils/quotes';

interface QuoteCardProps {
  text: string;
  author: string;
  confidence: QuoteConfidence | string;
  theme?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  compact?: boolean;
}

export const QuoteCard: React.FC<QuoteCardProps> = ({
  text,
  author,
  confidence,
  theme,
  isFavorite,
  onToggleFavorite,
  compact = false,
}) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const formattedAuthor = formatQuoteAuthor(author, confidence);
  const themeLabel = theme ? THEME_LABELS_EL[theme] || theme : '';

  return (
    <div
      className={`bg-bm-canvas border border-stone-200 rounded-2xl text-left ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-bm-secondary">
          <Quote className="w-3.5 h-3.5 shrink-0" />
          <span>{themeLabel ? `Απόφθεγμα · ${themeLabel}` : 'Απόφθεγμα'}</span>
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Αφαίρεση από αγαπημένα' : 'Προσθήκη στα αγαπημένα'}
            className={`p-1.5 rounded-full transition-colors cursor-pointer shrink-0 ${
              isFavorite
                ? 'text-bm-primary bg-bm-primary-soft'
                : 'text-stone-400 hover:text-bm-primary hover:bg-stone-100'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <p
        className={`text-stone-900 font-medium leading-relaxed ${
          compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
        }`}
      >
        «{text}»
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
        <span>— {formattedAuthor}</span>
        {confidence === 'Β' && (
          <button
            type="button"
            onClick={() => setInfoOpen((prev) => !prev)}
            aria-label="Πληροφορία πηγής"
            aria-expanded={infoOpen}
            className="inline-flex items-center justify-center w-5 h-5 rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {confidence === 'Β' && infoOpen && (
        <p className="mt-2 text-[11px] text-stone-600 bg-white border border-stone-200 rounded-xl px-3 py-2 leading-relaxed">
          {CONFIDENCE_B_NOTICE}
        </p>
      )}
    </div>
  );
};
