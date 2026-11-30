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
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h2
              id="support-modal-title"
              className="text-lg font-bold text-stone-900"
            >
              Θέλω να μιλήσω με κάποιον
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Κλείσιμο"
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-5 space-y-3 text-sm sm:text-base text-stone-800 leading-relaxed">
          <p>
            Αν νιώθεις ότι κάτι σε βαραίνει πολύ, ή δεν νιώθεις ασφαλής, μίλα σε έναν ενήλικα που εμπιστεύεσαι: έναν γονιό, έναν συγγενή, έναν δάσκαλο.
          </p>
          <p className="font-semibold text-stone-900">
            Αν υπάρχει άμεσος κίνδυνος, κάλεσε το 112.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Κλείσιμο
        </button>
      </div>
    </div>
  );
};
