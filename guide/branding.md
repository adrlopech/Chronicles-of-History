# Branding: The Chronicles of History

Channel: YouTube / TikTok `@chroniclesofhistorytv`. Promise: *real stories, drawn alive; a new one every day.*
The brand is a character in a round badge (like the sister channel's bold emblem) set in brown and gold, and the banner is an illuminated panorama of history on parchment.

## The mark: a character, The Chronicler
The channel's emblem is a mascot: **The Chronicler**, a kindly white-bearded scribe with a gold laurel wreath, a brown cloak with a gold clasp, a scroll in one hand and a quill in the other. He sits in a round badge (gold double ring, rays of gold leaf over brown leather). His face follows the language of the people in the videos (big round eyes with a highlight, rosy cheeks, a smile), only larger.
Source: `remotion_studio/src/brand/Brand.tsx` (`Seal` is the badge, `Cosmos` the ground; `simple` is the flat gold watermark). The badge also closes every video (outro scene) and is the avatar.

## Wordmark
**THE CHRONICLES OF HISTORY** in Cinzel Decorative 900, dark brown ink on a parchment scroll, with a gold-brown rule and the tagline *True stories, drawn alive. A new one every day.* in Cormorant italic. On dark grounds the same words are set cream (Playfair Display 900) with **of History** in gold italic.

## Palette: brown and gold (the official palette is in `guide/palette.md`)
Brown leather, bronze and gold leaf on a dark ground; cream for text.
| Role | Colour |
|---|---|
| Dark ground | `#100904` to `#24150A` |
| Warm brown (gradient sides, the badge) | `#442812`, `#3C2410`, `#6A4220` |
| Cloak | `#9A6335`, `#6E4224`, `#40230F` |
| Gold foil | highlight `#FFF1BF`, mid `#F0C25E`, low `#B9822A`, deep `#6B430A` |
| Cream (text, parchment) | `#FFF4D8`, `#F4E6C8` |
| Ember (the gem on the clasp, the quill nib, small accents) | `#FF7A55` |

Each era of a video keeps its own accent pair (`looks.ts`); the brand colours are the constant.

## Assets (`assets/brand/`, made by `node scripts/make_brand_assets.mjs`)
| File | Size | Where |
|---|---|---|
| `avatar.png` | 800 x 800 | YouTube and TikTok profile picture (both crop it to a circle; the badge is already round) |
| `youtube_banner.png` | 2560 x 1440 | YouTube channel art: an **illuminated panorama of history**. Sepia sky with gold rays and a low sun; a full horizon of monuments of every age in three hazy rows, edge to edge (an obelisk, the pyramids, a ziggurat, Stonehenge, the Sphinx, a Greek temple, the Colosseum, an aqueduct, a triumphal arch, a mosque, a palace, a cathedral, a clock tower, a windmill, an observatory, a lighthouse, a pagoda, a Japanese castle, the Great Wall and more); a flock of birds, long clouds and a camel caravan in silhouette; a double gold frame with corner brackets and top and bottom ornaments; the Chronicler's badge and the title on a large parchment scroll (a torn, stained sheet of aged paper with a darker one peeking out behind it) at the centre. Badge, scroll and tagline sit in the 1546 x 423 box every device shows |
| `watermark.png` | 300 x 300, transparent | YouTube Studio > Customization > Branding > Video watermark (the Chronicler's head in plain gold inside the ring) |

Covers (thumbnails) are posters made by `scripts/render_cover.mjs` with the same gold foil, the channel's Cinzel capitals and the series plate (`Cover.tsx`); the hook sits on a torn parchment strip in dark Playfair italic, and the poster is built on a shot of the protagonist (the character who leads the most shots).

## Type system (videos, covers, website)
| Role | Face | Where |
|---|---|---|
| Headlines, captions, plates, the brand name | Cinzel 800, capitals | every video, cover and the website |
| Years and figures | Playfair Display 900 | date, ledger, versus scenes |
| Accent phrase, hooks | Playfair Display italic 700 | the parchment strip, accent lines |
| Lines of lists and timelines | EB Garamond 800 | data panels |

One system for every era since the December 2026 rebrand: the era shows in the drawing and the accent colours, not in the typeface.

## What YouTube shows of the banner
Phones: the centre 1546 x 423; tablets: 1855 x 423; desktop: 2560 x 423; TV: everything. The badge, the title scroll and the tagline are inside the phone band, so every device shows them; the two scraps of torn paper (pieces of the same aged sheet as the title scroll) either side of the title ("A NEW STORY EVERY DAY" with an hourglass, and "FIND US ON" with the YouTube and TikTok marks) show on tablets, desktop and TV and sit just outside the phone band; the monuments, birds and clouds are for the wider screens. (To preview the phone band: crop `youtube_banner.png` at x 507, y 508, 1546 x 423.)

## Rules
- The Chronicler is never recoloured, stretched or placed on a light background; keep his badge whole (ring included).
- Gold is for the ring, titles and years; the glass tiles carry gold engravings. Everything else is cream or soft cream-brown on the dark brown gradient.
- The banner looks historical, not technological: parchment, ink, sepia and monuments; no grids, sparkles, glass tiles or monospaced type.
- Official handles: `@chroniclesofhistorytv` on both platforms. Never the Silicon Verdict channels.
