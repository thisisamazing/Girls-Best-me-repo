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
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="relative w-full max-w-lg bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Κλείσιμο βοήθειας"
          className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#E05A47] mb-1">
          <HelpCircle className="w-4 h-4" />
          <span>{gameTitle}</span>
        </div>
        <h2 id="help-modal-title" className="text-2xl font-bold text-stone-900 mb-5">
          Τι κάνω εδώ;
        </h2>

        <ol className="space-y-4 mb-6">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start gap-3.5">
              <span className="w-7 h-7 rounded-full bg-stone-900 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {index + 1}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{step.title}</h3>
                <p className="text-sm text-stone-600 leading-relaxed mt-0.5">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4 mb-6">
          <p className="text-xs font-semibold text-stone-500 mb-1">Παράδειγμα</p>
          <p className="text-sm text-stone-700 leading-relaxed">{exampleText}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-6 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Το κατάλαβα, πάμε!
        </button>
      </div>
    </div>
  );
};
