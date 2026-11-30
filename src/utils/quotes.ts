import quotesData from '../data/quotes.json';
import { QuoteConfidence, QuoteItem } from '../types';

export const ALL_QUOTES: QuoteItem[] = quotesData as QuoteItem[];

export const CONFIDENCE_B_NOTICE =
  'Ευρέως αποδιδόμενο σε αυτόν/αυτήν. Δεν έχει επιβεβαιωθεί η πρωτογενής πηγή.';

export const GAME_THEME_MAP: Record<string, string[]> = {
  my_criteria: ['selfknowledge', 'identity', 'honesty', 'purpose'],
  mirror_or_warning: ['friends', 'character', 'kindness'],
  say_no_keep_friendship: ['courage', 'friends', 'honesty'],
  whos_on_my_team: ['friends', 'teamwork', 'selfknowledge'],
  // Chapter: Προτεραιότητες
  jar_of_rocks: ['priorities', 'time', 'goals', 'discipline'],
  eisenhower_matrix: ['priorities', 'time', 'goals', 'discipline'],
  pareto_80_20: ['priorities', 'time', 'goals', 'discipline'],
  hours_168: ['priorities', 'time', 'goals', 'discipline'],
  two_good_things: ['priorities', 'time', 'goals', 'discipline'],
  // Chapter: Φόβος αποτυχίας και γονείς
  success_cycle: ['failure', 'fear', 'perseverance', 'growth', 'beliefs', 'honesty', 'courage', 'understanding'],
  inner_critic: ['failure', 'fear', 'perseverance', 'growth', 'beliefs', 'honesty', 'courage', 'understanding'],
  failure_lab: ['failure', 'fear', 'perseverance', 'growth', 'beliefs', 'honesty', 'courage', 'understanding'],
  how_to_tell_bad_news: ['failure', 'fear', 'perseverance', 'growth', 'beliefs', 'honesty', 'courage', 'understanding'],
  // Chapter: Οι μπάρες μου
  relationship_accounts: ['kindness', 'understanding', 'habits', 'growth', 'honesty', 'consistency'],
  energy_bars: ['kindness', 'understanding', 'habits', 'growth', 'honesty', 'consistency'],
  bars_dashboard: ['kindness', 'understanding', 'habits', 'growth', 'honesty', 'consistency'],
  what_if_simulator: ['kindness', 'understanding', 'habits', 'growth', 'honesty', 'consistency'],
  // Chapter: Ηρεμία και αυτογνωσία
  three_circles: ['control', 'calm', 'beliefs', 'perspective', 'selfknowledge', 'identity'],
  state_breaker: ['control', 'calm', 'beliefs', 'perspective', 'selfknowledge', 'identity'],
  what_do_i_need: ['control', 'calm', 'beliefs', 'perspective', 'selfknowledge', 'identity'],
  // Future chapters / categories
  failure: ['failure', 'fear', 'perseverance', 'growth', 'beliefs'],
  fear_of_failure: ['failure', 'fear', 'perseverance', 'growth', 'beliefs'],
  priorities: ['priorities', 'time', 'goals', 'discipline'],
  calm: ['calm', 'control', 'beliefs', 'perspective'],
  bars: ['kindness', 'understanding', 'habits', 'growth', 'honesty', 'consistency'],
  general: [],
};

export const THEME_LABELS_EL: Record<string, string> = {
  control: 'Έλεγχος',
  beliefs: 'Πεποιθήσεις',
  selfknowledge: 'Αυτογνωσία',
  honesty: 'Ειλικρίνεια',
  habits: 'Συνήθειες',
  consistency: 'Συνέπεια',
  friends: 'Φιλία',
  effort: 'Προσπάθεια',
  identity: 'Ταυτότητα',
  learning: 'Μάθηση',
  start: 'Αρχή',
  discipline: 'Αυτοπειθαρχία',
  courage: 'Θάρρος',
  perseverance: 'Επιμονή',
  time: 'Χρόνος',
  fear: 'Φόβος',
  purpose: 'Σκοπός',
  kindness: 'Καλοσύνη',
  failure: 'Αποτυχία',
  teamwork: 'Συνεργασία',
  action: 'Δράση',
  perfectionism: 'Τελειομανία',
  calm: 'Ηρεμία',
  curiosity: 'Περιέργεια',
  creativity: 'Δημιουργικότητα',
  evidence: 'Αποδείξεις',
  passion: 'Πάθος',
  freedom: 'Ελευθερία',
  preparation: 'Προετοιμασία',
  responsibility: 'Ευθύνη',
  helping: 'Βοήθεια',
  goals: 'Στόχοι',
  growth: 'Ανάπτυξη',
  priorities: 'Προτεραιότητες',
  decisions: 'Αποφάσεις',
  perspective: 'Οπτική',
  understanding: 'Κατανόηση',
};

export function formatQuoteAuthor(
  author: string,
  confidence: QuoteConfidence | string
): string {
  if (confidence === 'Ω') {
    const trimmed = author.trim();
    if (trimmed.startsWith('Ανώνυμο')) {
      return trimmed;
    }
    const parenMatch = trimmed.match(/\(([^)]+)\)/);
    return parenMatch ? `Ανώνυμο (${parenMatch[1]})` : 'Ανώνυμο';
  }
  return author;
}

export function pickNextQuoteForGame(
  gameId: string | undefined,
  seenQuoteIds: number[],
  cycleSeenQuoteIds: number[]
): {
  quote: QuoteItem;
  nextSeenQuoteIds: number[];
  nextCycleSeenQuoteIds: number[];
} {
  const mappedThemes = gameId ? GAME_THEME_MAP[gameId] || [] : [];
  const matchingPool =
    mappedThemes.length > 0
      ? ALL_QUOTES.filter((q) => mappedThemes.includes(q.theme))
      : ALL_QUOTES;

  const pool = matchingPool.length > 0 ? matchingPool : ALL_QUOTES;
  const unseenInCycle = pool.filter((q) => !cycleSeenQuoteIds.includes(q.id));

  let chosen: QuoteItem;
  let nextCycleSeenQuoteIds: number[];

  if (unseenInCycle.length > 0) {
    chosen = unseenInCycle[Math.floor(Math.random() * unseenInCycle.length)];
    nextCycleSeenQuoteIds = Array.from(new Set([...cycleSeenQuoteIds, chosen.id]));
  } else {
    // All quotes of that theme have been shown to this player: reset only this theme's cycle pool
    const poolIds = new Set(pool.map((q) => q.id));
    chosen = pool[Math.floor(Math.random() * pool.length)];
    nextCycleSeenQuoteIds = [
      ...cycleSeenQuoteIds.filter((id) => !poolIds.has(id)),
      chosen.id,
    ];
  }

  const nextSeenQuoteIds = Array.from(new Set([...seenQuoteIds, chosen.id]));

  return {
    quote: chosen,
    nextSeenQuoteIds,
    nextCycleSeenQuoteIds,
  };
}
