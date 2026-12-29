# 10. Ready-made scenes

Eighteen whole sets, each built with one line in `src/world.js` and placed with one line in `web/story.js`.
They exist so videos stop happening in one room. Each passed `make_video.py <slug> check` with actors on every spot below.

```js
// src/world.js (scenes ~60 m apart; same x, z and options as in story.js)
setStreet(0, 0, { seed: 2 });
setCourt(60, 0, { arms: 'M' });

// web/story.js
const ST = K.place('street', 0, 0, { seed: 2 }), CT = K.place('court', 60, 0);
{ id: 'arrive', a: 0, b: 60, set: 'street', cam: ST.shot('wide', 'low', [44, 40]) }        // camera move from cam 'wide' to cam 'low'
P('ana', { expr: 'smile' }, ST.at('pavementC', 0.8))                                   // actor on a spot, nudged 0.8 m in x
export const LIGHTS = { street: { ...K.LIGHT[ST.light] }, court: { ...K.LIGHT[CT.light] } };
```

`at(spot, dx, dz)` returns the world position (y = floor height at that spot: deck, dais, platform). `cam(name)` returns [pos, look].
Still check every video: a spot can clash with your own props or camera. Actors meant to stand behind bars get `{ check: false }`.

## 1. `street`: `setStreet(x, z, { seed, night: true, length, names: [...] })`

19th-century city street: cobbles, pavement, facades with shops and signs, gas lamps, hand cart.

- Stories: scams, inventors, London / Paris / New York.
- Spots: centre, road, cart, pavementL, pavementC, pavementR, doorway.
- Cameras: wide, low, high, pavement, close.
- Light: `K.LIGHT.street` (`streetNight` with `night: true`).

## 2. `ship`: `setShipDeck(x, z, { hull, sail, flag })`

big sailing-ship deck on open water: two masts (sails above head height), helm on the quarterdeck, cannons, rope.

- Stories: voyages, mutinies, explorers, shipwrecks.
- Spots: helm, quarterdeck, mainmast, bow, railL, railC, railR, hatch, cannon.
- Cameras: wide, helm, low, mast, rail.
- Light: `K.LIGHT.atSea`.

## 3. `court`: `setCourt(x, z, { arms: 'J', wood })`

courtroom: judge's bench on a dais, coat of arms, witness stand, jury box, counsel tables, the bar, public benches.

- Stories: famous trials, absurd sentences.
- Spots: judge, witness, defendant, counsel, clerk, door, aisle jury0..5, public0..5.
- Cameras: wide, judge, witness, jury, high, table.
- Light: `K.LIGHT.court`.

## 4. `throne`: `setThrone(x, z, { banner: [bg, fg], carpet, arms })`

throne room: marble hall, long carpet to a stepped dais, throne under a canopy, columns, banners, braziers.

- Stories: kings, impostors, courts, coronations.
- Spots: throne, dais, guardL, guardR, door carpet0..7, courtL0..3, courtR0..3.
- Cameras: wide, throne, side, high, approach.
- Light: `K.LIGHT.throne`.

## 5. `camp`: `setCamp(x, z, { flag })`

army camp: tents, palisade, cannons and shot, campfire, flag, hills.

- Stories: wars, military hoaxes, generals.
- Spots: fire, fireL, fireR, cannon, tent, flag, centre, gate.
- Cameras: wide, fire, cannon, high, tents.
- Light: `K.LIGHT.camp`.

## 6. `desert`: `setDesert(x, z, { seed })`

desert dig: dunes, pyramid, obelisk, expedition tent and table, dig ring with a stone doorway, palms.

- Stories: Egypt, archaeologists, tombs, forgeries.
- Spots: tent, table, dig, digDoor, obelisk, centre, palm.
- Cameras: wide, pyramid, dig, tent, high.
- Light: `K.LIGHT.desert`.

## 7. `castle`: `setCastle(x, z, { banner: [bg, fg] })`

castle: curtain wall with crenels, two round towers, gatehouse with portcullis, moat and drawbridge, torches, banners.

- Stories: sieges, famous prisons, the Middle Ages.
- Spots: bridge, gate, bank, bankL, bankR, field, wallTop.
- Cameras: wide, gate, tower, high, bridge.
- Light: `K.LIGHT.castle`.

## 8. `station`: `setStation(x, z, { name, loco, car })`

railway station: platform with canopy and clock (camera side), tracks, steam locomotive and carriage behind.

- Stories: train robberies, record journeys, tycoons.
- Spots: platformL, platformC, platformR, clock, bench, edge, track.
- Cameras: wide, platform, loco, clock, low.
- Light: `K.LIGHT.station`.

## 9. `market`: `setMarket(x, z, { seed })`

town square: fountain, striped stalls with fruit, crates, bunting, low houses.

- Stories: old towns, hoaxes, crowds.
- Spots: fountain, stallL, stallR, stallW, crates, centre, cart, left, right.
- Cameras: wide, fountain, stall, high, low.
- Light: `K.LIGHT.market`.

## 10. `prison`: `setPrison(x, z, { })`

cell block: three barred cells with cots, high barred windows, guard's desk, key ring, swinging lantern.

- Stories: escapes, famous prisoners.
- Spots: cell0, cell1, cell2, corridor, guard, bars, door.
- Cameras: wide, cell, corridor, guard, high.
- Light: `K.LIGHT.prison`.

## 11. `mountain`: `setMountain(x, z, { flag })`

snowfield: peaks, climbers' dome tents, ice rocks, fixed rope up the slope to a summit flag (snow falls).

- Stories: expeditions, survival, records.
- Spots: camp, tentL, tentR, rope, centre, rocks, summit.
- Cameras: wide, summit, camp, low, high.
- Light: `K.LIGHT.snow`.

## 12. `press`: `setPress(x, z, { paper: 'THE HERALD' })`

newspaper works: big press, paper rolls, stacks, drying lines of front pages, type case, desk with typewriter.

- Stories: press hoaxes, fake headlines.
- Spots: press, desk, stacks, typecase, centre, lines, door.
- Cameras: wide, press, desk, lines, high.
- Light: `K.LIGHT.press`.

## 13. `office`: `setOffice(x, z, { name, desk, wall, dado })`
Registry with card drawers, counter, desks and checked floor. Spots: clerk, counter, counterR, deskR, deskL, files, centre, door, window, drawers.
Cameras: wide, counter, low, desk, files, high.

## 14. `control`: `setControl(x, z, { title, clocks })`
Cold War control room with a map wall. In worldAt: `level` 0-5 (alarm board), `alarm` true/false, `tracks` 0-1 (lines on the map); object `redphone`.
Spots: chief, chiefR, map, mapR, opL, opC, opR, backL, backC, backR, door, aisleL, aisleR. Cameras: wide, front (faces of the operators), map, low, phone, high, alarm.

## 15. `battleship`: `setBattleship(x, z, { fake, name, hull, flag })`
Warship at sea; `fake: true` = wood and canvas guns. Keep it 70 m or more from other sets. Objects: turretA, turretB, gunsA, gunsB.
Spots: bow, gunA, gunAL, waist, waistC, waistR, door, gunB, aft, bridge, bridgeL. Cameras: wide, beam, guns, muzzle, waist, low, bridge, high (people are small in wide, beam and high).

## 16. `bank`: `setBank(x, z, { name, vault: 0 | 1 })`
Tellers, vault with gold, marble. Objects: vaultDoor, vaultWheel, goldpile. Film the tellers with the `teller` camera: from the side the grille covers faces.
Spots: teller1-3, window1-3, vault, vaultR, manager, desk, centre, door, queue. Cameras: wide, teller, vault, low, desk, high.

## 17. `gallery`: `setGallery(x, z, { wall, title, hero, heroW, heroH })`
Museum room; `hero: (g, w, h) => {}` draws the story's painting on the easel (object `easel`).
Spots: easelL, easelR, front, frontL, frontR, bench, left, right, door, table. Cameras: wide, easel, back, low, side, high.

## 18. `parlour`: `setParlour(x, z, { paper: [bg, fg], sofa, hour })`
Victorian drawing room with a fire. Objects: clock, tea, door.
Spots: hearth, hearthR, tea, teaL, window, piano, door, centre, front, sofa, clock. Cameras: wide, hearth, tea, window, door, low, high.

## Actions, builds and big props
- In a beat's cast: `act: 'hammer'` or `act: { name: 'carry', prop: 'cake', per, f0 }`. Names: hammer, saw, dig, paint, write, run, carry, hold, push, phone, shout, cheer, shiver, kneel, fall, jump.
- Also `propS` (prop size), `propB` (two-hand load), `stance`, `lean`. In CAST: `build: 'stout' | 'tall' | 'thin'`, `cape`, `skirt`, `hem`.
- Costumes, hats and props shared by all videos are in `characters/wardrobe.js`.
- Sets 45 m or more away are hidden unless they are the nearest one. Export `SHOW_ALL_SETS = true` from story.js to keep them.
