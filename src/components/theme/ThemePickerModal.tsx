import React from 'react';
import { Check, Palette, Sparkles, X } from 'lucide-react';
import { BESTME_THEMES, BestMeThemeId } from '../../config/themes';

interface ThemePickerModalProps {
  isOpen: boolean;
  selectedThemeId: BestMeThemeId;
  onSelectTheme: (id: BestMeThemeId) => void;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  isOpen,
  selectedThemeId,
  onSelectTheme,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/45 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-picker-title"
    >
      <div className="relative w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        {/* Mobile bottom-sheet handle */}
        <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-bm-primary-soft text-bm-primary flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="theme-picker-title"
                className="text-lg sm:text-xl font-bold text-slate-900"
              >
                Διάλεξε εμφάνιση & χρώματα
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Πάτα μια επιλογή για να τη δεις αμέσως ζωντανά στην οθόνη σου
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Κλείσιμο"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {BESTME_THEMES.map((theme) => {
            const isActive = theme.id === selectedThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className={`text-left rounded-2xl p-4 border-2 transition-all active:scale-[0.98] cursor-pointer ${
                  isActive
                    ? 'border-slate-900 shadow-md bg-white'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                {/* Live mini app preview strip */}
                <div
                  className="rounded-xl p-3 mb-3 border border-slate-200/70"
                  style={{
                    background: `linear-gradient(135deg, ${theme.heroGlowA} 0%, ${theme.canvas} 55%, ${theme.heroGlowB} 100%)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[11px] font-bold text-slate-800">
                      BestMe
                    </span>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md text-white"
                      style={{ backgroundColor: theme.secondary }}
                    >
                      +40 XP
                    </span>
                  </div>
                  <div className="bg-white/95 rounded-lg p-2.5 border border-white shadow-xs flex items-center justify-between gap-2">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="h-2 w-16 rounded-full bg-slate-800/80" />
                      <div className="h-1.5 w-24 rounded-full bg-slate-300" />
                    </div>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shrink-0"
                      style={{ backgroundColor: theme.primary }}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      Παίξε
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {theme.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {theme.subtitle}
                    </p>
                  </div>

                  {isActive && (
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                {/* Color swatches */}
                <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    {theme.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-slate-300/80 shadow-2xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {theme.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[46px] py-3 px-6 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.99] transition-all cursor-pointer"
        >
          Κράτησε αυτή την εμφάνιση
        </button>
      </div>
    </div>
  );
};
