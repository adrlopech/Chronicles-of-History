import { createContext } from 'react';

/** The beats of the narration: the frames at which the narrator says a key word (from the voice timing), with the word's tone.
 *  The characters react to them (art/people.tsx): a glance and raised brows on a gold word, a wince on a red one. */
export type Beat = { f: number; tone: 'gold' | 'red' };
export const EmphCtx = createContext<{ frame: number; beats: Beat[] }>({ frame: 0, beats: [] });

/** How strongly the latest beat is felt at frame `f`: a fast rise (3 frames), a hold, then a fall over ~0.4 s; 0 when no beat is near. */
export const emphasisAt = (beats: Beat[], f: number): { e: number; tone: 'gold' | 'red' } => {
  let best = { e: 0, tone: 'gold' as 'gold' | 'red' };
  for (const b of beats) {
    const x = f - b.f;
    if (x < 0 || x > 18) continue;
    const e = x < 3 ? x / 3 : x < 6 ? 1 : Math.max(0, 1 - (x - 6) / 12);
    if (e > best.e) best = { e, tone: b.tone };
  }
  return best;
};
