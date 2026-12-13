import React from 'react';
import { HelpCircle, X } from 'lucide-react';

export interface HelpStep {
  title: string;
  description: string;
}

interface HelpModalProps {
  isOpen: boolean;
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  gameTitle,
  steps,
  exampleText,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="relative w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-3 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Κλείσιμο βοήθειας"
          className="absolute top-4 right-4 w-11 h-11 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm font-semibold text-bm-primary mb-1 pr-10">
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">{gameTitle}</span>
        </div>
        <h2 id="help-modal-title" className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
          Τι κάνω εδώ;
        </h2>

        <ol className="space-y-4 mb-6">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start gap-3.5">
              <span className="w-7 h-7 rounded-full bg-bm-primary text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {index + 1}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-0.5">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="bg-bm-canvas border border-slate-200 rounded-2xl p-4 mb-6">
          <p className="text-xs font-semibold text-slate-500 mb-1">Παράδειγμα</p>
          <p className="text-sm text-slate-700 leading-relaxed">{exampleText}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] py-3 px-6 rounded-2xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer"
        >
          Το κατάλαβα, πάμε!
        </button>
      </div>
    </div>
  );
};
