import { HelpStep } from '../../components/help/HelpModal';

export const PRESET_BIG_ROCKS: string[] = [
  'Οικογένεια',
  'Υγεία και ύπνος',
  'Φίλες (ουσιαστικός χρόνος)',
  'Ο στόχος μου',
  'Σχολείο και μάθηση',
  'Χόμπι ή άθλημα',
  'Ξεκούραση',
  'Να βοηθάω άλλους',
];

export const PEBBLE_ITEMS: { id: string; label: string }[] = [
  { id: 'pebble_study', label: 'Διάβασμα για αύριο' },
  { id: 'pebble_chores', label: 'Δουλειές στο σπίτι' },
  { id: 'pebble_project', label: 'Εργασία που παραδίδεται σε 3 μέρες' },
  { id: 'pebble_practice', label: 'Προπόνηση' },
  { id: 'pebble_bag', label: 'Ετοιμασία τσάντας' },
];

export const SAND_ITEMS: { id: string; label: string }[] = [
  { id: 'sand_social', label: 'Instagram/TikTok' },
  { id: 'sand_groupchat', label: 'Group chat με ειδοποιήσεις' },
  { id: 'sand_youtube', label: 'Βίντεο στο YouTube' },
  { id: 'sand_hangout', label: 'Βόλτα χωρίς σχέδιο' },
];

export type JarItemKind = 'rock' | 'pebble' | 'sand';

export interface JarPlayableItem {
  id: string;
  label: string;
  kind: JarItemKind;
}

export function buildAllJarItems(bigRocks: string[]): JarPlayableItem[] {
  const rocks: JarPlayableItem[] = bigRocks.slice(0, 4).map((label, idx) => ({
    id: `rock_${idx + 1}`,
    label,
    kind: 'rock',
  }));
  const pebbles: JarPlayableItem[] = PEBBLE_ITEMS.map((p) => ({
    id: p.id,
    label: p.label,
    kind: 'pebble',
  }));
  const sand: JarPlayableItem[] = SAND_ITEMS.map((s) => ({
    id: s.id,
    label: s.label,
    kind: 'sand',
  }));
  return [...rocks, ...pebbles, ...sand];
}

export interface JarPackingResult {
  insideIds: string[];
  overflowIds: string[];
  usedCapacity: number;
  maxCapacity: number;
  allFit: boolean;
}

/**
 * Physical jar packing simulation:
 * - Total jar capacity = 100 units.
 * - Big rocks placed before pebbles & sand nest at 16 units each (4 * 16 = 64).
 * - Pebbles placed after rocks (and before sand) tuck into gaps at 5 units each (5 * 5 = 25).
 * - Sand poured last trickles into tiny spaces at 2 units each (4 * 2 = 8).
 *   Ideal order total: 64 + 25 + 8 = 97 <= 100 (all 13 fit!).
 * - Putting sand or pebbles before big rocks fills bottom volume so later rocks require 28 units
 *   and later pebbles require 10 units, causing items at the end to sit outside the jar.
 */
export function simulateJarPacking(
  dropOrder: string[],
  allItems: JarPlayableItem[]
): JarPackingResult {
  const maxCapacity = 100;
  const itemMap = new Map(allItems.map((it) => [it.id, it]));
  let used = 0;
  let seenPebble = false;
  let seenSand = false;
  const insideIds: string[] = [];
  const overflowIds: string[] = [];

  for (const id of dropOrder) {
    const item = itemMap.get(id);
    if (!item) continue;

    let cost = 0;
    if (item.kind === 'rock') {
      cost = seenSand || seenPebble ? 28 : 16;
    } else if (item.kind === 'pebble') {
      cost = seenSand ? 10 : !dropOrder.slice(0, dropOrder.indexOf(id)).some((prev) => itemMap.get(prev)?.kind === 'rock') ? 10 : 5;
      seenPebble = true;
    } else {
      const hasRockBefore = dropOrder
        .slice(0, dropOrder.indexOf(id))
        .some((prev) => itemMap.get(prev)?.kind === 'rock');
      cost = hasRockBefore && seenPebble ? 2 : 12;
      seenSand = true;
    }

    if (used + cost <= maxCapacity) {
      used += cost;
      insideIds.push(id);
    } else {
      overflowIds.push(id);
    }
  }

  return {
    insideIds,
    overflowIds,
    usedCapacity: Math.min(maxCapacity, used),
    maxCapacity,
    allFit:
      dropOrder.length === allItems.length &&
      allItems.length > 0 &&
      overflowIds.length === 0,
  };
}

export const JAR_OF_ROCKS_HELP: {
  gameTitle: string;
  steps: HelpStep[];
  exampleText: string;
} = {
  gameTitle: 'Το βάζο με τις πέτρες',
  steps: [
    {
      title: 'Διάλεξε τις 4 μεγάλες πέτρες σου',
      description:
        'Αυτά είναι τα 4 πράγματα που έχουν τη μεγαλύτερη αξία για σένα αυτή την περίοδο (μπορείς να γράψεις και 1 δικό σου).',
    },
    {
      title: 'Γέμισε το βάζο στον Γύρο 1',
      description:
        'Σύρε ή πάτησε τις Πέτρες, τα Βότσαλα και την Άμμο με όποια σειρά θέλεις για να δεις τι χωράει.',
    },
    {
      title: 'Δοκίμασε ξανά στον Γύρο 2',
      description:
        'Άλλαξε τη σειρά και δες πώς χωράνε όλα — ακόμα και η άμμος — όταν οι μεγάλες πέτρες μπαίνουν πρώτες.',
    },
  ],
  exampleText:
    'Αν βάλεις πρώτα το TikTok και το group chat (Άμμος), γεμίζουν τον πάτο και μετά δεν χωράει ο ύπνος ή η προπόνηση. Όταν μπουν πρώτα οι 4 Πέτρες σου, η άμμος τρυπώνει στα κενά και χωράνε όλα!',
};
