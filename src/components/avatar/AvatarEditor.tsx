import React, { useState } from 'react';
import { Check, Shuffle, Sparkles } from 'lucide-react';
import { AvatarConfig } from '../../types';
import { AvatarCanvas } from './AvatarCanvas';
import {
  ACCESSORIES,
  EYE_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_COLORS,
  SHOES,
  SHOE_COLORS,
  SKIN_TONES,
  createRandomNpcAvatar,
  normalizeAvatar,
} from './avatarOptions';

interface AvatarEditorProps {
  initialAvatar: AvatarConfig;
  initialDisplayName: string;
  onSave: (displayName: string, avatar: AvatarConfig) => Promise<void>;
}

type EditorCategory = 'face-hair' | 'clothes' | 'shoes' | 'accessories';

const CATEGORIES: { id: EditorCategory; label: string }[] = [
  { id: 'face-hair', label: 'Πρόσωπο & Μαλλιά' },
  { id: 'clothes', label: 'Ρούχα' },
  { id: 'shoes', label: 'Παπούτσια' },
  { id: 'accessories', label: 'Αξεσουάρ' },
];

export const AvatarEditor: React.FC<AvatarEditorProps> = ({
  initialAvatar,
  initialDisplayName,
  onSave,
}) => {
  const [avatar, setAvatar] = useState<AvatarConfig>(() =>
    normalizeAvatar(initialAvatar)
  );
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [activeCategory, setActiveCategory] =
    useState<EditorCategory>('face-hair');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSave(trimmed, normalizeAvatar(avatar));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
    >
      {/* Full-Body 3D Studio Preview Card */}
      <div className="lg:col-span-5 bg-white border border-stone-200 rounded-3xl p-6 sm:p-7 flex flex-col items-center text-center shadow-xs lg:sticky lg:top-24">
        <div className="w-full bg-gradient-to-b from-[#EFF6FF] via-bm-canvas to-bm-primary-soft/70 border border-stone-200/80 rounded-2xl pt-3 pb-2 flex flex-col items-center justify-center mb-4 overflow-hidden">
          <AvatarCanvas avatar={avatar} expression="neutral" size={220} interactive />
          <span className="text-[11px] font-medium text-stone-500 mt-1">
            Σύρε για περιστροφή 360°
          </span>
        </div>

        <p className="text-lg font-bold text-stone-900 mb-1">
          {displayName.trim() || 'Η δική σου εκδοχή'}
        </p>
        <p className="text-xs text-stone-500 mb-4">
          Τρισδιάστατο avatar — διάλεξε χτένισμα, ρούχα υψηλής ανάλυσης, παπούτσια και αξεσουάρ.
        </p>

        <div className="w-full text-left mb-4">
          <label
            htmlFor="player-display-name"
            className="block text-xs font-semibold text-stone-700 mb-1.5"
          >
            Το όνομα ή ψευδώνυμό σου
          </label>
          <input
            id="player-display-name"
            type="text"
            maxLength={60}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="π.χ. Ελένη"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-bm-canvas text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-bm-primary"
          />
        </div>

        <div className="w-full flex gap-2.5">
          <button
            type="button"
            onClick={() =>
              setAvatar(createRandomNpcAvatar(Math.floor(Math.random() * 100) + 1))
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            Τυχαίο
          </button>

          <button
            type="submit"
            disabled={saving || !displayName.trim()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                Αποθηκεύτηκε!
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {saving ? 'Αποθήκευση...' : 'Αποθήκευση Avatar'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Category Tabs & Trait Controls */}
      <div className="lg:col-span-7 bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Category Segmented Bar */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-bm-canvas border border-stone-200 rounded-2xl">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`flex-1 min-w-[120px] px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* FACE & HAIR */}
        {activeCategory === 'face-hair' && (
          <div className="space-y-6">
            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Τόνος δέρματος
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {SKIN_TONES.map((tone) => {
                  const selected = avatar.skinTone === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, skinTone: tone.id })}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1C1917] bg-stone-100 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: tone.hex }}
                      />
                      <span className="whitespace-nowrap">{tone.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Σύγχρονα χτενίσματα ({HAIR_STYLES.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {HAIR_STYLES.map((style) => {
                  const selected = avatar.hairStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairStyle: style.id })}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-bm-primary bg-bm-primary/10 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Χρώμα μαλλιών
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {HAIR_COLORS.map((color) => {
                  const selected = avatar.hairColor === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairColor: color.id })}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1C1917] bg-stone-100 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="whitespace-nowrap">{color.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">Μάτια</h3>
              <div className="flex flex-wrap gap-2.5">
                {EYE_STYLES.map((eye) => {
                  const selected = avatar.eyeStyle === eye.id;
                  return (
                    <button
                      key={eye.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, eyeStyle: eye.id })}
                      className={`px-3.5 py-2 rounded-xl border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'border-bm-primary bg-bm-primary/10 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {eye.label}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* CLOTHES */}
        {activeCategory === 'clothes' && (
          <div className="space-y-6">
            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Στυλ ρούχων ({OUTFITS.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {OUTFITS.map((outfit) => {
                  const selected = avatar.outfit === outfit.id;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, outfit: outfit.id })}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-bm-primary bg-bm-primary/10 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {outfit.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Χρώμα ρούχων
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {OUTFIT_COLORS.map((c) => {
                  const selected = avatar.outfitColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, outfitColor: c.id })}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1C1917] bg-stone-100 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="whitespace-nowrap">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* SHOES */}
        {activeCategory === 'shoes' && (
          <div className="space-y-6">
            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Παπούτσια ({SHOES.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SHOES.map((shoe) => {
                  const selected = avatar.shoes === shoe.id;
                  return (
                    <button
                      key={shoe.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, shoes: shoe.id })}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-bm-primary bg-bm-primary/10 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      {shoe.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-stone-900 mb-3">
                Χρώμα παπουτσιών
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {SHOE_COLORS.map((c) => {
                  const selected = avatar.shoesColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, shoesColor: c.id })}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1C1917] bg-stone-100 font-semibold text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="whitespace-nowrap">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ACCESSORIES */}
        {activeCategory === 'accessories' && (
          <section>
            <h3 className="text-sm font-semibold text-stone-900 mb-3">
              Αξεσουάρ ({ACCESSORIES.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ACCESSORIES.map((acc) => {
                const selected = avatar.accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setAvatar({ ...avatar, accessory: acc.id })}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-bm-primary bg-bm-primary/10 font-semibold text-stone-900'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </form>
  );
};
