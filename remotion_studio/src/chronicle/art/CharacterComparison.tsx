import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Seal } from '../../brand/Brand';
import { lookFor } from '../looks';
import { makeColors } from './palette';
import { Costumed } from './costumes';
import { Action, PersonKind } from './vocab';

/** A side-by-side check (not used in videos): THE CHRONICLER as he appears in the videos next to three characters drawn by the same system,
 *  a Roman legionary, a Viking and a scientist, to see that they share one hand: `npx remotion still CharacterComparison out.png --frame=30`. */
const CAST: [PersonKind, Action, string, string][] = [['legionary', 'salute', 'antiquity', 'Legionary'], ['viking', 'shout', 'manuscript', 'Viking'], ['scientist', 'think', 'industrial', 'Scientist']];
export const CharacterComparison: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #F4E6C8, #D2B074)' }}>
      <div style={{ position: 'absolute', left: 300, top: 90, width: 480, height: 480 }}>
        <Seal id="cmp" mood="neutral" boil={Math.floor(frame / 4) % 97} tilt={-4} />
      </div>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {CAST.map(([who, act, era], i) => (
          <g key={who} transform={`translate(${190 + i * 350} ${i === 1 ? 1500 : 1560}) scale(${i === 1 ? 4.4 : 4})`}>
            <Costumed c={makeColors(lookFor(era), 'day')} t={frame / 30} seed={i * 2.3} who={who} act={act} />
          </g>
        ))}
      </svg>
      {CAST.map(([, , , name], i) => (
        <div key={name} style={{ position: 'absolute', left: 190 + i * 350 - 150, width: 300, top: 1600, textAlign: 'center', fontFamily: 'Georgia, serif', fontSize: 34, fontWeight: 700, color: '#3B2411' }}>{name}</div>
      ))}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 590, textAlign: 'center', fontFamily: 'Georgia, serif', fontSize: 34, fontWeight: 700, color: '#3B2411' }}>The Chronicler</div>
    </AbsoluteFill>
  );
};
