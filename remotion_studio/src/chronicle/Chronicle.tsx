import React, { useMemo } from 'react';
import { AbsoluteFill, Easing, Freeze, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { Captions, chunkCaptions, fallbackCaptions, keyMarks } from './captions';
import { BOIL, BoilDefs, Corners, clamp, EASE_OUT, InkWords, fit } from './ink';
import { EmphCtx } from './emphasis';
import { CertaintyCtx, FormatCtx, RoundsCtx, SceneIndexCtx } from './series/context';
import { PinnedYear, ScrollRail, lifeYears } from './series/Portrait';
import { DECISION_HOLD, DecisionVignette, decisionArt } from './series/Turning';
import { CaseTab, TheoryMarks, certaintyArt } from './series/Unsolved';
import { DaySunBar, DayTint } from './series/DaySun';
import { DuelScore, duelRounds } from './series/Duel';
import { BranchBadge, WhatIfFork, WhatIfGlow, branchFilter } from './series/WhatIf';
import { Look, LookCtx, lookFor, modernLook, themedLook, useLook } from './looks';
import { ModernBackdrop } from './paper';
import { ArtFilm, FilmShot, buildFilm } from './art/Stage';
import { ArtCtx, FirstCtx, Callout, Chapter, DateScene, Flash, Ledger, ListScene, MapScene, Outro, Quote, Statement, Timeline, Verdict, Versus } from './scenes';
import { CameoCtx, ChroniclerCameo } from './Cameo';
import { Cameo, FPS, HEIGHT, MotionGraphicProps, MotionScene, OVERLAP, SAFE_BOTTOM, SAFE_TOP, WIDTH, totalFrames } from './types';

export { totalFrames };

const SCENES: Record<string, React.FC<{ scene: MotionScene }>> = {
  statement: Statement, chapter: Chapter, date: DateScene, timeline: Timeline, map: MapScene, quote: Quote, ledger: Ledger, versus: Versus, list: ListScene, verdict: Verdict, flash: Flash, outro: Outro,
};
const sceneFor = (t: string) => SCENES[t] ?? SCENES.statement;

type Entrance = 'rise' | 'ink' | 'slide' | 'fade';
const ENTRANCES: Entrance[] = ['rise', 'ink', 'slide', 'fade'];
const enter = (kind: Entrance, p: number): React.CSSProperties => {
  switch (kind) {
    case 'rise': return { opacity: p, transform: `translateY(${(1 - p) * 70}px)` };
    case 'slide': return { opacity: Math.min(1, p * 1.6), transform: `translateX(${(1 - p) * 150}px)` };
    case 'ink': return { clipPath: `circle(${p * 150}% at 50% 52%)`, opacity: Math.min(1, p * 3) };
    default: return { opacity: p };
  }
};

const SceneShell: React.FC<{ scene: MotionScene; index: number; last: boolean; children: React.ReactNode }> = ({ scene, index, last, children }) => {
  const frame = useCurrentFrame();
  const pin = interpolate(frame, [0, OVERLAP], [0, 1], { ...clamp, easing: EASE_OUT });
  const pout = interpolate(frame, [scene.durationInFrames, scene.durationInFrames + OVERLAP], [0, 1], clamp);
  const kind = index === 0 ? 'fade' : ENTRANCES[(index * 7 + scene.type.length) % ENTRANCES.length];
  const style: React.CSSProperties = !last && pout > 0 ? { opacity: 1 - pout, transform: `translateY(${-pout * 24}px)` } : index === 0 ? {} : enter(kind, pin);
  return (
    <SceneIndexCtx.Provider value={index}>
    <CertaintyCtx.Provider value={scene.certainty}>
    <FirstCtx.Provider value={index === 0}>
    <CameoCtx.Provider value={index === 0 || !!scene.cameo}>
    <ArtCtx.Provider value={!!scene.art?.length}>
      <AbsoluteFill style={style}>
        {children}
        <Callout scene={scene} />
      </AbsoluteFill>
    </ArtCtx.Provider>
    </CameoCtx.Provider>
    </FirstCtx.Provider>
    </CertaintyCtx.Provider>
    </SceneIndexCtx.Provider>
  );
};

/** The chronology rail: a thin ruled line down the left edge with a diamond per scene; the part already told is inked in. */
const Rail: React.FC<{ starts: number[]; scenes: MotionScene[]; total: number }> = ({ starts, scenes, total }) => {
  const frame = useCurrentFrame();
  const look = useLook();
  const top = SAFE_TOP + 50;
  const bottom = HEIGHT - SAFE_BOTTOM - 200;
  const h = bottom - top;
  const prog = Math.min(1, frame / Math.max(1, total));
  return (
    <div style={{ position: 'absolute', left: 30, top, width: 4, height: h, background: 'rgba(255,255,255,0.22)', borderRadius: 2, filter: BOIL }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 4, height: h * prog, background: look.accent, borderRadius: 2 }} />
      {starts.map((s, i) => {
        const y = (s / Math.max(1, total)) * h;
        const done = frame >= s;
        return <div key={i} style={{ position: 'absolute', left: -7, top: y - 9, width: 18, height: 18, transform: 'rotate(45deg)', background: done ? look.accent : '#24170d', border: `3px solid ${done ? look.accent : 'rgba(255,255,255,0.5)'}` }} />;
      })}
    </div>
  );
};
const Vignette: React.FC<{ dur: number }> = ({ dur }) => <DecisionVignette frame={useCurrentFrame()} dur={dur} />;
const ForkAt: React.FC<{ dur: number }> = ({ dur }) => <WhatIfFork frame={useCurrentFrame()} dur={dur} />;
const EraCtx = React.createContext<Look>(lookFor(undefined));

/** The last frames fade into the video's own first frame (the same picture, the same headline), so when the Short loops the cut back to the start is invisible.
    A video whose first scene has no picture fades to the hook line on the dark paper instead. */
const TEASE = 26;
const LoopTease: React.FC<{ scene: MotionScene; opening?: FilmShot; era: Look }> = ({ scene, opening, era }) => {
  const frame = useCurrentFrame();
  const look = useLook();
  const p = interpolate(frame, [0, TEASE - 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const C = sceneFor(scene.type);
  if (opening) {
    return (
      <AbsoluteFill style={{ opacity: p }}>
        <ModernBackdrop look={look} frame={frame} />
        <ArtFilm film={[{ ...opening, start: 0, end: opening.end - opening.start, open: false, close: false, beat: false, offset: 0 }]} look={era} /* the same length as the real opening, so the camera is where it was on frame 0 */ />
        <SceneShell scene={scene} index={0} last><C scene={scene} /></SceneShell>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: p, background: 'radial-gradient(ellipse 85% 60% at 50% 50%, #1c130cF5 0%, #0d0805EE 100%)', alignItems: 'center', justifyContent: 'center', padding: 90 }}>
      <InkWords text={scene.text} size={fit(scene.text, 120, 900, 4, look.k, 56)} color={look.ink} font={look.head} weight={look.weight} caps={look.caps} delay={0} stagger={0} />
    </AbsoluteFill>
  );
};

export const MotionGraphic: React.FC<MotionGraphicProps> = ({ scenes, title, look: lookName, theme, captions, format, series }) => {
  if (!scenes?.length) throw new Error('MotionGraphic needs at least one scene');
  const frame = useCurrentFrame();
  const era = themedLook(lookName, theme);
  const look = modernLook(era);
  const chunks = useMemo(() => chunkCaptions(captions?.length ? captions : fallbackCaptions(scenes)), [captions, scenes]);
  const { starts, total } = useMemo(() => {
    let at = 0;
    const s: number[] = [];
    scenes.forEach((sc) => { s.push(at); at += sc.durationInFrames; });
    return { starts: s, total: at };
  }, [scenes]);
  // the pictures of every scene play as one film under the text (art/Stage.tsx), cut where the narration moves on
  const marks = useMemo(() => keyMarks(scenes, starts, chunks.flatMap((c) => c.words)), [scenes, starts, chunks]);
  // THE CHRONICLER's appearances: the brand hook on the first scene (from frame 0, so the loop back to the start stays seamless) and any scene that asks for one,
  // timed on its `at`, else on the scene's first key word, else a third of the way in
  const cameos = useMemo(() => scenes.flatMap((sc, i) => {
    const c: Cameo | undefined = sc.cameo ?? (i === 0 ? { mood: 'point' } : undefined);
    if (!c) return [];
    const s = starts[i], e = s + sc.durationInFrames;
    const firstKey = [...marks.keys.keys()].filter((f) => f >= s && f < e).sort((a, b) => a - b)[0];
    const from = c.at !== undefined ? s + Math.round(c.at * FPS) : i === 0 ? 0 : firstKey !== undefined ? firstKey - 4 : s + Math.round(sc.durationInFrames / 3);
    const dur = Math.min(c.say ? 75 : 60, Math.max(36, total - from - 30));
    return [{ ...c, from, dur, seed: i }];
  }), [scenes, starts, marks, total]);
  const beats = useMemo(() => [...marks.keys.entries()].map(([f, tone]) => ({ f, tone })).sort((a, b) => a.f - b.f), [marks]);
  const film = useMemo(() => buildFilm(scenes, starts, chunks.map((c) => c.s)), [scenes, starts, chunks]);
  // the series mechanics (series/): a duel's rounds and score, a what-if's branches, a day's clock
  const rounds = useMemo(() => { const m = new Map<number, number>(); let n = 0; scenes.forEach((s, i) => { if (s.type === 'versus') m.set(i, ++n); }); return m; }, [scenes]);
  const duel = useMemo(() => duelRounds(scenes, starts), [scenes, starts]);
  const firstVersus = scenes.findIndex((s) => s.type === 'versus');
  const cur = Math.max(0, starts.findIndex((s, i) => frame >= s && frame < s + scenes[i].durationInFrames));
  const branchK = (() => {
    if (format !== 'whatif') return null;
    const val = (i: number) => (scenes[i]?.branch === 'whatif' ? 1 : scenes[i]?.branch === 'real' ? 0 : null);
    const now = val(cur), before = cur > 0 ? val(cur - 1) : null, u = (frame - starts[cur]) / 12;
    if (now === null) return null;
    return before !== null && u < 1 ? before + (now - before) * u : now;
  })();
  const firstWhatIf = format === 'whatif' ? scenes.findIndex((s, i) => s.branch === 'whatif' && i > 0) : -1;
  const years = useMemo(() => (format === 'portrait' ? lifeYears(scenes, starts) : []), [format, scenes, starts]);
  const decision = format === 'turning' ? scenes.findIndex((s) => s.decision) : -1;
  const inDecision = decision >= 0 && frame >= starts[decision] && frame < starts[decision] + scenes[decision].durationInFrames;
  const certainty = format === 'mystery' ? scenes[cur]?.certainty : undefined;
  const caseNo = parseInt((series ?? '').match(/#\s*(\d+)/)?.[1] ?? '1', 10);
  const flash = (() => {
    for (let i = 0; i < scenes.length; i++) if (frame >= starts[i] && frame < starts[i] + scenes[i].durationInFrames) return scenes[i].type === 'flash';
    return false;
  })();
  return (
    <EraCtx.Provider value={era}>
      <LookCtx.Provider value={look}>
        <EmphCtx.Provider value={{ frame, beats }}>
        <AbsoluteFill style={{ width: WIDTH, height: HEIGHT }} data-title={title}>
          <BoilDefs frame={frame} />
          <ModernBackdrop look={look} frame={frame} />
          <AbsoluteFill style={{ filter: branchFilter(branchK), ...(inDecision ? decisionArt(frame - starts[decision]) : {}), ...certaintyArt(certainty) }}>
            {/* at a turning point's decision the picture freezes for half a second */}
            <Freeze frame={decision >= 0 ? starts[decision] + DECISION_HOLD[0] : 0} active={(f) => decision >= 0 && f >= starts[decision] + DECISION_HOLD[0] && f < starts[decision] + DECISION_HOLD[1]}><ArtFilm film={film} look={era} /></Freeze>
          </AbsoluteFill>
          {decision >= 0 && <Sequence from={starts[decision]} durationInFrames={scenes[decision].durationInFrames + 8} layout="none"><Vignette dur={scenes[decision].durationInFrames} /></Sequence>}
          {(certainty === 'theory' || certainty === 'disproved') && <TheoryMarks frame={frame} />}
          {format === 'dayinlife' && <DayTint progress={frame / Math.max(1, total)} />}
          {branchK !== null && <WhatIfGlow k={branchK} />}
          <FormatCtx.Provider value={format}><RoundsCtx.Provider value={rounds}>
          {scenes.map((scene, i) => {
            const C = sceneFor(scene.type);
            const last = i === scenes.length - 1;
            return (
              <Sequence key={i} from={starts[i]} durationInFrames={scene.durationInFrames + (last ? 0 : OVERLAP)} layout="none">
                <SceneShell scene={scene} index={i} last={last}><C scene={scene} /></SceneShell>
              </Sequence>
            );
          })}
          </RoundsCtx.Provider></FormatCtx.Provider>
          {format === 'dayinlife' && <DaySunBar progress={frame / Math.max(1, total)} frame={frame} />}
          {format === 'duel' && firstVersus >= 0 && <DuelScore frame={frame} rounds={duel} left={scenes[firstVersus].left ?? 'Left'} right={scenes[firstVersus].right ?? 'Right'} from={starts[firstVersus]} />}
          {branchK !== null && <BranchBadge k={branchK} frame={frame - starts[cur]} />}
          {firstWhatIf > 0 && <Sequence from={starts[firstWhatIf]} durationInFrames={48} layout="none"><ForkAt dur={48} /></Sequence>}
          <Sequence from={Math.max(0, total - TEASE)} durationInFrames={TEASE} layout="none"><LoopTease scene={scenes[0]} opening={film[0]?.start === 0 ? film[0] : undefined} era={era} /></Sequence>
          {!flash && (format === 'portrait' ? <ScrollRail frame={frame} total={total} years={years} /> : <Rail starts={starts} scenes={scenes} total={total} />)}
          {format === 'portrait' && <PinnedYear frame={frame} years={years} />}
          {format === 'mystery' && <CaseTab frame={frame} certainty={certainty} since={frame - starts[cur]} caseNo={caseNo} />}
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', filter: BOIL }}><Corners color={look.accent2} size={64} inset={26} weight={5} /></div>
          {cameos.map((c) => <Sequence key={`cameo${c.seed}`} from={c.from} durationInFrames={c.dur} layout="none"><ChroniclerCameo mood={c.mood} say={c.say} dur={c.dur} seed={c.seed} /></Sequence>)}
          <Captions chunks={chunks} marks={marks} />
        </AbsoluteFill>
        </EmphCtx.Provider>
      </LookCtx.Provider>
    </EraCtx.Provider>
  );
};
