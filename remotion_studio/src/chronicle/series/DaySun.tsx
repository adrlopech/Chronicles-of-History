import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { clamp } from '../ink';
import { useLook } from '../looks';
import { PALETTE, SKIES } from '../palette';
import { SAFE_LEFT, SAFE_RIGHT, SAFE_TOP, WIDTH } from '../types';

/** A DAY IN: the day passes over the video, from 5:00 at the first frame to 23:00 at the last. */
export const hourAt = (progress: number) => 5 + 18 * Math.max(0, Math.min(1, progress));
const PHASES: [number, string][] = [[5, 'Dawn'], [8, 'Morning'], [12, 'Midday'], [14, 'Afternoon'], [18, 'Dusk'], [20.5, 'Night']];
export const phaseOf = (h: number) => PHASES.filter(([from]) => h >= from).pop()?.[1] ?? 'Dawn';
const clock = (h: number) => { const q = Math.floor(h * 4) / 4; return `${Math.floor(q)}:${String(Math.round((q % 1) * 60)).padStart(2, '0')}`; };

/** The sun bar at the top: a strip of the day's sky (amber dawn, pale gold noon, copper dusk, brown night) framed in ink, the sun (then the moon) riding along it,
 *  and the clock with the phase of the day in a small plate at its left end. */
export const DaySunBar: React.FC<{ progress: number; frame: number }> = ({ progress, frame }) => {
  const look = useLook();
  const h = hourAt(progress);
  const night = h >= 20;
  const x0 = SAFE_LEFT + 236, x1 = WIDTH - SAFE_RIGHT - 10, w = x1 - x0;
  const at = x0 + w * Math.max(0, Math.min(1, progress));
  const appear = interpolate(frame, [0, 10], [0, 1], clamp);
  const y = SAFE_TOP + 22;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: WIDTH, height: y + 40, opacity: appear, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: SAFE_LEFT + 40, top: y - 22, width: 180, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: PALETTE.cocoa, border: `3px solid ${look.accent2}`, borderRadius: 8, boxShadow: '0 6px 14px rgba(0,0,0,0.55)', fontFamily: look.date, color: PALETTE.cream }}>
        <span style={{ fontSize: 26, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{clock(h)}</span>
        <span style={{ fontFamily: look.head, fontSize: 15, letterSpacing: 2, textTransform: 'uppercase', color: look.accent2 }}>{phaseOf(h)}</span>
      </div>
      <div style={{ position: 'absolute', left: x0, top: y - 8, width: w, height: 16, borderRadius: 8, border: `3px solid ${PALETTE.ink}`, boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
        background: `linear-gradient(90deg, ${SKIES.dawn.mid} 0%, ${SKIES.dawn.bottom} 14%, ${SKIES.day.bottom} 39%, ${SKIES.day.mid} 50%, ${SKIES.dusk.bottom} 70%, ${SKIES.dusk.mid} 80%, ${SKIES.night.mid} 90%, ${SKIES.night.top} 100%)` }} />
      {[6, 12, 18].map((hh) => <div key={hh} style={{ position: 'absolute', left: x0 + ((hh - 5) / 18) * w - 1.5, top: y + 9, width: 3, height: 9, background: PALETTE.cream, opacity: 0.7 }} />)}
      <svg width={56} height={56} viewBox="-28 -28 56 56" style={{ position: 'absolute', left: at - 28, top: y - 28, overflow: 'visible', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.6))' }}>
        {night ? (
          <g><circle r={15} fill={PALETTE.vellum} stroke={PALETTE.ink} strokeWidth={3} /><circle cx={7} cy={-5} r={12} fill={SKIES.night.mid} /></g>
        ) : (
          <g transform={`rotate(${frame * 2})`}>
            {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -26 L4 -17 L-4 -17Z" transform={`rotate(${i * 45})`} fill={PALETTE.gold} stroke={PALETTE.ink} strokeWidth={1.5} />)}
            <circle r={14} fill={PALETTE.goldLeaf} stroke={PALETTE.ink} strokeWidth={3} />
          </g>
        )}
      </svg>
    </div>
  );
};

/** The colour temperature of the day over the picture: a warm amber dawn, a clear noon, a copper dusk and a deep brown night (multiplied over the art, under the text). */
export const DayTint: React.FC<{ progress: number }> = ({ progress }) => {
  const h = hourAt(progress);
  const k = (pts: number[]) => interpolate(h, [5, 8, 12, 16, 19, 21, 23], pts, clamp);
  const r = k([255, 255, 255, 255, 214, 120, 96]), g = k([196, 230, 255, 238, 150, 86, 66]), b = k([140, 200, 255, 214, 110, 60, 46]);
  return <AbsoluteFill style={{ background: `rgb(${r.toFixed(0)}, ${g.toFixed(0)}, ${b.toFixed(0)})`, mixBlendMode: 'multiply', pointerEvents: 'none' }} />;
};

/** The rustic icon of a day-in-the-life stat card, picked from what the figure counts. */
export const statIcon = (unit?: string) => {
  const u = (unit ?? '').toLowerCase();
  if (/kg|kilo|pound|lb|ton/.test(u)) return 'column' as const;
  if (/mile|km|kilomet|league|step|pace/.test(u)) return 'compass' as const;
  if (/year|day|hour|minute|watch|shift/.test(u)) return 'hourglass' as const;
  if (/denari|coin|pay|wage|dollar|pound sterling|shilling|silver|gold/.test(u)) return 'coin' as const;
  if (/block|stone|brick/.test(u)) return 'pyramid' as const;
  if (/men|soldier|people|worker|crew/.test(u)) return 'sword' as const;
  return 'scroll' as const;
};
