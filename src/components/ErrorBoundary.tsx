import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Κάτι πήγε στραβά.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('BestMe ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Παρουσιάστηκε ένα απρόσμενο πρόβλημα. Δοκίμασε να ανανεώσεις τη σελίδα.';
      if (this.state.errorMessage.includes('PERMISSION_DENIED') || this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'Δεν υπάρχει πρόσβαση σε αυτά τα δεδομένα. Βεβαιώσου ότι έχεις συνδεθεί με προσκεκλημένο λογαριασμό.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'Το ημερήσιο όριο χρήσης της βάσης δεδομένων εξαντλήθηκε. Θα επανέλθει αύριο.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-bm-canvas px-4 py-12">
          <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-stone-900 mb-2">
              Ωχ! Κάτι σταμάτησε
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed mb-6">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-medium hover:bg-bm-primary-hover transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Ανανέωση σελίδας
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
