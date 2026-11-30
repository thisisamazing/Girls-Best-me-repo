import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'secondary' | 'primary';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'secondary',
}) => {
  const { isInstallable, isInstalled, isIOS, isEmbedded, promptInstall } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Never show once launched in full-screen standalone mode
  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable && !isEmbedded) {
      const accepted = await promptInstall();
      if (!accepted) {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        {isIOS && !isInstallable ? (
          <Share className="w-4 h-4 text-[#E05A47]" />
        ) : (
          <Download className="w-4 h-4 text-[#E05A47]" />
        )}
        <span>Πλήρης οθόνη (Εγκατάσταση)</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-xl text-left">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FFE8E2] text-[#E05A47] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="pwa-install-title"
                    className="text-lg font-bold text-stone-900"
                  >
                    Άνοιξε το BestMe σε πλήρη οθόνη
                  </h2>
                  <p className="text-xs text-stone-500">
                    Σαν κανονική εφαρμογή στην αρχική οθόνη του κινητού
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Κλείσιμο"
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-stone-700 leading-relaxed">
              {isEmbedded && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-950">
                  <p className="font-bold mb-1">
                    Βλέπεις την εφαρμογή μέσα από προεπισκόπηση
                  </p>
                  <p>
                    Για να εξαφανιστεί το πλαίσιο του Google AI Studio, άνοιξε πρώτα
                    τη σελίδα σε δική της καρτέλα (από το κουμπί{' '}
                    <strong>Άνοιγμα σε νέα καρτέλα ↗</strong> ή από τον σύνδεσμο
                    κοινής χρήσης / Deploy) στον Safari ή στον Chrome του κινητού.
                  </p>
                </div>
              )}

              {isIOS ? (
                <ol className="space-y-2.5 bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4 text-xs sm:text-sm">
                  <li>
                    <strong>1.</strong> Άνοιξε τον σύνδεσμο στον{' '}
                    <strong>Safari</strong> (όχι μέσα από το Google AI Studio ή το
                    Messenger/Viber).
                  </li>
                  <li>
                    <strong>2.</strong> Πάτα το εικονίδιο{' '}
                    <strong>Κοινοποίηση (Share)</strong>{' '}
                    <span className="inline-block align-middle">
                      <Share className="w-3.5 h-3.5 inline text-[#0D9488]" />
                    </span>{' '}
                    στο κάτω μέρος της οθόνης.
                  </li>
                  <li>
                    <strong>3.</strong> Επίλεξε{' '}
                    <strong>«Προσθήκη στην οθόνη Αφετηρίας»</strong> και πάτα{' '}
                    <strong>Προσθήκη</strong>.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4 text-xs sm:text-sm">
                  <li>
                    <strong>1.</strong> Άνοιξε τον σύνδεσμο απευθείας στον{' '}
                    <strong>Chrome</strong> (όχι μέσα από το Google AI Studio).
                  </li>
                  <li>
                    <strong>2.</strong> Πάτα τις <strong>3 τελείες (⋮)</strong> πάνω
                    δεξιά στον browser.
                  </li>
                  <li>
                    <strong>3.</strong> Διάλεξε{' '}
                    <strong>«Εγκατάσταση εφαρμογής»</strong> ή{' '}
                    <strong>«Προσθήκη στην αρχική οθόνη»</strong>.
                  </li>
                </ol>
              )}

              <p className="text-xs text-stone-500">
                Έπειτα άνοιξε το BestMe από το νέο εικονίδιο στην αρχική οθόνη του
                κινητού — θα ανοίγει πάντα 100% σε πλήρη οθόνη!
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-5 py-2.5 rounded-xl bg-[#E05A47] text-white text-xs font-semibold hover:bg-[#c94b39] transition-colors cursor-pointer"
              >
                Κατάλαβα
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
