import React, { useMemo, useState } from 'react';
import { BookMarked, Calendar, Crown, Heart, Lightbulb, Quote, Trash2 } from 'lucide-react';
import { FailureLabLesson, LibraryCard, PlayerQuotesState } from '../../types';
import { ALL_QUOTES } from '../../utils/quotes';
import { AvatarCanvas } from '../avatar/AvatarCanvas';
import { QuoteCard } from '../quotes/QuoteCard';

interface LibraryViewProps {
  cards: LibraryCard[];
  quotesState: PlayerQuotesState;
  lessons: FailureLabLesson[];
  onToggleFavoriteQuote: (quoteId: number) => void;
  onDeleteLesson: (lessonId: string) => void;
  onPlayGame: () => void;
  onPlayFailureLab: () => void;
}

type LibraryTab = 'cards' | 'quotes' | 'lessons';
type QuotesFilter = 'all' | 'favorites';

function formatGreekDate(ts: unknown): string {
  if (!ts) return 'Πρόσφατα';
  try {
    const maybeTimestamp = ts as { toDate?: () => Date };
    const date =
      typeof maybeTimestamp.toDate === 'function'
        ? maybeTimestamp.toDate()
        : new Date(String(ts));
    if (Number.isNaN(date.getTime())) return 'Πρόσφατα';
    return date.toLocaleDateString('el-GR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return 'Πρόσφατα';
  }
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  cards,
  quotesState,
  lessons,
  onToggleFavoriteQuote,
  onDeleteLesson,
  onPlayGame,
  onPlayFailureLab,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('cards');
  const [quotesFilter, setQuotesFilter] = useState<QuotesFilter>('all');

  const seenQuotes = useMemo(() => {
    const seenMap = new Map(ALL_QUOTES.map((q) => [q.id, q]));
    // Show most recently seen first
    return [...quotesState.seenQuoteIds]
      .reverse()
      .map((id) => seenMap.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [quotesState.seenQuoteIds]);

  const displayedQuotes = useMemo(() => {
    if (quotesFilter === 'favorites') {
      return seenQuotes.filter((q) => quotesState.favoriteQuoteIds.includes(q.id));
    }
    return seenQuotes;
  }, [seenQuotes, quotesFilter, quotesState.favoriteQuoteIds]);

  const favCount = seenQuotes.filter((q) =>
    quotesState.favoriteQuoteIds.includes(q.id)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
            Η Βιβλιοθήκη μου
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Κάθε μεγάλο ορόσημο, απόφθεγμα και μάθημα που κρατάς μένει εδώ ιδιωτικά. Μόνο εσύ έχεις πρόσβαση.
          </p>
        </div>

        {/* Library Tabs */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              activeTab === 'cards'
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>Κάρτες ({cards.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quotes')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              activeTab === 'quotes'
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
            }`}
          >
            <Quote className="w-3.5 h-3.5" />
            <span>Αποφθέγματα ({seenQuotes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('lessons')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              activeTab === 'lessons'
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Τα μαθήματά μου ({lessons.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MILESTONE SNAPSHOT CARDS */}
      {activeTab === 'cards' && (
        <>
          {cards.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-bm-canvas border border-stone-200 flex items-center justify-center mx-auto mb-4 text-stone-600">
                <BookMarked className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-stone-900 mb-2">
                Η Βιβλιοθήκη σου περιμένει την πρώτη κάρτα
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Όταν ολοκληρώνεις ένα παιχνίδι και φτάνεις στον μεγάλο εορτασμό, το avatar σου με το στέμμα και το απόφθεγμά σου αποθηκεύονται εδώ.
              </p>
              <button
                type="button"
                onClick={onPlayGame}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
              >
                Παίξε ένα παιχνίδι
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cards.map((card) => (
                <article
                  key={card.id}
                  className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-4">
                      <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                        <Crown className="w-3.5 h-3.5" />
                        Ορόσημο
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatGreekDate(card.createdAt)}
                      </span>
                    </div>

                    <div className="bg-gradient-to-b from-[#EFF6FF] via-bm-canvas to-bm-primary-soft/60 border border-stone-200/80 rounded-2xl py-4 flex items-center justify-center mb-5">
                      <AvatarCanvas
                        avatar={card.avatar}
                        expression="crown-funny-2"
                        size={122}
                        showCrown
                        interactive={false}
                      />
                    </div>

                    <h2 className="text-lg font-bold text-stone-900 mb-1">
                      {card.title}
                    </h2>
                    {card.subtitle && (
                      <p className="text-sm text-stone-600 leading-relaxed mb-3">
                        {card.subtitle}
                      </p>
                    )}

                    {card.commitmentText && (
                      <div className="bg-bm-canvas rounded-xl p-3.5 border border-stone-200/80 mb-3">
                        <p className="text-xs font-medium text-stone-500 mb-1">
                          Η υπόσχεσή σου στον εαυτό σου
                        </p>
                        <p className="text-sm text-stone-800 leading-relaxed">
                          «{card.commitmentText}»
                        </p>
                      </div>
                    )}

                    {card.quoteText && (
                      <div className="mb-4">
                        <QuoteCard
                          text={card.quoteText}
                          author={card.quoteAuthor || 'Ανώνυμο'}
                          confidence={card.quoteConfidence || 'Α'}
                          compact
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span>Κέρδισες εμπειρία</span>
                    <span className="font-mono font-semibold text-bm-secondary tabular-nums">
                      +{card.xpAwarded} XP
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: QUOTES BROWSER ("Αποφθέγματα") */}
      {activeTab === 'quotes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-stone-600">
              Εδώ συγκεντρώνονται όλα τα αποφθέγματα που έχεις δει στους εορτασμούς σου. Πάτησε ❤ για να κρατήσεις τα αγαπημένα σου.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuotesFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  quotesFilter === 'all'
                    ? 'bg-bm-secondary text-white border-bm-secondary'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                }`}
              >
                Όλα ({seenQuotes.length})
              </button>
              <button
                type="button"
                onClick={() => setQuotesFilter('favorites')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  quotesFilter === 'favorites'
                    ? 'bg-bm-primary text-white border-bm-primary'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                }`}
              >
                <Heart className="w-3 h-3 fill-current" />
                Αγαπημένα ({favCount})
              </button>
            </div>
          </div>

          {displayedQuotes.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-bm-canvas border border-stone-200 flex items-center justify-center mx-auto mb-4 text-stone-600">
                <Quote className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-stone-900 mb-2">
                {quotesFilter === 'favorites'
                  ? 'Δεν έχεις βάλει ακόμα αγαπημένα αποφθέγματα'
                  : 'Δεν έχεις ξεκλειδώσει ακόμη κάποιο απόφθεγμα'}
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                {quotesFilter === 'favorites'
                  ? 'Πάτησε την καρδούλα ❤ σε όποιο απόφθεγμα σου αρέσει για να το βρίσκεις εύκολα εδώ.'
                  : 'Κάθε φορά που ολοκληρώνεις ένα βήμα ή παιχνίδι, εμφανίζεται ένα νέο απόφθεγμα μαζί με τον εορτασμό σου.'}
              </p>
              {quotesFilter === 'all' && (
                <button
                  type="button"
                  onClick={onPlayGame}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
                >
                  Παίξε ένα παιχνίδι
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedQuotes.map((q) => (
                <QuoteCard
                  key={q.id}
                  text={q.text}
                  author={q.author}
                  confidence={q.confidence}
                  theme={q.theme}
                  isFavorite={quotesState.favoriteQuoteIds.includes(q.id)}
                  onToggleFavorite={() => onToggleFavoriteQuote(q.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY LESSONS ("Τα μαθήματά μου") */}
      {activeTab === 'lessons' && (
        <div className="space-y-5">
          <p className="text-xs text-stone-600">
            Τα ιδιωτικά σου συμπεράσματα από το «Εργαστήριο αποτυχιών» — όσα παρατήρησες, τι ελέγχεις εσύ και ποιο είναι το επόμενο μικρό βήμα.
          </p>

          {lessons.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-bm-canvas border border-stone-200 flex items-center justify-center mx-auto mb-4 text-stone-600">
                <Lightbulb className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-stone-900 mb-2">
                Δεν έχεις αποθηκεύσει ακόμη κάποιο μάθημα
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Στο παιχνίδι «Εργαστήριο αποτυχιών» μπορείς να αναλύεις κάτι που δεν πήγε όπως ήθελες και να κρατάς εδώ το μάθημά σου.
              </p>
              <button
                type="button"
                onClick={onPlayFailureLab}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-bm-primary text-white text-sm font-semibold hover:bg-bm-primary-hover transition-colors cursor-pointer"
              >
                Άνοιξε το Εργαστήριο αποτυχιών
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {lessons.map((lesson) => (
                <article
                  key={lesson.id}
                  className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between shadow-xs space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-bm-secondary">
                        <Lightbulb className="w-3.5 h-3.5" />
                        {lesson.mode === 'custom' ? 'Δικό μου περιστατικό' : 'Έτοιμο σενάριο'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatGreekDate(lesson.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteLesson(lesson.id)}
                          aria-label="Διαγραφή μαθήματος"
                          className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h2 className="text-base font-bold text-stone-900">
                      {lesson.situation}
                    </h2>

                    <div className="space-y-2.5 text-sm">
                      <div className="bg-bm-canvas border border-stone-200/80 rounded-xl p-3">
                        <p className="text-[11px] font-bold text-stone-500 mb-0.5">
                          Τι έγινε (μόνο γεγονότα)
                        </p>
                        <p className="text-stone-800 leading-relaxed">{lesson.facts}</p>
                      </div>

                      <div className="bg-bm-canvas border border-stone-200/80 rounded-xl p-3">
                        <p className="text-[11px] font-bold text-stone-500 mb-0.5">
                          Τι ελέγχω εγώ και τι όχι
                        </p>
                        <p className="text-stone-800 leading-relaxed">{lesson.controlNote}</p>
                      </div>

                      <div className="bg-bm-secondary-soft border border-bm-secondary-border rounded-xl p-3">
                        <p className="text-[11px] font-bold text-bm-secondary-dark mb-0.5">
                          Μικρό επόμενο βήμα
                        </p>
                        <p className="text-stone-900 font-medium leading-relaxed">
                          {lesson.nextStep}
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
