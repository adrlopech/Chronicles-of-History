import { createContext } from 'react';

/** The video's content format (mystery, dayinlife, turning, lies, whatif, duel, journey, portrait): the series components key off it. */
export const FormatCtx = createContext<string | undefined>(undefined);
/** The index of the scene being drawn, and for a duel the round number of each versus scene (1-based, by scene index). */
export const SceneIndexCtx = createContext(0);
/** Unsolved videos: the certainty of the scene being drawn (a theory's panel has a dashed frame, a ruled-out one is struck through). */
export const CertaintyCtx = createContext<'fact' | 'theory' | 'disproved' | undefined>(undefined);
export const RoundsCtx = createContext<Map<number, number>>(new Map());

/** The two sides of a History Duel: brick red for the first contender, old gold for the second (the palette has no blue). */
export const SIDE_A = { fill: '#A8442A', lit: '#E0653F', deep: '#6B2D2A' };
export const SIDE_B = { fill: '#B9822A', lit: '#F0C25E', deep: '#6B430A' };
