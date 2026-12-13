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
      ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        {isIOS && !isInstallable ? (
          <Share className="w-4 h-4 text-bm-primary" />
        ) : (
          <Download className="w-4 h-4 text-bm-primary" />
        )}
        <span>Εγκατάσταση στο κινητό</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl sm:max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl text-left">
            <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-3 sm:hidden" />

            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-bm-primary-soft text-bm-primary flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="pwa-install-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    Άνοιξε το BestMe σε πλήρη οθόνη
                  </h2>
                  <p className="text-xs text-slate-500">
                    Σαν κανονική εφαρμογή στην αρχική οθόνη του κινητού
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Κλείσιμο"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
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
                <ol className="space-y-2.5 bg-bm-canvas border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm">
                  <li>
                    <strong>1.</strong> Άνοιξε τον σύνδεσμο στον{' '}
                    <strong>Safari</strong> (όχι μέσα από το Google AI Studio ή το
                    Messenger/Viber).
                  </li>
                  <li>
                    <strong>2.</strong> Πάτα το εικονίδιο{' '}
                    <strong>Κοινοποίηση (Share)</strong>{' '}
                    <span className="inline-block align-middle">
                      <Share className="w-3.5 h-3.5 inline text-bm-secondary" />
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
                <ol className="space-y-2.5 bg-bm-canvas border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm">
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

              <p className="text-xs text-slate-500">
                Έπειτα άνοιξε το BestMe από το νέο εικονίδιο στην αρχική οθόνη του
                κινητού — θα ανοίγει πάντα 100% σε πλήρη οθόνη!
              </p>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full min-h-[46px] py-3 px-5 rounded-2xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover active:scale-[0.99] transition-all cursor-pointer"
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
