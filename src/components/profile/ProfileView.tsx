import React, { useState } from 'react';
import { Award, Check, LogOut, MailPlus, Palette, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { BESTME_THEMES, BestMeThemeId } from '../../config/themes';
import { InvitedEmailEntry, PlayerProfile } from '../../types';
import { AvatarCanvas } from '../avatar/AvatarCanvas';

interface ProfileViewProps {
  profile: PlayerProfile;
  userEmail: string;
  isOrganizer: boolean;
  invitedEmails: InvitedEmailEntry[];
  selectedThemeId: BestMeThemeId;
  onSelectTheme: (id: BestMeThemeId) => void;
  onInviteEmail: (email: string, label: string) => Promise<void>;
  onRemoveInvite: (email: string) => Promise<void>;
  onEditAvatar: () => void;
  onSignOut: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  userEmail,
  isOrganizer,
  invitedEmails,
  selectedThemeId,
  onSelectTheme,
  onInviteEmail,
  onRemoveInvite,
  onEditAvatar,
  onSignOut,
}) => {
  const [newEmail, setNewEmail] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  const xpInCurrentLevel = profile.xp % 100;
  const nextLevelTarget = 100;

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError('');
    const normalized = newEmail.trim().toLowerCase();
    const labelTrimmed = newLabel.trim() || 'Παίκτρια';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      setInviteError('Γράψε ένα έγκυρο email (π.χ. name@gmail.com).');
      return;
    }
    setSubmitting(true);
    try {
      await onInviteEmail(normalized, labelTrimmed);
      setNewEmail('');
      setNewLabel('');
    } catch {
      setInviteError('Δεν μπόρεσε να προστεθεί το email. Έλεγξε τη μορφή του.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Main Profile Summary */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)]">
        <div className="shrink-0 flex flex-col items-center">
          <div
            className="border border-slate-200/80 rounded-2xl px-3 pt-2 pb-1"
            style={{
              background:
                'linear-gradient(180deg, var(--bm-hero-glow-b) 0%, var(--bm-hero-glow-a) 100%)',
            }}
          >
            <AvatarCanvas avatar={profile.avatar} expression="happy" size={118} interactive />
          </div>
          <button
            type="button"
            onClick={onEditAvatar}
            className="mt-2.5 min-h-[36px] px-3 text-xs font-semibold text-bm-primary hover:underline cursor-pointer"
          >
            Αλλαγή Avatar
          </button>
        </div>

        <div className="flex-1 w-full text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <h1 className="text-2xl font-bold text-slate-900">{profile.displayName}</h1>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer self-center sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Αποσύνδεση
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 mb-5">
            <span>Επίπεδο {profile.level}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-bm-secondary-dark tabular-nums">
              {profile.xp} XP συνολικά
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[220px]">{userEmail}</span>
          </div>

          {/* XP Progress Bar */}
          <div className="bg-bm-canvas border border-slate-200/80 rounded-2xl p-4 mb-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Award className="w-4 h-4 text-bm-secondary" />
                Πρόοδος στο επόμενο επίπεδο
              </span>
              <span className="font-mono tabular-nums text-slate-600">
                {xpInCurrentLevel} / {nextLevelTarget} XP
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-bm-secondary rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, xpInCurrentLevel)}%` }}
              />
            </div>
          </div>

          {profile.closingCommitment && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-xs font-semibold text-slate-500 mb-1">
                Η αξία που διάλεξες να ζεις περισσότερο
              </p>
              <p className="text-sm text-slate-900 leading-relaxed">
                «{profile.closingCommitment}»
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Appearance / Color Theme Selector */}
      <section className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-7 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-bm-primary-soft text-bm-primary flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Εμφάνιση & Χρώματα
            </h2>
            <p className="text-xs text-slate-500">
              Διάλεξε το στυλ που σου αρέσει περισσότερο στο κινητό
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BESTME_THEMES.map((theme) => {
            const isActive = theme.id === selectedThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all active:scale-[0.98] cursor-pointer min-h-[56px] ${
                  isActive
                    ? 'border-slate-900 bg-white shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/40'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{theme.name}</p>
                  <p className="text-xs text-slate-500 truncate">{theme.badge}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center -space-x-1">
                    {theme.swatches.slice(1).map((hex, idx) => (
                      <span
                        key={idx}
                        className="w-5 h-5 rounded-full border-2 border-white shadow-2xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {isActive && (
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy Notice Card */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-2xl bg-bm-secondary/12 text-bm-secondary flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Ο χώρος σου είναι απόλυτα ιδιωτικός
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Οι αξίες, οι φίλες-χαρακτήρες, οι σκέψεις και η Βιβλιοθήκη σου αποθηκεύονται μόνο για τον δικό σου λογαριασμό. Κανένας άλλος παίκτης — ούτε καν ο διαχειριστής των προσκλήσεων — δεν μπορεί να δει τα δεδομένα σου.
          </p>
        </div>
      </div>

      {/* Organizer-only Invite Allow-List Manager */}
      {isOrganizer && (
        <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-bm-primary mb-1">
              <UserCheck className="w-4 h-4" />
              <span>Διαχείριση Προσκλήσεων (Μόνο για εσένα)</span>
            </div>
            <h2 className="text-xl font-bold text-stone-900">
              Λίστα Προσκεκλημένων Email
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Πρόσθεσε τα Google email των δύο κοριτσιών. Μόνο αυτά τα email (και το δικό σου) επιτρέπεται να μπουν στο BestMe. Δεν βλέπεις τα δεδομένα τους — ελέγχεις μόνο την πρόσβαση.
            </p>
          </div>

          <form onSubmit={handleInviteSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="email.koritsiou@gmail.com"
              className="sm:col-span-6 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-bm-canvas text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
            />
            <input
              type="text"
              maxLength={60}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Όνομα (π.χ. Μαρία)"
              className="sm:col-span-3 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-bm-canvas text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-bm-primary"
            />
            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MailPlus className="w-4 h-4" />
              {submitting ? 'Προσθήκη...' : 'Πρόσκληση'}
            </button>
          </form>

          {inviteError && (
            <p className="text-xs font-medium text-amber-700">{inviteError}</p>
          )}

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-bm-canvas flex items-center justify-between text-xs text-stone-600">
              <span>
                <strong className="text-stone-900">Διαχειριστής:</strong> {userEmail}
              </span>
              <span>Μόνιμη πρόσβαση</span>
            </div>

            {invitedEmails.length === 0 ? (
              <div className="px-4 py-4 text-sm text-stone-500">
                Δεν έχει προστεθεί ακόμη κάποιο προσκεκλημένο email. Πρόσθεσε τα email παραπάνω.
              </div>
            ) : (
              invitedEmails.map((entry) => (
                <div
                  key={entry.email}
                  className="px-4 py-3 flex items-center justify-between gap-4 bg-white"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">
                      {entry.label}
                    </p>
                    <p className="text-xs text-stone-500 truncate">{entry.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveInvite(entry.email)}
                    aria-label={`Αφαίρεση ${entry.email}`}
                    className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
