// Two stills of the planet: frame 0 on black, frame 1 on white (tools/site_planet.mjs takes the transparency from the difference).
const base = { sky: '#ffffff', ground: '#c9b8a8', hemi: 1.35, sun: '#fff4e0', sunI: 2.1, az: 78, el: 14, fog: '#808080', fogNear: 900, fogFar: 1000, sat: 1.12, vig: 0, wrap: 0, sunGlow: 0, clouds: 0, waterDeep: '#2f6f8f', waterShal: '#5fa8bf', glint: '#ffffff', envMaps: false, shadowExt: 11, bloom: 0, wear: 0 };
export const LIGHTS = { black: { ...base, skyTop: '#000000', skyHor: '#000000' }, white: { ...base, skyTop: '#ffffff', skyHor: '#ffffff' } };
export const TOTAL = 2, SHOTS = [{ id: 'black', f: 0, light: 'black' }, { id: 'white', f: 1, light: 'white' }], MOTION_BLUR = false, SHOW_ALL_SETS = true;
export const shotAt = (f) => SHOTS[f < 1 ? 0 : 1], camAt = () => ({ pos: [0, 0, 42], look: [0, 0, 0], fov: 25.6 }), dofAt = () => ({ focus: 40, cinf: 0 });
export const lightFor = (S) => LIGHTS[S.light], worldAt = () => ({ obj: {} }), actorsAt = () => [], fxAt = () => [];
