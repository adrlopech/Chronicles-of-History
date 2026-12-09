import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Seal } from '../brand/Brand';
import { clamp } from './ink';
import { useLook } from './looks';
import { PALETTE } from './palette';
import { CameoMood, CAPTION_SPACE, HEIGHT, SAFE_BOTTOM, SAFE_LEFT, SAFE_RIGHT, WIDTH } from './types';

/** THE CHRONICLER on screen: the channel's mascot in a gilt medallion at the bottom left of the caption band (inside the safe area; the captions step aside while it is up),
 *  with an optional speech bubble of a few words in the free strip above the caption line, so it never covers a headline or a figure. It pops in with an overshoot, blinks, moves its mouth while its bubble is up, tilts its head with the mood, points with the quill,
 *  and its pencil line boils 7.5 times a second. Used for the brand hook in the first two seconds and for one or two key moments (a figure, a twist, a doubt). */
export const CAMEO_SIZE = 190;
export const CAMEO_TOP = HEIGHT - SAFE_BOTTOM - CAPTION_SPACE + 22;
/** How far the captions move right while the medallion is up. */
export const CAMEO_INSET = CAMEO_SIZE + 18;

export const ChroniclerCameo: React.FC<{ mood?: CameoMood; say?: string; dur: number; seed?: number }> = ({ mood = 'neutral', say, dur, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const look = useLook();
  const pop = spring({ frame, fps, config: { damping: 10, stiffness: 170, mass: 0.7 } }); // overshoots past 1 and settles
  const out = interpolate(frame, [dur - 10, dur], [1, 0], clamp);
  const scale = pop * (0.6 + 0.4 * out) * out;
  if (scale <= 0.001) return null;
  const sway = Math.sin((frame + seed * 13) / 9);
  const jolt = Math.exp(-frame / 8); // the surprise kicks the head back, then it settles
  const tilt = mood === 'surprise' ? -10 * jolt + 2 * sway : mood === 'doubt' ? 9 + 2 * sway : mood === 'point' ? -5 + 1.5 * sway : 3 * sway;
  const blink = ((frame + seed * 7) % 78) < 4 && frame > 6;
  const sayFrom = 8, sayWords = (say ?? '').split(/\s+/).filter(Boolean).length;
  const talking = !!say && frame > sayFrom && frame < sayFrom + sayWords * 8 + 6;
  const talk = talking ? Math.abs(Math.sin(frame * 0.85)) * 0.85 : 0;
  const point = mood === 'point' ? spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 140 } }) : 0;
  const lookAt = mood === 'point' ? 1 : mood === 'doubt' ? -0.8 : mood === 'surprise' ? 0 : 0.4 * sway;
  const bubble = say ? spring({ frame: frame - sayFrom, fps, config: { damping: 12, stiffness: 200, mass: 0.6 } }) * out : 0;
  const bubbleW = WIDTH - SAFE_RIGHT - (SAFE_LEFT + CAMEO_SIZE + 26);
  return (
    <div style={{ position: 'absolute', left: SAFE_LEFT, top: CAMEO_TOP, width: CAMEO_SIZE, height: CAMEO_SIZE }}>
      <div style={{ width: CAMEO_SIZE, height: CAMEO_SIZE, transform: `scale(${scale}) rotate(${(1 - Math.min(1, pop)) * -30}deg)`, transformOrigin: '50% 60%', filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.65)) drop-shadow(0 0 16px rgba(240,194,94,0.45))' }}>
        <Seal id={`cameo${seed}`} mood={mood} blink={blink} talk={talk} tilt={tilt} look={lookAt} point={point} boil={Math.floor(frame / 4) % 97} />
      </div>
      {say && bubble > 0.01 && (
        <div style={{ position: 'absolute', left: CAMEO_SIZE + 26, top: -6, maxWidth: bubbleW, transform: `scale(${bubble})`, transformOrigin: '0% 70%' }}>
          {/* the tail of the bubble, pointing at the medallion */}
          <div style={{ position: 'absolute', left: -20, bottom: 18, width: 0, height: 0, borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderRight: `24px solid ${PALETTE.ink}` }} />
          <div style={{ position: 'absolute', left: -13, bottom: 21, width: 0, height: 0, borderTop: '11px solid transparent', borderBottom: '11px solid transparent', borderRight: `19px solid ${PALETTE.vellum}` }} />
          <div style={{ padding: '8px 24px 10px', whiteSpace: 'nowrap', background: `linear-gradient(180deg, ${PALETTE.vellum}, ${PALETTE.parchment})`, border: `4px solid ${PALETTE.ink}`, borderRadius: 22, boxShadow: '0 10px 22px rgba(0,0,0,0.55)', fontFamily: look.italic, fontWeight: 700, fontSize: say.length > 22 ? 36 : 42, lineHeight: 1.1, color: PALETTE.cocoa }}>
            {say}
          </div>
        </div>
      )}
    </div>
  );
};
