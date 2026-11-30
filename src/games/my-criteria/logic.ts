import { NpcFriend } from '../../types';
import { ALL_VALUES, SITUATIONS, ValueItem } from './data';

export type MatchVerdict = 'Ταιριάζει' | 'Διαφέρει';

export interface ValueMatchResult {
  value: ValueItem;
  verdict: MatchVerdict;
  ratingLabel: string;
  linkedSituationsCount: number;
}

/**
 * Computes a calm, non-judgmental "Ταιριάζει" or "Διαφέρει" verdict per selected value
 * by combining Method A (1-5 slider or "Δεν ξέρω") and Method B (linked situations).
 * Never labels any friend "good" or "bad".
 */
export function evaluateFriendValues(
  friend: NpcFriend,
  selectedValueIds: string[]
): ValueMatchResult[] {
  return selectedValueIds
    .map((valueId) => ALL_VALUES.find((v) => v.id === valueId))
    .filter((v): v is ValueItem => Boolean(v))
    .map((value) => {
      const ratingEntry = friend.ratings.find((r) => r.valueId === value.id);
      const score = ratingEntry?.score ?? null;

      let signal = 0;

      // Method A contribution
      if (score !== null) {
        if (score >= 4) signal += 2;
        else if (score === 3) signal += 0.25;
        else signal -= 2; // 1 or 2
      }

      // Method B contribution from situations linked to this value
      const linkedSituations = SITUATIONS.filter((s) =>
        s.linkedValueIds.includes(value.id)
      );

      for (const sit of linkedSituations) {
        const answer = friend.situations.find((a) => a.situationId === sit.id);
        if (!answer) continue;

        const freqWeight =
          answer.frequency === 'Συχνά'
            ? 1.5
            : answer.frequency === 'Μερικές φορές'
            ? 1.0
            : answer.frequency === 'Σπάνια'
            ? 0.4
            : 0; // Δεν ξέρω

        if (freqWeight === 0) continue;

        if (answer.feeling === 'Με ενοχλεί πολύ') {
          // If it happens often/sometimes and bothers the player -> strong difference signal
          if (answer.frequency === 'Σπάνια') {
            signal += 0.5;
          } else {
            signal -= 1.6 * freqWeight;
          }
        } else if (answer.feeling === 'Κάπως') {
          if (answer.frequency === 'Σπάνια') {
            signal += 0.25;
          } else {
            signal -= 0.9 * freqWeight;
          }
        } else if (answer.feeling === 'Μου αρέσει') {
          signal += 1.2 * freqWeight;
        }
      }

      const verdict: MatchVerdict = signal >= 0 ? 'Ταιριάζει' : 'Διαφέρει';
      const ratingLabel = score === null ? 'Δεν ξέρω' : `${score}/5`;

      return {
        value,
        verdict,
        ratingLabel,
        linkedSituationsCount: linkedSituations.length,
      };
    });
}
