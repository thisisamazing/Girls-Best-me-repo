import React from 'react';
import { HeartHandshake, X } from 'lucide-react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/45 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl sm:max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl space-y-5">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-bm-secondary-soft border border-bm-secondary-border text-bm-secondary-dark flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h2
              id="support-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Θέλω να μιλήσω με κάποιον
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Κλείσιμο"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-bm-canvas border border-slate-200 rounded-2xl p-5 space-y-3 text-sm sm:text-base text-slate-800 leading-relaxed">
          <p>
            Αν νιώθεις ότι κάτι σε βαραίνει πολύ, ή δεν νιώθεις ασφαλής, μίλα σε έναν ενήλικα που εμπιστεύεσαι: έναν γονιό, έναν συγγενή, έναν δάσκαλο.
          </p>
          <p className="font-semibold text-slate-900">
            Αν υπάρχει άμεσος κίνδυνος, κάλεσε το 112.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] py-3 rounded-2xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer"
        >
          Κλείσιμο
        </button>
      </div>
    </div>
  );
};
