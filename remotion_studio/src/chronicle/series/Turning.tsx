import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { clamp } from '../ink';

/** TURNING POINT: at the decision the picture holds its breath. A dark crimson vignette closes in around the hero, beats twice like a heart and stays;
 *  the art pushes in, loses some colour and freezes for a moment (Chronicle.tsx). `frame` counts from the start of the decision scene. */
export const DECISION_HOLD: [number, number] = [14, 30];
export const decisionArt = (frame: number) => {
  const k = interpolate(frame, [0, 26], [0, 1], clamp);
  return { transform: `scale(${1 + 0.07 * k})`, filter: `saturate(${1 - 0.45 * k}) contrast(${1 + 0.08 * k})` };
};
export const DecisionVignette: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const close = interpolate(frame, [0, 26], [0, 1], clamp);
  const beat = (at: number) => Math.max(0, 1 - Math.abs(frame - at) / 5);
  const pulse = 0.12 * (beat(30) + 0.7 * beat(40));
  const out = interpolate(frame, [dur - 8, dur + 8], [1, 0], clamp);
  const inner = 62 - 22 * close - 8 * pulse * 4;
  return (
    <AbsoluteFill style={{ opacity: out * Math.min(1, close * 1.4), pointerEvents: 'none', background: `radial-gradient(ellipse ${inner}% ${inner * 0.72}% at 50% 40%, transparent 0%, rgba(107,45,42,${0.35 + pulse}) 55%, rgba(30,8,6,${0.86 + pulse}) 100%)` }} />
  );
};
