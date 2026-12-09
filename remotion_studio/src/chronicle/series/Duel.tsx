import React from 'react';
import { AbsoluteFill, interpolate, spring } from 'remotion';
import { clamp } from '../ink';
import { useLook } from '../looks';
import { PALETTE } from '../palette';
import { MotionScene, SAFE_RIGHT, SAFE_TOP, WIDTH } from '../types';
import { SIDE_A, SIDE_B } from './context';

/** When each versus round is decided (its counters have landed and the crown is on), and who took it. */
export const DECIDE_AT = 50;
export type Round = { at: number; winner: 'left' | 'right' | 'none' };
export const duelRounds = (scenes: MotionScene[], starts: number[]): Round[] =>
  scenes.flatMap((s, i) => {
    if (s.type !== 'versus') return [];
    const lv = s.leftValue ?? 0, rv = s.rightValue ?? 0;
    return [{ at: starts[i] + DECIDE_AT, winner: s.winner ?? (lv === rv ? 'none' : lv > rv ? 'left' : 'right') }];
  });

/** The duel's scoreboard, at the top from the first round on: brick red against old gold, each score knocking up when its round is decided. */
export const DuelScore: React.FC<{ frame: number; rounds: Round[]; left: string; right: string; from: number }> = ({ frame, rounds, left, right, from }) => {
  const look = useLook();
  if (frame < from - 4) return null;
  const appear = interpolate(frame, [from - 4, from + 8], [0, 1], clamp);
  const score = (side: 'left' | 'right') => rounds.filter((r) => r.winner === side && frame >= r.at).length;
  const lastHit = (side: 'left' | 'right') => Math.max(-99, ...rounds.filter((r) => r.winner === side && frame >= r.at).map((r) => r.at));
  const kick = (side: 'left' | 'right') => { const d = frame - lastHit(side); return d >= 0 && d < 20 ? 1 + 0.35 * Math.exp(-d / 5) * Math.cos(d / 1.6) : 1; };
  const x0 = 360, x1 = WIDTH - SAFE_RIGHT - 6;
  const plate = (name: string, n: number, side: 'left' | 'right', c: typeof SIDE_A) => (
    <div style={{ flex: 1, display: 'flex', flexDirection: side === 'left' ? 'row' : 'row-reverse', alignItems: 'center', gap: 10, padding: '0 14px', height: 58, background: `linear-gradient(180deg, ${c.fill}, ${c.deep})`, border: `3px solid ${PALETTE.ink}`, borderRadius: side === 'left' ? '10px 0 0 10px' : '0 10px 10px 0' }}>
      <span style={{ flex: 1, fontFamily: look.head, fontWeight: 800, fontSize: name.length > 10 ? 20 : 24, letterSpacing: 1.5, textTransform: 'uppercase', color: PALETTE.cream, textAlign: side === 'left' ? 'left' : 'right', whiteSpace: 'nowrap', overflow: 'hidden' }}>{name}</span>
      <span style={{ display: 'inline-block', fontFamily: look.date, fontWeight: 800, fontSize: 40, color: c.lit === SIDE_B.lit ? PALETTE.cream : PALETTE.goldLeaf, transform: `scale(${kick(side)})`, WebkitTextStroke: `4px ${PALETTE.obsidian}`, paintOrder: 'stroke fill' }}>{n}</span>
    </div>
  );
  return (
    <div style={{ position: 'absolute', left: x0, top: SAFE_TOP + 8, width: x1 - x0, display: 'flex', alignItems: 'center', opacity: appear, transform: `translateY(${(1 - appear) * -20}px)`, filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.6))' }}>
      {plate(left, score('left'), 'left', SIDE_A)}
      <div style={{ width: 54, height: 54, margin: '0 -8px', zIndex: 1, borderRadius: '50%', background: PALETTE.cocoa, border: `3px solid ${look.accent2}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: look.head, fontWeight: 800, fontSize: 20, color: look.accent2 }}>VS</div>
      {plate(right, score('right'), 'right', SIDE_B)}
    </div>
  );
};

/** Behind a versus round: the screen split in two, brick red on the left and old gold on the right, along a ragged ink seam. */
export const DuelSplit: React.FC<{ frame: number }> = ({ frame }) => {
  const k = interpolate(frame, [0, 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: k, pointerEvents: 'none' }}>
      <svg width={WIDTH} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <path d="M0 0 H556 L520 480 L562 960 L518 1440 L548 1920 H0Z" fill={SIDE_A.fill} opacity={0.26} style={{ mixBlendMode: 'multiply' }} />
        <path d="M556 0 H1080 V1920 H548 L518 1440 L562 960 L520 480Z" fill={SIDE_B.fill} opacity={0.24} style={{ mixBlendMode: 'multiply' }} />
        <path d="M556 0 L520 480 L562 960 L518 1440 L548 1920" stroke={PALETTE.ink} strokeWidth={6} fill="none" opacity={0.55} strokeDasharray={1920} strokeDashoffset={1920 * (1 - interpolate(frame, [0, 16], [0, 1], clamp))} />
      </svg>
    </AbsoluteFill>
  );
};

/** The impact when a round's counter lands: a gold ink star bursting behind the winning figure. */
export const Hit: React.FC<{ frame: number; at: number; color: string }> = ({ frame, at, color }) => {
  const d = frame - at;
  if (d < 0 || d > 16) return null;
  const s = spring({ frame: d, fps: 30, config: { damping: 9, stiffness: 260 } });
  const rays = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, r1 = i % 2 ? 46 : 70; return `${Math.cos(a) * r1},${Math.sin(a) * r1}`; }).join(' ');
  return (
    <svg width={200} height={200} viewBox="-100 -100 200 200" style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -100, marginTop: -100, opacity: 1 - d / 16, transform: `scale(${s * 1.4}) rotate(${d * 3}deg)`, zIndex: -1 }}>
      <polygon points={rays} fill={color} stroke={PALETTE.ink} strokeWidth={4} />
    </svg>
  );
};
