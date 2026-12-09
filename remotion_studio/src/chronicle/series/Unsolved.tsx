import React from 'react';
import { AbsoluteFill, interpolate, spring } from 'remotion';
import { clamp } from '../ink';
import { useLook } from '../looks';
import { PALETTE } from '../palette';
import { SAFE_RIGHT, SAFE_TOP, WIDTH } from '../types';

/** UNSOLVED: the video is an old case file. A file tab at the top right says whether the scene is a FACT on record, a THEORY or RULED OUT, stamped in ink,
 *  with a red wax seal; theories are drawn as translucent silhouettes with question marks floating over them; a ruled-out theory is struck through in red. */
export type Certainty = 'fact' | 'theory' | 'disproved';
const STAMP: Record<Certainty, { text: string; ink: string }> = {
  fact: { text: 'ON RECORD', ink: PALETTE.cocoa },
  theory: { text: 'THEORY', ink: PALETTE.rust },
  disproved: { text: 'RULED OUT', ink: PALETTE.rust },
};

export const CaseTab: React.FC<{ frame: number; certainty?: Certainty; since: number; caseNo: number }> = ({ frame, certainty, since, caseNo }) => {
  const look = useLook();
  const appear = interpolate(frame, [0, 10], [0, 1], clamp);
  const slam = certainty ? spring({ frame: since, fps: 30, config: { damping: 9, stiffness: 260, mass: 0.6 } }) : 0;
  const st = certainty ? STAMP[certainty] : null;
  return (
    <div style={{ position: 'absolute', right: SAFE_RIGHT, top: SAFE_TOP + 6, opacity: appear, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      <div style={{ padding: '6px 18px 8px', background: `linear-gradient(180deg, ${PALETTE.tea}, ${PALETTE.sepia})`, border: `3px solid ${PALETTE.ink}`, borderRadius: '10px 10px 2px 2px', boxShadow: '0 8px 16px rgba(0,0,0,0.5)', fontFamily: look.head, fontWeight: 800, fontSize: 18, letterSpacing: 3, color: PALETTE.cocoa, position: 'relative' }}>
        CASE FILE No. {caseNo}
        <svg width={46} height={46} viewBox="-23 -23 46 46" style={{ position: 'absolute', left: -30, top: 8 }}>
          <path d="M0 -20 C10 -21 21 -10 20 0 C21 11 11 20 0 20 C-12 21 -20 10 -20 0 C-21 -11 -11 -20 0 -20Z" fill={PALETTE.oxblood} stroke={PALETTE.ink} strokeWidth={2.5} />
          <circle r={11} fill="none" stroke={PALETTE.brick} strokeWidth={3} /><path d="M-5 -4 L5 6 M5 -4 L-5 6" stroke={PALETTE.brick} strokeWidth={2.5} />
        </svg>
      </div>
      {st && (
        <div style={{ marginTop: 8, transform: `rotate(-7deg) scale(${1.8 - 0.8 * slam})`, opacity: Math.min(1, slam * 1.5), padding: '4px 16px', border: `4px double ${st.ink}`, borderRadius: 6, fontFamily: look.head, fontWeight: 900, fontSize: 30, letterSpacing: 4, color: st.ink, background: PALETTE.vellum, boxShadow: '0 6px 12px rgba(0,0,0,0.5)' }}>{st.text}</div>
      )}
    </div>
  );
};

/** Over a theory's picture: question marks drifting up, hand-lettered in ink. */
export const TheoryMarks: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    {[[0.22, 0.3, 120, 0], [0.7, 0.24, 150, 11], [0.48, 0.42, 96, 23], [0.82, 0.48, 84, 7]].map(([x, y, size, off], i) => {
      const u = (((frame + off * 9) / 90) % 1 + 1) % 1;
      return <div key={i} style={{ position: 'absolute', left: x * WIDTH, top: y * 1920 - u * 120, fontFamily: 'Georgia, serif', fontWeight: 900, fontSize: size, color: PALETTE.vellum, opacity: 0.55 * Math.sin(u * Math.PI), WebkitTextStroke: `4px ${PALETTE.ink}`, paintOrder: 'stroke fill', transform: `rotate(${(i % 2 ? 1 : -1) * 12}deg)` }}>?</div>;
    })}
  </AbsoluteFill>
);

/** The picture of a scene by its certainty: a theory goes translucent and faded, like a silhouette in a file; facts and the rest stay solid. */
export const certaintyArt = (c?: Certainty): React.CSSProperties => (c === 'theory' || c === 'disproved' ? { opacity: 0.6, filter: 'sepia(0.5) contrast(0.9)' } : {});

/** The red ink line that strikes a ruled-out theory's headline. */
export const StrikeThrough: React.FC<{ frame: number; at?: number }> = ({ frame, at = 26 }) => {
  const p = interpolate(frame, [at, at + 10], [0, 1], clamp);
  return (
    <svg width="100%" height={60} viewBox="0 0 1000 60" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: '50%', marginTop: -30, overflow: 'visible', pointerEvents: 'none' }}>
      <path d="M20 38 Q300 22 520 30 T980 20" stroke={PALETTE.rust} strokeWidth={9} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};
