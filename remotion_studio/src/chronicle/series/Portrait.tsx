import React, { createContext } from 'react';
import { interpolate, spring } from 'remotion';
import { BOIL, clamp } from '../ink';
import { useLook } from '../looks';
import { PALETTE } from '../palette';
import { HEIGHT, MotionScene, SAFE_BOTTOM, SAFE_RIGHT, SAFE_TOP } from '../types';

/** LIFE IN DATES: the age of the hero in the shot being drawn (young, adult, old); the hero's look follows it (art/people.tsx). */
export type Age = 'young' | 'adult' | 'old';
export const AgeCtx = createContext<Age | undefined>(undefined);

/** The years of the life, from the date scenes, at the frame each one is told. */
export type YearMark = { f: number; label: string };
export const lifeYears = (scenes: MotionScene[], starts: number[]): YearMark[] =>
  scenes.flatMap((s, i) => (s.type === 'date' && s.value ? [{ f: starts[i], label: `${Math.round(s.value)}${s.unit === 'BC' ? ' BC' : ''}` }] : []));

/** The chronology rail of a life: a strip of parchment that unrolls down the left edge as the video goes on, a wooden roller at its end,
 *  and each year of the life written along it (vertically) when it is told. */
export const ScrollRail: React.FC<{ frame: number; total: number; years: YearMark[] }> = ({ frame, total, years }) => {
  const look = useLook();
  const top = SAFE_TOP + 50, bottom = HEIGHT - SAFE_BOTTOM - 200, h = bottom - top;
  const open = Math.min(1, 0.08 + 0.92 * (frame / Math.max(1, total)));
  const len = h * open;
  return (
    <div style={{ position: 'absolute', left: 14, top, width: 44, height: h, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 4, top: 0, width: 36, height: len, background: `linear-gradient(90deg, ${PALETTE.tea}, ${PALETTE.vellum} 45%, ${PALETTE.parchment})`, borderLeft: `2px solid ${PALETTE.ink}`, borderRight: `2px solid ${PALETTE.ink}`, boxShadow: '0 6px 16px rgba(0,0,0,0.55)', filter: BOIL }} />
      {years.filter((y) => frame >= y.f - 4).map((y, i) => {
        const at = (y.f / Math.max(1, total)) * h;
        const ink = interpolate(frame, [y.f - 4, y.f + 10], [0, 1], clamp);
        return (
          <div key={i} style={{ position: 'absolute', left: 4, top: at, width: 36, display: 'flex', justifyContent: 'center', opacity: ink }}>
            <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontFamily: look.date, fontWeight: 700, fontSize: 22, color: PALETTE.ink, letterSpacing: 1 }}>{y.label}</div>
          </div>
        );
      })}
      {/* the roller at the end of what has been unrolled */}
      <div style={{ position: 'absolute', left: -2, top: len - 8, width: 48, height: 16, borderRadius: 8, background: `linear-gradient(180deg, ${PALETTE.leather}, ${PALETTE.chocolate})`, border: `2px solid ${PALETTE.ink}`, boxShadow: '0 4px 8px rgba(0,0,0,0.6)' }} />
    </div>
  );
};

/** The year we are in, pinned at the top right: it flips over to the next one whenever a date of the life is told. */
export const PinnedYear: React.FC<{ frame: number; years: YearMark[] }> = ({ frame, years }) => {
  const look = useLook();
  const past = years.filter((y) => frame >= y.f);
  if (!past.length) return null;
  const cur = past[past.length - 1];
  const flip = spring({ frame: frame - cur.f, fps: 30, config: { damping: 12, stiffness: 160 } });
  return (
    <div style={{ position: 'absolute', right: SAFE_RIGHT, top: SAFE_TOP + 8, perspective: 600 }}>
      <div style={{ transform: `rotateX(${(1 - flip) * 90}deg)`, transformOrigin: '50% 0%', padding: '6px 24px 8px', background: `linear-gradient(180deg, ${PALETTE.vellum}, ${PALETTE.parchment})`, border: `3px solid ${PALETTE.ink}`, borderRadius: 6, boxShadow: '0 8px 16px rgba(0,0,0,0.55)', textAlign: 'center' }}>
        <div style={{ fontFamily: look.head, fontWeight: 800, fontSize: 14, letterSpacing: 3, color: PALETTE.umber }}>THE YEAR</div>
        <div style={{ fontFamily: look.date, fontWeight: 800, fontSize: 44, lineHeight: 1, color: PALETTE.cocoa, fontVariantNumeric: 'tabular-nums' }}>{cur.label}</div>
      </div>
    </div>
  );
};
