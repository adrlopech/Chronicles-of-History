import React, { createContext } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Seal } from '../brand/Brand';
import { clamp } from './ink';
import { useLook } from './looks';
import { PALETTE } from './palette';
import { CameoMood, SAFE_LEFT, SAFE_RIGHT, SAFE_TOP, WIDTH } from './types';

/** THE CHRONICLER on screen: the channel's mascot in a gilt medallion at the top left, over the picture and inside the safe area, with a speech bubble of a few words beside it.
 *  It hops in with a squash and stretch and an overshoot, blinks, talks while its bubble fills word by word, and acts its mood: it jumps with "!" marks when surprised,
 *  tilts its head with a floating "?" when in doubt, leans in and raises the quill when pointing. Its pencil line boils 7.5 times a second.
 *  A scene that has a cameo moves its panels down and its callout under the medallion (CameoCtx), so nothing collides. */
export const CAMEO_SIZE = 260;
export const CAMEO_TOP = SAFE_TOP + 64; // under the series bars at the top (the day's sun bar, the duel's score, the what-if badge)
/** The band the medallion takes at the top of a scene: a panel scene with a cameo starts its content below it. */
export const CAMEO_BAND = CAMEO_SIZE + 30;
/** True while the scene being drawn has a CHRONICLER cameo. */
export const CameoCtx = createContext(false);

const Mark: React.FC<{ ch: string; x: number; y: number; size: number; rot: number; k: number; color: string }> = ({ ch, x, y, size, rot, k, color }) =>
  k <= 0.01 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${k})`, fontFamily: 'Georgia, serif', fontWeight: 900, fontSize: size, color, WebkitTextStroke: `5px ${PALETTE.obsidian}`, paintOrder: 'stroke fill', textShadow: '0 4px 0 rgba(0,0,0,0.55)' }}>{ch}</div>
  );

export const ChroniclerCameo: React.FC<{ mood?: CameoMood; say?: string; dur: number; seed?: number }> = ({ mood = 'neutral', say, dur, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const look = useLook();
  const pop = spring({ frame, fps, config: { damping: 8, stiffness: 190, mass: 0.7 } }); // overshoots past 1 and settles: a hop
  const out = interpolate(frame, [dur - 10, dur], [1, 0], clamp);
  if (pop * out <= 0.001) return null;
  // squash and stretch: stretched while it flies in, squashed as it lands, then breathing
  const v = (spring({ frame: frame + 1, fps, config: { damping: 8, stiffness: 190, mass: 0.7 } }) - pop) * 6;
  const sy = 1 + Math.max(-0.07, Math.min(0.08, v * 0.5)) + 0.012 * Math.sin(frame / 7);
  const sx = 1 / Math.sqrt(sy);
  const scale = pop * (0.5 + 0.5 * out);
  const sway = Math.sin((frame + seed * 13) / 8);
  const jolt = Math.exp(-frame / 9);
  // the mood, acted with the whole medallion
  const hop = mood === 'surprise' ? -Math.abs(Math.sin(frame / 4)) * 26 * jolt : 0;
  const lean = mood === 'point' ? 8 * Math.min(1, frame / 10) + 2 * sway : mood === 'doubt' ? -6 + 3 * sway : mood === 'surprise' ? 9 * Math.sin(frame / 2.2) * jolt : 3 * sway;
  const tilt = mood === 'surprise' ? -16 * jolt + 3 * sway : mood === 'doubt' ? 15 + 3 * sway : mood === 'point' ? -9 + 2 * sway : 5 * sway;
  const blink = ((frame + seed * 7) % 72) < 4 && frame > 8;
  const sayFrom = 9;
  const words = (say ?? '').split(/\s+/).filter(Boolean);
  const shown = Math.max(0, Math.min(words.length, Math.floor((frame - sayFrom) / 6) + 1)); // the bubble fills word by word, as it talks
  const talking = !!say && frame > sayFrom && frame < sayFrom + words.length * 6 + 8;
  const talk = talking ? 0.3 + Math.abs(Math.sin(frame * 0.9)) * 0.7 : mood === 'surprise' ? 0.6 : 0;
  const point = mood === 'point' ? spring({ frame: frame - 3, fps, config: { damping: 9, stiffness: 150 } }) * 1.25 : 0;
  const lookAt = mood === 'point' ? 1 : mood === 'doubt' ? -1 : mood === 'surprise' ? 0 : 0.5 * sway;
  const bubble = say ? spring({ frame: frame - sayFrom, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } }) * out : 0;
  const bubbleW = WIDTH - SAFE_RIGHT - (SAFE_LEFT + CAMEO_SIZE + 30);
  const markK = (d: number) => spring({ frame: frame - d, fps, config: { damping: 7, stiffness: 240, mass: 0.5 } }) * out;
  return (
    <div style={{ position: 'absolute', left: SAFE_LEFT, top: CAMEO_TOP, width: CAMEO_SIZE, height: CAMEO_SIZE }}>
      <div style={{ width: CAMEO_SIZE, height: CAMEO_SIZE, transform: `translateY(${hop}px) rotate(${lean + (1 - Math.min(1, pop)) * -40}deg) scale(${scale * sx}, ${scale * sy})`, transformOrigin: '50% 85%', filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.7)) drop-shadow(0 0 22px rgba(240,194,94,0.55))' }}>
        <Seal id={`cameo${seed}`} mood={mood} blink={blink} talk={talk} tilt={tilt} look={lookAt} point={point} boil={Math.floor(frame / 4) % 97} />
      </div>
      {/* the comic marks of the mood, hand-lettered around the medallion */}
      {mood === 'surprise' && <>
        <Mark ch="!" x={CAMEO_SIZE - 6} y={18} size={92} rot={14 + 6 * Math.sin(frame / 3)} k={markK(2)} color={PALETTE.goldLeaf} />
        <Mark ch="!" x={CAMEO_SIZE + 34} y={64} size={66} rot={26 + 6 * Math.sin(frame / 3 + 1)} k={markK(6)} color={PALETTE.goldLeaf} />
      </>}
      {mood === 'doubt' && <Mark ch="?" x={CAMEO_SIZE - 8 + 6 * Math.sin(frame / 10)} y={10 - 8 * Math.sin(frame / 12)} size={96} rot={12 + 8 * Math.sin(frame / 9)} k={markK(4)} color={PALETTE.goldLeaf} />}
      {mood === 'point' && <Mark ch="✦" x={CAMEO_SIZE + 4} y={24} size={58} rot={frame * 4} k={markK(8) * (0.8 + 0.2 * Math.sin(frame / 3))} color={PALETTE.goldLeaf} />}
      {say && bubble > 0.01 && (
        <div style={{ position: 'absolute', left: CAMEO_SIZE + 30, top: CAMEO_SIZE * 0.22, maxWidth: bubbleW, transform: `scale(${bubble}) rotate(${(1 - Math.min(1, bubble)) * -8 - 1.5}deg)`, transformOrigin: '0% 60%' }}>
          {/* the tail of the bubble, pointing at the medallion */}
          <div style={{ position: 'absolute', left: -26, top: 34, width: 0, height: 0, borderTop: '18px solid transparent', borderBottom: '18px solid transparent', borderRight: `30px solid ${PALETTE.ink}` }} />
          <div style={{ position: 'absolute', left: -17, top: 38, width: 0, height: 0, borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderRight: `24px solid ${PALETTE.vellum}` }} />
          <div style={{ padding: '14px 30px 16px', background: `linear-gradient(180deg, ${PALETTE.vellum}, ${PALETTE.parchment})`, border: `5px solid ${PALETTE.ink}`, borderRadius: 26, boxShadow: '0 12px 26px rgba(0,0,0,0.6)', fontFamily: look.italic, fontWeight: 700, fontSize: say.length > 20 ? 50 : 58, lineHeight: 1.08, color: PALETTE.cocoa }}>
            {words.map((w, i) => <span key={i} style={{ opacity: i < shown ? 1 : 0 }}>{w}{i < words.length - 1 ? ' ' : ''}</span>)}
          </div>
        </div>
      )}
    </div>
  );
};
