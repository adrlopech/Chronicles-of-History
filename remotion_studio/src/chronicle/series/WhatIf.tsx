import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { clamp } from '../ink';
import { useLook } from '../looks';
import { PALETTE } from '../palette';
import { HEIGHT, SAFE_RIGHT, SAFE_TOP, WIDTH } from '../types';

/** WHAT IF HISTORY: the real history is drawn drained of colour, the counterfactual glows gold. `k` is 0 on a real scene and 1 on a what-if one (blended at the cuts). */
export const branchFilter = (k: number | null) =>
  k === null ? undefined : `grayscale(${(0.78 * (1 - k)).toFixed(3)}) sepia(${(0.3 * (1 - k) + 0.18 * k).toFixed(3)}) saturate(${(1 + 0.25 * k).toFixed(3)}) brightness(${(0.9 + 0.14 * k).toFixed(3)})`;

/** The gold of the counterfactual: a warm glow from the top and gilt edges over the picture. */
export const WhatIfGlow: React.FC<{ k: number }> = ({ k }) =>
  k <= 0.01 ? null : (
    <AbsoluteFill style={{ opacity: k, pointerEvents: 'none', mixBlendMode: 'screen', background: `radial-gradient(ellipse 90% 55% at 50% 22%, rgba(255,214,120,0.30), transparent 70%), radial-gradient(ellipse 120% 100% at 50% 50%, transparent 62%, rgba(240,194,94,0.35) 100%)` }} />
  );

/** The fork in the road, drawn when the story leaves real history: one ink path splits in two, the grey one marked HISTORY, the gold one WHAT IF, then it fades. */
export const WhatIfFork: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const look = useLook();
  const draw = interpolate(frame, [0, 18], [0, 1], clamp);
  const split = interpolate(frame, [12, 32], [0, 1], clamp);
  const out = interpolate(frame, [dur - 12, dur], [1, 0], clamp);
  const label = (txt: string, x: number, y: number, col: string, k: number) => (
    <text x={x} y={y} textAnchor="middle" fontFamily={look.head} fontWeight={800} fontSize={46} letterSpacing={4} fill={col} stroke={PALETTE.obsidian} strokeWidth={9} paintOrder="stroke" opacity={k}>{txt}</text>
  );
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 26% at 45% 32%, rgba(16,11,7,0.6), transparent 80%)' }} />
      <svg width={WIDTH} height={HEIGHT} style={{ position: 'absolute', inset: 0 }}>
        <path d="M480 900 C480 820 480 760 480 700" stroke={PALETTE.vellum} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={210} strokeDashoffset={210 * (1 - draw)} />
        <path d="M480 700 C480 600 330 560 250 420" stroke="#9a9184" strokeWidth={18} fill="none" strokeLinecap="round" strokeDasharray={420} strokeDashoffset={420 * (1 - split)} />
        <path d="M480 700 C480 600 640 560 720 420" stroke={PALETTE.gold} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={420} strokeDashoffset={420 * (1 - split)} style={{ filter: 'drop-shadow(0 0 14px rgba(255,200,90,0.9))' }} />
        {label('HISTORY', 250, 385, '#c9c0b0', split)}
        {label('WHAT IF', 730, 385, PALETTE.goldLeaf, split)}
      </svg>
    </AbsoluteFill>
  );
};

/** The small plate at the top that says which branch we are on. */
export const BranchBadge: React.FC<{ k: number; frame: number }> = ({ k, frame }) => {
  const look = useLook();
  const appear = interpolate(frame, [0, 8], [0, 1], clamp);
  const real = k < 0.5;
  return (
    <div style={{ position: 'absolute', right: SAFE_RIGHT, top: SAFE_TOP + 10, opacity: appear, padding: '8px 22px', borderRadius: 30, border: `3px solid ${real ? '#9a9184' : look.accent2}`, background: real ? 'rgba(42,23,10,0.85)' : `linear-gradient(180deg, ${PALETTE.goldDeep}, ${PALETTE.bronze})`, fontFamily: look.head, fontWeight: 800, fontSize: 24, letterSpacing: 3, color: real ? '#d8d0c2' : PALETTE.goldLeaf, boxShadow: real ? 'none' : '0 0 18px rgba(240,194,94,0.6)' }}>
      {real ? 'REAL HISTORY' : 'WHAT IF'}
    </div>
  );
};
