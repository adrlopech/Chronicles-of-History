/** Data contract of the MotionGraphic composition (The Chronicles of History). Everything on screen comes from these props. */
export type SceneType =
  | 'statement' | 'chapter' | 'date' | 'timeline' | 'map' | 'quote' | 'ledger' | 'versus' | 'list' | 'verdict' | 'flash' | 'outro';

import type { ArtShot } from './art/vocab';

export type IconName =
  | 'column' | 'laurel' | 'sword' | 'ship' | 'crown' | 'scroll' | 'hourglass' | 'castle' | 'quill' | 'key' | 'coin' | 'compass' | 'pyramid' | 'book' | 'gear' | 'sun';

export interface MotionScene {
  type: SceneType;
  text: string; // main line. date: the year ("476"); chapter: the chapter title; map: the title above the map
  accentText?: string; // the accent phrase, italic in rubric colour with a hand-drawn underline. date: the event line; chapter: the subtitle; quote: the attribution
  kicker?: string; // small capitals label. date / map: the place
  value?: number; // ledger: the figure counted up (avoid decimals). date: the year as a number. chapter: the chapter number
  unit?: string; // ledger: suffix after the figure ("soldiers"). date: the era marker ("AD", "BC")
  items?: string[]; // timeline: up to 5 "year|label"; map: up to 5 "Place|x|y" (x, y in 0-100); list: 2-4 short lines; outro: the two vote options
  left?: string; // versus: left contender
  right?: string;
  leftValue?: number;
  rightValue?: number;
  winner?: 'left' | 'right' | 'none';
  verdict?: 'myth' | 'fact' | 'partly';
  art?: ArtShot[]; // 1-2 vector illustration shots drawn behind the scene (see art/vocab.ts); the picture changes from shot to shot as the narration moves on
  icon?: IconName; // the engraving drawn on a statement scene (picked from the words when empty)
  callout?: string; // a short marginal note (a figure, a name) that appears mid-scene
  calloutCue?: number; // seconds after the scene starts at which the narrator says it
  accentCue?: number; // seconds after the scene starts at which the narrator says the accent phrase: its underline is drawn then
  light?: boolean; // ignored (looks decide light or dark); kept so older scripts still validate
  cursor?: string; // ignored
  transition?: string; // ignored (entrances are picked per scene)
  narration?: string; // spoken line (used by the pipeline for the voice; not drawn)
  decision?: boolean; // turning-point videos: the scene of the decision itself (the picture holds its breath under a crimson vignette)
  certainty?: 'fact' | 'theory' | 'disproved'; // unsolved videos: a fact on record, a theory, or a theory the evidence rules out
  branch?: 'real' | 'whatif'; // what-if videos: is this scene real history or the counterfactual (the real one is drained of colour, the counterfactual glows gold)
  cameo?: Cameo; // THE CHRONICLER pops up during this scene (the first scene gets one by itself)
  keywords?: string[]; // 1-2 words of the narration the captions light up (as spoken); without them the caption lights each word as it is said
  keywordTone?: 'gold' | 'red'; // the key words' colour: gold, or brick red for loss, death, danger
  durationInFrames: number;
}

export type CameoMood = 'neutral' | 'point' | 'surprise' | 'doubt';
/** A short appearance of the mascot: when (seconds after the scene starts; by default on the scene's first key word, else at a third of the scene), what it says (a few words) and its face. */
export interface Cameo {
  at?: number;
  say?: string;
  mood?: CameoMood;
}

export interface CaptionWord {
  w: string;
  s: number; // first frame of the word in the whole video
  e: number;
}

export interface MotionGraphicProps {
  title: string;
  series?: string;
  format?: string; // the content format (mystery, dayinlife, turning, lies, whatif, duel, journey, portrait): the series components key off it
  theme?: string; // the colour theme (palette.ts THEMES): gilded, sepia, ember, regal, bronze, ivory or smoke
  look?: string; // an era look (looks.ts): antiquity, manuscript, seachart, empire, industrial, wartime
  captions?: CaptionWord[];
  scenes: MotionScene[];
}

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
/** Shorts / TikTok cover the top ~12% and the bottom ~20% with their own interface: nothing important lives there. */
export const SAFE_TOP = Math.round(HEIGHT * 0.12);
export const SAFE_BOTTOM = Math.round(HEIGHT * 0.2);
/** Shorts and TikTok put their buttons (like, comment, share) down the right edge: faces, headlines, captions and markers stay left of it. */
export const SAFE_RIGHT = Math.round(WIDTH * 0.12);
export const SAFE_LEFT = 54;
/** The area where everything that must be read lives (the picture may bleed past it). */
export const SAFE_AREA = { top: SAFE_TOP, bottom: HEIGHT - SAFE_BOTTOM, left: SAFE_LEFT, right: WIDTH - SAFE_RIGHT };
export const CAPTION_SPACE = 250;
export const OVERLAP = 12; // frames a scene stays under the next one while they cross
export const CHANNEL = '@chroniclesofhistorytv';
export const totalFrames = (scenes: MotionScene[]) => scenes.reduce((a, s) => a + s.durationInFrames, 0);
