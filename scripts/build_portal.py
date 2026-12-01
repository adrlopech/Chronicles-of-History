"""Builds the web portal (docs/): index, privacy, terms, 404, site.css and site.js.

Run: python3 scripts/build_portal.py   (then python3 docs/check_portal.py). The portal is plain static files for GitHub Pages: no cookies, no analytics, nothing loaded from other hosts.
"""
import json
import re
from datetime import datetime
from pathlib import Path

D = Path(__file__).resolve().parent.parent / "docs"
BASE = "https://adrlopech.github.io/Chronicles-of-History"
VIDEOS = json.loads((D / "data" / "videos.json").read_text(encoding="utf-8"))  # scripts/update_site_videos.py keeps it current
_SCHED = D / "data" / "schedule.json"
SCHEDULE = json.loads(_SCHED.read_text(encoding="utf-8")) if _SCHED.is_file() else []  # the videos still to come (same script, from the batch manifests)
_BATCH = (D.parent / "scripts" / "genera_batch.py").read_text(encoding="utf-8")
SLOTS_UTC = re.findall(r'"(\d\d:\d\d)"', re.search(r"DEFAULT_SLOTS_UTC = \[(.*?)\]", _BATCH).group(1))  # the publishing rhythm, read from the batch so the site follows it
PUBLISH_DAYS = [int(x) for x in re.findall(r"\d", re.search(r"PUBLISH_DAYS = \((.*?)\)", _BATCH).group(1))]  # 0 = Monday
DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
YT = "https://www.youtube.com/@chroniclesofhistorytv"
TT = "https://www.tiktok.com/@chroniclesofhistorytv"
REPO = "https://github.com/adrlopech/Chronicles-of-History"
VOCAB = (D.parent / "remotion_studio" / "src" / "chronicle" / "art" / "vocab.ts").read_text(encoding="utf-8")


def ver(text: str) -> str:
    """A short fingerprint of a file's content for its URL (site.css?v=...): a visitor's browser fetches the new file after each change instead of an old cached copy."""
    import hashlib
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]


def vocab_count(name: str) -> int:
    """How many entries a list of the art vocabulary has (remotion_studio/src/chronicle/art/vocab.ts), so the workshop numbers follow the engine."""
    m = re.search(rf"export const {name} = \[(.*?)\] as const", VOCAB, re.S)
    return len(re.findall(r"'(\w+)'", m.group(1))) if m else 0


# ---------------------------------------------------------------- the skyline: monuments of every age, drawn as silhouettes
def skyline() -> str:
    far, mid, near = [], [], []
    pyr = lambda x, w, h: f'<polygon points="{x},400 {x + w / 2},{400 - h} {x + w},400"/>'
    obelisk = lambda x, h: f'<polygon points="{x},400 {x + 9},{400 - h + 46} {x + 16},{400 - h} {x + 23},{400 - h + 46} {x + 32},400"/>'

    def pagoda(x, s=1.0):
        out, y, w = "", 400, 78 * s
        for i in range(5):
            h = 34 * s
            out += f'<rect x="{x - w / 2 + 10}" y="{y - h}" width="{w - 20}" height="{h}"/>'
            out += f'<polygon points="{x - w / 2 - 14},{y - h} {x + w / 2 + 14},{y - h} {x + w / 2 - 6},{y - h - 14 * s} {x - w / 2 + 6},{y - h - 14 * s}"/>'
            y -= h + 14 * s
            w *= 0.82
        return out + f'<rect x="{x - 2}" y="{y - 40 * s}" width="4" height="{40 * s}"/>'

    def temple(x, w):
        cols = "".join(f'<rect x="{x + 14 + i * (w - 28) / 7}" y="318" width="9" height="74"/>' for i in range(8))
        return (f'<polygon points="{x - 6},302 {x + w / 2},262 {x + w + 6},302"/><rect x="{x - 8}" y="302" width="{w + 16}" height="14"/>{cols}'
                f'<rect x="{x - 14}" y="392" width="{w + 28}" height="8"/><rect x="{x - 8}" y="384" width="{w + 16}" height="8"/>')

    def colosseum(x, w):
        arches = "".join(f'<path d="M{x + 18 + i * 34},{310 + r * 30} v-14 a9,9 0 0 1 18,0 v14z" fill="black"/>' for r in range(3) for i in range(int((w - 30) / 34)))
        return (f'<mask id="colo"><rect x="{x}" y="270" width="{w}" height="130" fill="white"/>{arches}</mask>'
                f'<rect x="{x}" y="270" width="{w}" height="130" rx="6" mask="url(#colo)"/>')

    def castle(x):
        def tower(tx, tw, th):
            cren = "".join(f'<rect x="{tx + k * tw / 5}" y="{400 - th - 12}" width="{tw / 8}" height="12"/>' for k in range(5))
            return f'<rect x="{tx}" y="{400 - th}" width="{tw}" height="{th}"/>{cren}'
        return (tower(x, 38, 150) + tower(x + 118, 38, 150) + tower(x + 38, 80, 110)
                + f'<polygon points="{x + 52},{400 - 150} {x + 71},{400 - 205} {x + 90},{400 - 150}"/>'
                + f'<polygon points="{x + 130 - 14},{400 - 150} {x + 137},{400 - 190} {x + 156 - 12},{400 - 150}"/>')

    def windmill(x):
        blades = "".join(f'<rect x="-4" y="-78" width="8" height="78" transform="rotate({a})"/><rect x="4" y="-78" width="26" height="22" transform="rotate({a})"/>' for a in (0, 90, 180, 270))
        return (f'<polygon points="{x - 22},400 {x - 12},300 {x + 12},300 {x + 22},400"/><polygon points="{x - 15},300 {x},284 {x + 15},300"/>'
                f'<g class="blades" style="transform-origin:{x}px 296px;transform-box:view-box"><g transform="translate({x},296)">{blades}</g></g>')

    def rocket(x):
        return (f'<path d="M{x},206 C{x + 16},238 {x + 16},300 {x + 14},350 L{x - 14},350 C{x - 16},300 {x - 16},238 {x},206z"/>'
                f'<polygon points="{x - 14},316 {x - 34},364 {x - 14},350"/><polygon points="{x + 14},316 {x + 34},364 {x + 14},350"/>'
                f'<rect x="{x - 40}" y="350" width="80" height="50"/><rect x="{x - 4}" y="350" width="8" height="50" fill="#D9A441" opacity=".25"/>')

    def clock(x):
        return (f'<rect x="{x}" y="256" width="46" height="144"/><polygon points="{x - 4},256 {x + 23},206 {x + 50},256"/>'
                f'<circle cx="{x + 23}" cy="288" r="14" fill="#D9A441" opacity=".5"/><rect x="{x - 6}" y="380" width="58" height="20"/>')

    far += pyr(120, 300, 170) + pyr(330, 220, 120) + obelisk(760, 250) + pagoda(1180, 1.0) + pyr(1520, 260, 140) + obelisk(1940, 210) + pagoda(2250, 0.8)
    mid += temple(260, 250) + colosseum(640, 340) + castle(1090) + clock(1380) + windmill(1560) + rocket(1830) + pyr(1960, 200, 110) + temple(2080, 180)
    near += ('<rect x="0" y="378" width="2400" height="22"/>' + "".join(f'<polygon points="{x},378 {x + 7},{352 - (x % 3) * 8} {x + 14},378"/>' for x in range(30, 2400, 78)))
    return (
        '<svg class="sky-svg" viewBox="0 0 2400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
        '<defs><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9A441" stop-opacity=".55"/><stop offset="1" stop-color="#D9A441" stop-opacity="0"/></linearGradient></defs>'
        f'<g fill="#3a2514" opacity=".85" class="far">{"".join(far)}</g>'
        f'<g fill="#1d130a" stroke="url(#gd)" stroke-width="1.5" class="mid">{"".join(mid)}</g>'
        f'<g fill="#0c0805" class="near">{"".join(near)}</g></svg>'
    )


# ---------------------------------------------------------------- content
SLUG = {'Prehistory': 'prehistory', 'Antiquity': 'antiquity', 'Middle Ages': 'manuscript', 'The Orient': 'orient', 'Renaissance': 'renaissance', 'Age of Sail': 'seachart', 'Empires': 'empire', 'Industrial Age': 'industrial', 'The Frontier': 'frontier', 'World Wars': 'wartime', 'Space Age': 'spaceage'}

ERAS = [
    ("Prehistory", "before 3000 BC", "Cave painters, mammoth hunters and the first fires.", "#E4693A", "#F0C27A"),
    ("Antiquity", "3000 BC – 476 AD", "Pharaohs, legions and philosophers: Egypt, Greece and Rome.", "#FF8A55", "#FFC857"),
    ("Middle Ages", "476 – 1450", "Castles, crusades, Vikings and the Black Death.", "#E8603A", "#E8B650"),
    ("The Orient", "every age", "Samurai, dynasties and the roads of the East.", "#E85A38", "#E0A84A"),
    ("Renaissance", "1400 – 1600", "Painters, printers and the birth of modern science.", "#E8744C", "#E6B85C"),
    ("Age of Sail", "1450 – 1750", "Explorers, pirates and maps that led to treasure.", "#F0A24A", "#D9A441"),
    ("Empires", "1600 – 1800", "Crowns, revolutions and the court of Versailles.", "#F2B04C", "#D4743C"),
    ("Industrial Age", "1760 – 1914", "Steam, rails, telegraphs and a world speeding up.", "#E8734A", "#C9A66B"),
    ("The Frontier", "1800 – 1890", "Outlaws, gold rushes and the Wild West.", "#E8643F", "#F0BE5A"),
    ("World Wars", "1914 – 1945", "Trenches, turning points and the weight of choices.", "#F2B53D", "#C9823A"),
    ("Space Age", "1945 – today", "Rockets, satellites and the road to the Moon.", "#F28A3D", "#F0C060"),
]
STEPS = [
    ("Pick", "A format and a topic, balanced by what viewers really watch to the end."),
    ("Write", "An AI-drafted script that must pass strict checks: story first, people in every picture, 150–190 words."),
    ("Fact-check", "A second pass verifies dates, names, figures and quotes and rewrites whatever is wrong."),
    ("Narrate", "A synthetic voice reads the script and the subtitles follow every word."),
    ("Draw", "Each sentence becomes a shot of a hand-drawn film: a cast of the right era, wide shots, close-ups and a camera that follows the hero."),
    ("Check &amp; publish", "A technical gate checks length, format and sound before the story is scheduled."),
]
COVERS = [
    ("cave-painter", "A Day In", "A Day as a Cave Painter, 17,000 Years Ago"),
    ("da-vinci", "Life in Dates", "Leonardo da Vinci: A Life in Dates"),
    ("apollo", "The Route", "Apollo 11: The Journey to the Moon"),
    ("samurai", "Turning Point", "The Last Stand of the Samurai, 1877"),
    ("jesse-james", "Unsolved", "Did Jesse James Fake His Death?"),
]
ERA_OF = {v: k for k, v in SLUG.items()}  # look slug -> era name


def rhythm() -> str:
    days = [DAY_NAMES[d] for d in PUBLISH_DAYS]
    return ", ".join(days[:-1]) + " and " + days[-1] if len(days) > 1 else days[0]


def vdate(iso: str) -> str:
    d = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return f'<time datetime="{iso}">{d.day} {d.strftime("%b %Y")}</time>'


THEME_DESC = {
    "gilded": "Gilded &mdash; gold leaf on dark leather, each era with its own accents.", "sepia": "Sepia &mdash; a faded photograph, copper and old gold.", "ember": "Ember &mdash; fire and brass on red-brown grounds.",
    "regal": "Regal &mdash; oxblood and gold, the colours of courts and crowns.", "bronze": "Bronze &mdash; ochre and olive-brown, roads and camps.", "ivory": "Ivory &mdash; bone and umber, a daylight manuscript.",
    "smoke": "Smoke &mdash; ash and umber with a lantern glow.",
}
FORMATS = [("Unsolved", "One mystery, two theories, what is missing"), ("A Day In", "An ordinary day, one place, one year"), ("Turning Point", "The moment that changed everything"),
           ("History Lies", "Myth, fact or partly?"), ("What If History", "Counterfactuals on a real hinge"), ("History Duel", "Two contenders, round by round"),
           ("The Route", "Expeditions on a treasure map"), ("Life in Dates", "A life told through its dates")]
THEMES = [("gilded", "Gilded"), ("sepia", "Sepia"), ("ember", "Ember"), ("regal", "Regal"), ("bronze", "Bronze"), ("ivory", "Ivory"), ("smoke", "Smoke")]
THEME_DOT = {"gilded": "#D9A441", "sepia": "#C8642A", "ember": "#FF6A3D", "regal": "#B8433A", "bronze": "#A8793A", "ivory": "#F4EAD2", "smoke": "#E39A3B"}
FAQ = [
    ("Is it made with AI?", "The scripts are drafted with AI language models and then checked by an automated fact-check pass; the owner picks the formats. The narration is a synthetic voice and every picture is drawn by code. Nothing is filmed and no archive footage is used."),
    ("Are the stories true?", "Facts come first: every date, name and figure must be real and well documented, and where historians disagree the video says so. Mistakes can still happen: if you spot one, tell us and we will correct or remove the video."),
    ("When do new stories come out?", "Two new stories every Monday, Wednesday and Friday, on YouTube and TikTok at the same time: late afternoon and late evening in Europe, late morning and late afternoon on the US East Coast. The calendar on this page shows the times in your own time zone."),
    ("Why just over a minute?", "Every story runs between 62 and 90 seconds: long enough for a beginning, a turn and an ending, short enough to watch in one go."),
    ("Where do the maps come from?", "They are drawn from real coastlines (Natural Earth, public domain) in the style of an old treasure map, with the real position of every place in the story."),
    ("Do you collect data about me?", "No. This site has no cookies, no analytics and loads nothing from other companies. Read the Privacy Policy."),
]



def _fig(inner: str) -> str:
    return (f'<svg viewBox="0 0 480 300" role="img" aria-hidden="true"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2614"/><stop offset="1" stop-color="#1A100A"/></linearGradient>'
            '<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#C08A2A"/></linearGradient>'
            '<linearGradient id="par" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E7BF"/><stop offset="1" stop-color="#DCC089"/></linearGradient></defs>'
            f'<ellipse cx="240" cy="150" rx="210" ry="136" fill="url(#fg)" opacity=".9"/><circle cx="240" cy="150" r="150" fill="#D9A441" opacity=".08"/>{inner}</svg>')


def _lines(x, y, w, n, gap=14, col="#8A6A34", op=".75"):
    return "".join(f'<rect x="{x}" y="{y + k * gap}" width="{w - (k % 3) * 22}" height="4" rx="2" fill="{col}" opacity="{op}"/>' for k in range(n))


def _card(x, y, rot, title, tint):
    return (f'<g transform="translate({x} {y}) rotate({rot})"><rect width="104" height="148" rx="10" fill="url(#par)" stroke="#8A6420" stroke-width="2"/><rect x="8" y="8" width="88" height="60" rx="6" fill="{tint}" opacity=".85"/>'
            f'<circle cx="52" cy="38" r="14" fill="#F6E7BF" opacity=".85"/><text x="52" y="94" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="12" fill="#3b2411">{title}</text>{_lines(14, 106, 76, 3, 11)}</g>')


S_PICK = _fig(
    _card(40, 84, -12, "UNSOLVED", "#B8533A") + _card(96, 70, -2, "TURNING POINT", "#D9A441") + _card(152, 82, 9, "THE ROUTE", "#8A5A24")
    + '<g transform="translate(290 62)"><rect width="170" height="176" rx="12" fill="#150E08" stroke="#5A4126" stroke-width="2"/><text x="14" y="24" font-family="Georgia,serif" font-size="12" fill="#C9B38A" letter-spacing="2">VIEWERS WATCHING</text>'
      + "".join(f'<rect x="{18 + k * 24}" y="{150 - h}" width="16" height="{h}" rx="3" fill="url(#gold)" opacity="{0.45 + k * 0.1}"/>' for k, h in enumerate([40, 58, 52, 84, 96, 118]))
      + '<path d="M22 118 L46 98 L70 106 L94 70 L118 56 L142 36" fill="none" stroke="#FF8A55" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="142" cy="36" r="6" fill="#FF8A55"/></g>'
    + '<path d="M270 150 H292" stroke="#F0CB7A" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M286 142 l10 8 -10 8" fill="none" stroke="#F0CB7A" stroke-width="3" stroke-linecap="round"/>'
)
S_WRITE = _fig(
    '<g transform="translate(70 36) rotate(-3)"><rect width="250" height="230" rx="8" fill="url(#par)" stroke="#8A6420" stroke-width="2"/><rect x="20" y="20" width="140" height="10" rx="3" fill="#3b2411"/><rect x="20" y="38" width="90" height="6" rx="3" fill="#9A2D1F"/>'
    + "".join(f'<g transform="translate(20 {64 + k * 30})"><rect width="44" height="16" rx="8" fill="#D9A441" opacity=".85"/><text x="22" y="12" text-anchor="middle" font-family="Georgia,serif" font-size="9" font-weight="700" fill="#2a1a08">{lab}</text>{_lines(54, 4, 160, 2, 8)}</g>' for k, lab in enumerate(["HOOK", "DATE", "MAP", "TWIST", "VOTE"]))
    + '<text x="230" y="216" text-anchor="end" font-family="Georgia,serif" font-style="italic" font-size="12" fill="#6b4521">172 words</text></g>'
    + '<g transform="translate(300 40) rotate(28)"><path d="M0 0 C40 30 60 90 70 190 C50 150 20 90 -6 30 Z" fill="#F2E3BF" stroke="#8A6420" stroke-width="2"/><path d="M70 190 L60 214 L74 200Z" fill="#3b2411"/><path d="M0 0 C10 -10 20 -4 6 30Z" fill="#B8533A"/></g>'
    + '<circle cx="372" cy="240" r="7" fill="#150E08" opacity=".9"/><path d="M372 250 c-6 12 6 12 0 22" stroke="#150E08" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'
)
S_CHECK = _fig(
    '<g transform="translate(46 34)"><rect width="250" height="232" rx="8" fill="url(#par)" stroke="#8A6420" stroke-width="2"/>'
    + _lines(22, 28, 200, 3, 14) + '<g transform="translate(22 82)"><text font-family="Georgia,serif" font-weight="700" font-size="22" fill="#3b2411">1066</text><path d="M72 -8 l8 10 18 -22" fill="none" stroke="#B07F22" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>'
    + _lines(22, 112, 200, 2, 14) + '<g transform="translate(22 156)"><text font-family="Georgia,serif" font-weight="700" font-size="22" fill="#3b2411">1666</text><path d="M72 -20 l22 22 M94 -20 l-22 22" fill="none" stroke="#9A2D1F" stroke-width="5" stroke-linecap="round"/><text x="112" y="0" font-family="Georgia,serif" font-style="italic" font-size="13" fill="#9A2D1F">&#8594; 1066</text></g>'
    + _lines(22, 190, 200, 2, 14) + '</g>'
    + '<g transform="translate(290 70)"><circle cx="70" cy="70" r="56" fill="#F0CB7A" fill-opacity=".14" stroke="url(#gold)" stroke-width="10"/><path d="M110 112 L158 166" stroke="url(#gold)" stroke-width="14" stroke-linecap="round"/><path d="M44 72 l18 18 34 -38" fill="none" stroke="#F0CB7A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>'
    + '<g transform="translate(404 226) rotate(-14)"><circle r="40" fill="none" stroke="#D9A441" stroke-width="3" stroke-dasharray="3 5"/><circle r="32" fill="#D9A441" fill-opacity=".14" stroke="#D9A441" stroke-width="2"/><text y="-2" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="11" fill="#F0CB7A" letter-spacing="1">VERIFIED</text><text y="12" text-anchor="middle" font-family="Georgia,serif" font-size="9" fill="#F0CB7A">FACTS FIRST</text></g>'
)
S_NARRATE = _fig(
    '<g transform="translate(60 34)"><rect x="52" y="0" width="52" height="96" rx="26" fill="url(#gold)" stroke="#8A6420" stroke-width="3"/>' + "".join(f'<path d="M58 {16 + k * 14} H98" stroke="#8A6420" stroke-width="2" opacity=".6"/>' for k in range(5))
    + '<path d="M28 70 C28 116 128 116 128 70" fill="none" stroke="#F0CB7A" stroke-width="6" stroke-linecap="round"/><path d="M78 112 V142 M52 142 H104" stroke="#F0CB7A" stroke-width="6" stroke-linecap="round"/></g>'
    + '<g transform="translate(236 56)">' + "".join(f'<rect x="{k * 14}" y="{70 - h / 2}" width="8" height="{h}" rx="4" fill="url(#gold)" opacity="{0.35 + (h / 140)}"/>' for k, h in enumerate([20, 44, 70, 98, 60, 120, 82, 46, 108, 70, 34, 56, 24, 12]))
    + '</g><g transform="translate(60 214)"><rect width="360" height="56" rx="12" fill="#0E0805" stroke="#5A4126" stroke-width="2"/><text x="180" y="35" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="19" fill="#F2E3BF" letter-spacing=".5">THE LEGIONS <tspan fill="#FF8A55">MARCHED</tspan> NORTH</text></g>'
)
S_DRAW = ('<svg viewBox="0 0 480 300" role="img" aria-hidden="true"><defs><filter id="gb" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="9"/></filter><clipPath id="dc"><rect width="480" height="300" rx="0"/></clipPath></defs><g clip-path="url(#dc)"><ellipse cx="240" cy="262" rx="200" ry="26" fill="#D9A441" opacity=".22" filter="url(#gb)"/><image href="assets/eras/draw.svg" x="0" y="0" width="480" height="338" preserveAspectRatio="xMidYMid slice"/>'
          '<path d="M20 20 h34 M20 20 v34 M460 20 h-34 M460 20 v34 M20 280 h34 M20 280 v-34 M460 280 h-34 M460 280 v-34" stroke="#F0CB7A" stroke-width="3" fill="none" opacity=".9"/>'
          '<g transform="translate(300 262)">' + "".join(f'<circle cx="{k * 24}" cy="0" r="9" fill="{c}" stroke="#100B07" stroke-width="2"/>' for k, c in enumerate(["#D9A441", "#C8642A", "#FF6A3D", "#B8433A", "#A8793A", "#F4EAD2", "#E39A3B"])) + '</g></g></svg>')
S_PUBLISH = _fig(
    '<g transform="translate(34 38)"><rect width="186" height="224" rx="12" fill="#150E08" stroke="#5A4126" stroke-width="2"/>'
    + "".join(f'<g transform="translate(16 {20 + k * 48})"><rect width="26" height="26" rx="7" fill="url(#gold)"/><path d="M6 14 l6 6 10 -12" fill="none" stroke="#2a1a08" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><text x="38" y="12" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#F2E3BF">{a}</text><text x="38" y="28" font-family="Georgia,serif" font-size="11" fill="#C9B38A">{b}</text></g>' for k, (a, b) in enumerate([("Length", "62 to 90 seconds"), ("Format", "1080 x 1920"), ("Sound", "voice, music, mix"), ("Subtitles", "every word")])) + '</g>'
    + '<path d="M232 150 H270" stroke="#F0CB7A" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M262 141 l12 9 -12 9" fill="none" stroke="#F0CB7A" stroke-width="3" stroke-linecap="round"/>'
    + '<g transform="translate(290 36)"><rect width="110" height="196" rx="18" fill="url(#gold)"/><rect x="6" y="6" width="98" height="184" rx="13" fill="#1A100A"/><rect x="14" y="16" width="82" height="130" rx="7" fill="#7A4A1E"/><circle cx="55" cy="82" r="24" fill="#100B07" opacity=".72"/><path d="M47 70 L47 94 L68 82Z" fill="#F0CB7A"/><rect x="14" y="156" width="64" height="6" rx="3" fill="#D9A441"/><rect x="14" y="170" width="40" height="5" rx="2.5" fill="#8A6A34"/></g>'
    + '<g transform="translate(414 74)"><rect width="52" height="38" rx="10" fill="#B8433A"/><path d="M21 11 L21 27 L35 19Z" fill="#F6E7BF"/></g><g transform="translate(414 128)"><rect width="52" height="38" rx="10" fill="#2A1C10" stroke="#D9A441" stroke-width="2"/><path d="M28 9 v16 a5 5 0 1 1 -5 -5 M28 9 c1 5 5 7 8 7" fill="none" stroke="#F0CB7A" stroke-width="3.2" stroke-linecap="round"/></g>'
)
STEP_ART = [S_PICK, S_WRITE, S_CHECK, S_NARRATE, S_DRAW, S_PUBLISH]



def head(title: str, desc: str, fname: str) -> str:
    canon = f"{BASE}/" + ("" if fname == "index.html" else fname)
    jsonld = ""
    if fname == "index.html":
        jsonld = ('\n<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"The Chronicles of History","url":"' + BASE + '/","logo":"' + BASE + '/logo.png",'
                  '"description":"Narrated, hand-drawn history shorts of just over a minute.","sameAs":["' + YT + '","' + TT + '","' + REPO + '"]}</script>')
        items = [{"@type": "ListItem", "position": i + 1, "item": {"@type": "VideoObject", "name": f'{v["series"]} #{v["number"]}: {v["title"]}', "thumbnailUrl": f'{BASE}/{v["cover"]}', "uploadDate": v["published"],
                                                              "contentUrl": f'https://www.youtube.com/shorts/{v["id"]}', "description": f'{v["series"]}: a narrated, hand-drawn history short.'}} for i, v in enumerate(VIDEOS)]
        jsonld += '\n<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "ItemList", "itemListElement": items}, ensure_ascii=False) + '</script>'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#100B07">
<link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="canonical" href="{canon}">
<link rel="manifest" href="manifest.webmanifest">{jsonld}
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:site_name" content="The Chronicles of History"><meta property="og:image" content="{BASE}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="The Chronicles of History: true stories, drawn alive"><meta property="og:type" content="website"><meta property="og:url" content="{canon}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{BASE}/og-image.png">
<link rel="stylesheet" href="site.css?v={ver(CSS)}">
<noscript><style>.rv{{opacity:1;transform:none}}.title .w{{opacity:1;transform:none;animation:none}}</style></noscript>
</head>
<body>
<a class="skip" href="#main">Skip to content</a><div id="progress"></div><div class="grain"></div><div class="glow" id="glow"></div><canvas id="embers" aria-hidden="true"></canvas>
<header class="top"><nav aria-label="Main"><a href="index.html" class="brand"><img src="logo.png" alt="" width="40" height="40"><span>The Chronicles <b>of History</b></span></a>
<ul id="menu"><li><a href="index.html#stories">Stories</a></li><li><a href="index.html#week">This week</a></li><li><a href="index.html#library">Library</a></li><li><a href="index.html#series">Series</a></li><li><a href="index.html#eras">Eras</a></li><li><a href="index.html#how">How it&rsquo;s made</a></li><li><a href="index.html#faq">FAQ</a></li></ul>
<a class="btn sm" href="{YT}" target="_blank" rel="noopener"><span>Watch</span></a><button class="burger" type="button" aria-label="Menu" aria-controls="menu" aria-expanded="false"><i></i><i></i></button></nav></header>
'''


def foot() -> str:
    return f'''<footer><div class="container foot"><div class="fbrand"><img src="logo.png" alt="" width="54" height="54"><div>&copy; 2026 The Chronicles of History. All rights reserved.<br><small>Narrated, hand-drawn history. Facts first.</small></div></div>
<ul><li><a href="index.html">Home</a></li><li><a href="presskit.html">Press kit</a></li><li><a href="terms.html">Terms of Service</a></li><li><a href="privacy.html">Privacy Policy</a></li><li><a href="{REPO}/issues" target="_blank" rel="noopener">Contact</a></li><li><a href="{REPO}" target="_blank" rel="noopener">GitHub</a></li><li><a href="{TT}" target="_blank" rel="noopener">TikTok</a></li><li><a href="{YT}" target="_blank" rel="noopener">YouTube</a></li><li><a href="https://adrlopech.github.io/Silicon-Verdict/" target="_blank" rel="noopener">Sister channel: Silicon Verdict</a></li></ul></div></footer>
<button class="backtop" type="button" aria-label="Back to top">&#8593;</button>
<script src="site.js?v={ver(JS)}"></script>
</body>
</html>
'''


def kicker(n: str, text: str) -> str:
    return f'<p class="kicker rv"><i></i>Chapter {n} &middot; {text}<i></i></p>'


def utc_label(iso: str) -> str:
    """The no-JavaScript text of a publication time (the script rewrites it in the visitor's own time zone)."""
    d = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return f'{d.strftime("%a")} {d.day} {d.strftime("%b")}, {d.strftime("%H:%M")} UTC'


def ics() -> str:
    """docs/chronicles.ics: the publishing rhythm as weekly repeating events (one per slot), for any calendar app."""
    byday = ",".join(["MO", "TU", "WE", "TH", "FR", "SA", "SU"][d] for d in PUBLISH_DAYS)
    start = datetime(2026, 11, 30)  # a Monday: the first week of this rhythm
    ev = []
    for t in SLOTS_UTC:
        hh, mm = t.split(":")
        ev.append("BEGIN:VEVENT\r\n"
                  f"UID:chronicles-{hh}{mm}@adrlopech.github.io\r\nDTSTAMP:{start.strftime('%Y%m%d')}T000000Z\r\n"
                  f"DTSTART:{start.strftime('%Y%m%d')}T{hh}{mm}00Z\r\nDURATION:PT15M\r\nRRULE:FREQ=WEEKLY;BYDAY={byday}\r\n"
                  f"SUMMARY:New story on The Chronicles of History\r\nDESCRIPTION:A new hand-drawn history short on YouTube and TikTok. {YT}\r\nURL:{YT}\r\n"
                  "END:VEVENT\r\n")
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//The Chronicles of History//Schedule//EN\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:The Chronicles of History\r\n" + "".join(ev) + "END:VCALENDAR\r\n"


def week_section() -> str:
    """Chapter II: the publishing week (the visitor's own times), a live countdown to the next story and the sealed stories coming up."""
    days = "".join(
        f'<div class="day{" pub" if i in PUBLISH_DAYS else ""}" data-wd="{i}"><b>{DAY_NAMES[i][:3]}</b><small class="dnum"></small>'
        + ("".join(f'<span class="slot" data-utc="{t}">{t} UTC</span>' for t in SLOTS_UTC) if i in PUBLISH_DAYS else '<span class="rest">ink drying</span>')
        + "</div>"
        for i in range(7)
    )
    first = SCHEDULE[0] if SCHEDULE else None
    count = (f'<div class="count rv" id="count" data-next="{first["publish_at"] if first else ""}" data-slots="{",".join(SLOTS_UTC)}" data-days="{",".join(map(str, PUBLISH_DAYS))}">'
             '<small>The next story is unsealed in</small><div class="cd">'
             + "".join(f'<div><b data-u="{u}">--</b><span>{n}</span></div>' for u, n in [("d", "days"), ("h", "hours"), ("m", "minutes"), ("s", "seconds")])
             + f'</div><p class="cdnext" id="cdnext">{f"{first['series']} #{first['number']} &middot; {first['title']}" if first else ""}</p></div>')
    cards = "".join(
        f'<a class="up rv" style="--d:{i * .07}s" data-utc="{v["publish_at"]}" href="https://www.youtube.com/shorts/{v["id"]}" target="_blank" rel="noopener">'
        f'<div class="up-img">' + (f'<img src="{v["cover"]}" alt="" width="540" height="960" loading="lazy">' if v.get("cover") else "") + f'<span class="wax" aria-hidden="true">{v["series"][:1]}</span></div>'
        f'<div class="up-txt"><small class="when">{utc_label(v["publish_at"])}</small><b>{v["series"]} #{v["number"]}</b><span>{v["title"]}</span><em class="uera">{ERA_OF.get(v.get("look", ""), "")}</em></div></a>'
        for i, v in enumerate(SCHEDULE[:6])
    )
    sealed = (f'<h3 class="h3 rv">Sealed and waiting</h3><p class="sub rv small">Already drawn, narrated and scheduled. Each one opens at its hour.</p><div class="ups">{cards}</div>' if cards else "")
    return f'''<section class="block week" id="week"><div class="container">{kicker("II", "This week")}<h2 class="rv">Three days, <em>six stories</em></h2>
<p class="sub rv">Two new stories every {rhythm()}, on YouTube and TikTok at once. Times are shown in <b id="tzname">UTC</b>.</p>
{count}<div class="days rv" id="days">{days}</div><p class="addcal rv"><a class="btn ghost sm" href="chronicles.ics" download><span>&#10022; Add the schedule to my calendar</span></a></p>{sealed}</div></section>'''


def series_section() -> str:
    """Chapter IV: the eight series, each with its episodes so far and the next one to come."""
    cards = []
    for i, (name, desc) in enumerate(FORMATS):
        done = [v for v in VIDEOS if v["series"] == name]
        soon = [v for v in SCHEDULE if v["series"] == name]
        pile = [v for v in (done + soon) if v.get("cover")][:3]
        stack = "".join(f'<img src="{v["cover"]}" alt="" width="540" height="960" loading="lazy" style="--o:{j - (len(pile) - 1) / 2:g}"' + (' class="sealed"' if v in soon else "") + ">" for j, v in enumerate(pile))
        n = len(done)
        meta = f'{n} episode{"s" if n != 1 else ""}' if n else "No episode yet"
        nxt = f'<small class="snext" data-utc="{soon[0]["publish_at"]}">Next: {utc_label(soon[0]["publish_at"])}</small>' if soon else ""
        cards.append(f'<a class="scard rv{" empty" if not stack else ""}" style="--d:{i * .06}s" href="#library" data-series="{name}"><div class="sstack">{stack or "<i></i>"}</div>'
                     f'<div class="stxt"><b>{name}</b><span>{desc}</span><small>{meta}</small>{nxt}</div></a>')
    return f'''<section class="block" id="series"><div class="container">{kicker("IV", "The series")}<h2 class="rv">Eight series, <em>one chronicle</em></h2>
<p class="sub rv">Every story belongs to a series with its own shape. Pick one to see its episodes on the shelf.</p><div class="series">{"".join(cards)}</div></div></section>'''


def index() -> str:
    ring = "TRUE STORIES &#10022; DRAWN ALIVE &#10022; SIX STORIES A WEEK &#10022;"
    hero = f'''<section class="hero" id="top">
<div class="rays"></div><div class="sun" data-speed="0.12"></div>
<div class="skyline s1" data-speed="0.10" data-mx="10">{skyline()}</div>
<div class="hero-in">
<a class="nextpill rv" style="--d:.2s" href="#week"><i></i><span>Next story</span> <b id="nextwhen">{rhythm()}</b></a>
<div class="seal rv zoom" data-mx="-14"><svg class="ring" viewBox="0 0 300 300" aria-hidden="true"><defs><path id="circ" d="M150,150 m-122,0 a122,122 0 1,1 244,0 a122,122 0 1,1 -244,0"/></defs><text><textPath href="#circ" startOffset="0" textLength="765" lengthAdjust="spacing">{ring}</textPath></text></svg><img src="logo.png" alt="The Chronicler, mascot of The Chronicles of History" width="220" height="220"></div>
<h1 class="title"><span class="w">The</span> <span class="w">Chronicles</span> <span class="w">of</span> <span class="w">History</span></h1>
<p class="tag rv" style="--d:.7s">Short, narrated, hand-drawn stories from every age of the world.<br>Six true stories a week, in just over a minute.</p>
<div class="cta rv" style="--d:.9s"><a class="btn" href="{YT}" target="_blank" rel="noopener"><span>Watch on YouTube</span></a><a class="btn ghost" href="{TT}" target="_blank" rel="noopener"><span>Follow on TikTok</span></a></div>
</div>
<a class="cue" href="#stories" aria-label="Scroll to the stories"><i></i></a>
</section>
<div class="ribbon" aria-hidden="true"><div class="track">{"".join(f"<span>{e[0]}</span><b>&#10022;</b>" for e in ERAS * 2)}</div></div>'''

    top = VIDEOS[:5]
    phones = "".join(
        f'<a class="phone" style="--i:{i - (len(top) - 1) / 2:g}" href="https://www.youtube.com/shorts/{v["id"]}" target="_blank" rel="noopener"><div class="bezel"><img src="{v["cover"]}" alt="Cover: {v["title"]}" width="540" height="960"><span class="shine"></span></div><div class="cap"><b>{v["series"]}</b><span>{v["title"]}</span></div></a>'
        for i, v in enumerate(top)
    )
    stories = f'''<section class="pin" id="stories"><div class="stick"><div class="container">{kicker("I", "The stories")}
<h2 class="rv">Six true stories, <em>every week</em></h2><p class="sub rv">Each story is a series of its own: a day in the life, a turning point, an unsolved mystery, a journey, a life in dates.</p></div>
<div class="fan">{phones}</div><p class="fanhint">Scroll &#8595; the stories unfold</p></div></section>'''

    eras_present = [e for e in dict.fromkeys(v["look"] for v in VIDEOS)]
    series_present = [s for s in dict.fromkeys(v["series"] for v in VIDEOS)]
    chips_e = '<button type="button" class="chip on" data-f="era" data-v="all">All eras</button>' + "".join(f'<button type="button" class="chip" data-f="era" data-v="{e}">{ERA_OF.get(e, e)}</button>' for e in eras_present)
    chips_s = '<button type="button" class="chip on" data-f="series" data-v="all">All series</button>' + "".join(f'<button type="button" class="chip" data-f="series" data-v="{s}">{s}</button>' for s in series_present)
    newest = VIDEOS[0]
    feat = (f'<a class="feat rv" href="https://www.youtube.com/shorts/{newest["id"]}" target="_blank" rel="noopener"><div class="fimg"><img src="{newest["cover"]}" alt="Cover: {newest["title"]}" width="540" height="960" loading="lazy"></div>'
            f'<div class="ftxt"><small>Newest story &middot; {vdate(newest["published"])}</small><h3>{newest["title"]}</h3><p>{newest["series"]} #{newest["number"]} &middot; {ERA_OF.get(newest["look"], "")}</p><span class="btn sm"><span>Watch the short</span></span></div></a>')
    cards = "".join(
        f'<a class="lcard" data-era="{v["look"]}" data-series="{v["series"]}" href="https://www.youtube.com/shorts/{v["id"]}" target="_blank" rel="noopener"><div class="lc-img"><img src="{v["cover"]}" alt="Cover: {v["title"]}" width="540" height="960" loading="lazy"></div>'
        f'<div class="lc-txt"><b>{v["series"]} #{v["number"]}</b><span>{v["title"]}</span><small>{ERA_OF.get(v["look"], "")} &middot; {vdate(v["published"])}</small></div></a>'
        for v in VIDEOS
    )
    library = f'''<section class="block" id="library"><div class="container">{kicker("III", "The library")}<h2 class="rv">Every story, <em>one shelf</em></h2>
<p class="sub rv">New stories join the shelf every Monday, Wednesday and Friday. Filter by era or by series.</p>{feat}
<div class="chips rv">{chips_e}</div><div class="chips rv">{chips_s}</div><div class="lib" id="lib">{cards}</div><p class="empty" id="libempty" hidden>No story matches that mix yet.</p></div></section>'''

    week = week_section()
    series = series_section()

    nums = [(vocab_count("PEOPLE"), "historical characters"), (vocab_count("ANIMALS"), "animals"), (vocab_count("STRUCTURES"), "structures"), (vocab_count("ACTIONS"), "actions"), (11, "eras"), (7, "colour themes")]
    numbers = f'''<section class="block numbers" id="numbers"><div class="container">{kicker("V", "The workshop")}<h2 class="rv">A whole world, <em>drawn by code</em></h2>
<div class="nums">{"".join(f'<div class="num rv" style="--d:{i * .08}s"><strong data-to="{n}">0</strong><span>{t}</span></div>' for i, (n, t) in enumerate(nums))}</div>
</div></section>'''

    eras = "".join(
        f'<article class="era rv {"l" if i % 2 == 0 else "r"}" style="--a:{a};--b:{b}"><span class="dot"></span><div class="card"><div class="pic"><img src="assets/eras/{SLUG[n]}.svg" alt="Drawing of {n}: {d}" loading="lazy" width="1280" height="1000"></div><div class="txt"><small>{yrs}</small><h3>{n}</h3><p>{d}</p></div><i class="bar"></i></div></article>'
        for i, (n, yrs, d, a, b) in enumerate(ERAS)
    )
    era_sec = f'''<section class="block" id="eras"><div class="container">{kicker("VIII", "Eleven eras")}<h2 class="rv">Travel through <em>time</em></h2>
<p class="sub rv">Each story is drawn in the look of its own age: its typefaces, frames and buildings, with every anachronism removed.</p>
<div class="tl" id="tl"><div class="line"><i id="tlfill"></i></div>{eras}</div></div></section>'''

    steps = "".join(
        f'<li class="step rv" style="--d:{(i % 3) * .1}s"><div class="fig">{STEP_ART[i]}<span class="n">{i + 1}</span></div><div class="stxt"><b>{ti}</b><p>{d}</p></div></li>'
        for i, (ti, d) in enumerate(STEPS)
    )
    how = f'''<section class="block" id="how"><div class="container">{kicker("VII", "How it&rsquo;s made")}<h2 class="rv">From a spark to a <em>scroll</em></h2>
<p class="sub rv">One person, a pipeline of software and a strict editor: no story leaves without passing every gate.</p>
<ol class="steps">{steps}</ol></div></section>'''

    mapsvg = (D / "assets" / "map.svg").read_text(encoding="utf-8")
    mapsec = f'''<section class="block mapsec" id="maps"><div class="container two"><div class="copy">{kicker("VI", "The maps")}
<h2 class="rv">Maps like <em>buried treasure</em></h2><p class="sub rv">Journeys are inked on parchment over real coastlines: a dashed trail walks from place to place, X marks the spot and the compass keeps its watch. This is the very map our software draws.</p>
<ul class="ticks rv"><li>Real coastlines from public-domain Natural Earth data</li><li>Every place at its true latitude and longitude</li><li>Aged paper, burnt edges, ships, palms and a sea serpent</li></ul></div>
<figure class="map rv zoom">{mapsvg}<figcaption>Veracruz &rarr; Havana &rarr; Port Royal &rarr; Tortuga</figcaption></figure></div></section>'''

    thumbs = "".join(f'<img src="assets/themes/{k}.jpg" alt="Cover in the {n} colour theme" class="tsl{" on" if i == 0 else ""}" data-k="{k}" loading="lazy" width="540" height="960">' for i, (k, n) in enumerate(THEMES))
    btns = "".join(f'<button type="button" class="tb{" on" if i == 0 else ""}" data-k="{k}" data-desc="{THEME_DESC[k]}"><i style="background:{THEME_DOT[k]}"></i>{n}</button>' for i, (k, n) in enumerate(THEMES))
    colour = f'''<section class="block colour" id="colour"><div class="container two rev">
<div class="phone big rv zoom"><div class="bezel"><div class="sstack">{thumbs}</div><span class="shine"></span></div></div>
<div class="copy">{kicker("IX", "Seven colour styles")}<h2 class="rv">Always brown and gold, <em>never the same</em></h2>
<p class="sub rv">A palette of parchment, leather, brick and gold leaf, dressed in seven moods that rotate from video to video. Pick one and watch the cover change.</p>
<div class="tbs rv" id="tbs">{btns}</div><p class="tname rv" id="tname">{THEME_DESC["gilded"]}</p></div></div></section>'''

    faq = "".join(f'<details class="rv" style="--d:{i * .05}s"><summary>{q}</summary><p>{a}</p></details>' for i, (q, a) in enumerate(FAQ))
    faq_sec = f'<section class="block" id="faq"><div class="container narrow">{kicker("X", "Questions")}<h2 class="rv">Before you <em>ask</em></h2>{faq}</div></section>'

    cta = f'''<section class="finale"><div class="burst"><div class="rays small"></div></div><div class="container"><div class="medal"><img class="rv zoom" src="logo.png" alt="" width="120" height="120"></div>
<h2 class="rv">History is better<br><em>when it is told well</em></h2><p class="sub rv">Join the chronicle. New stories every Monday, Wednesday and Friday, on both channels.</p>
<div class="cta rv"><a class="btn" href="{YT}" target="_blank" rel="noopener"><span>Subscribe on YouTube</span></a><a class="btn ghost" href="{TT}" target="_blank" rel="noopener"><span>Follow on TikTok</span></a></div></div></section>'''

    return (head("The Chronicles of History | true stories, drawn alive", "Narrated, hand-drawn history shorts of just over a minute on YouTube and TikTok. New real stories every Monday, Wednesday and Friday.", "index.html")
            + hero + '<main id="main">' + stories + week + library + series + numbers + era_sec + how + mapsec + colour + faq_sec + cta + "</main>" + foot())


SWATCHES = [("Obsidian", "#100B07", "Backgrounds"), ("Leather", "#1E140C", "Panels"), ("Umber", "#2A1C10", "Cards"), ("Gold", "#D9A441", "Accents, rules"), ("Gold light", "#F0CB7A", "Headings"),
            ("Parchment", "#F2E3BF", "Text on dark"), ("Brick", "#B8533A", "Warm accent"), ("Ochre", "#C9B38A", "Secondary text")]


def presskit() -> str:
    sw = "".join(f'<button type="button" data-copy="{h}" data-done="Copied"><i style="background:{h}"></i><b>{n}</b><span>{h} &middot; {u}</span></button>' for n, h, u in SWATCHES)
    th = "".join(f'<button type="button" data-copy="{THEME_DOT[k]}" data-done="Copied"><i style="background:{THEME_DOT[k]}"></i><b>{n}</b><span>{THEME_DOT[k]}</span></button>' for k, n in THEMES)
    short = "The Chronicles of History is a one-person studio that tells true stories from history, six a week, in a narrated, hand-drawn vertical video of just over a minute, on YouTube and TikTok."
    long_ = (short + " Each story is drawn in the look of its own age, from the Stone Age to the Space Age, by software that paints a cast of 127 historical characters, 25 animals and 71 structures. "
             "Scripts are drafted with AI language models and checked by an automated fact-check pass before the narration is recorded with a synthetic voice.")
    body = f'''<div class="pk">
<section class="rv"><h2>About</h2><p>Copy and use freely, with credit.</p><blockquote id="b1">{short}</blockquote><button class="cbtn" type="button" data-copy="#b1" data-done="Copied">Copy short</button>
<blockquote id="b2" style="margin-top:18px">{long_}</blockquote><button class="cbtn" type="button" data-copy="#b2" data-done="Copied">Copy long</button></section>
<section class="rv"><h2>Facts</h2><div class="facts"><div><b>62&ndash;90 s</b><span>every story</span></div><div><b>8</b><span>story formats</span></div><div><b>11</b><span>eras</span></div><div><b>7</b><span>colour themes</span></div><div><b>1</b><span>new story a day</span></div></div>
<p>YouTube <a href="{YT}">@chroniclesofhistorytv</a> &middot; TikTok <a href="{TT}">@chroniclesofhistorytv</a> &middot; <a href="{REPO}">GitHub</a></p></section>
<section class="rv"><h2>Logo: the Chronicler</h2><div class="row"><div class="tile dark"><img src="assets/brand/avatar.png" alt="The Chronicler on dark" width="160" height="160"></div><div class="tile light"><img src="assets/brand/avatar.png" alt="The Chronicler on light" width="160" height="160"></div></div>
<a class="dl" href="assets/brand/avatar.png" download>Avatar PNG 800&times;800</a><a class="dl" href="assets/brand/watermark.png" download>Watermark PNG</a></section>
<section class="rv wide"><h2>Channel banner</h2><img src="og-image.png" alt="Channel banner of The Chronicles of History" width="1200" height="630" loading="lazy"><br><a class="dl" href="assets/brand/youtube_banner.png" download>Banner PNG 2560&times;1440</a><a class="dl" href="assets/brand/chronicles-press-kit.zip" download>Everything (ZIP)</a></section>
<section class="rv"><h2>Colours</h2><p>Brown, gold and parchment only. Click a swatch to copy its code.</p><div class="sw">{sw}</div><h2 style="margin-top:26px">The seven theme accents</h2><div class="sw">{th}</div></section>
<section class="rv"><h2>Using the brand</h2><ul><li>Keep the Chronicler round, on a dark or parchment background, with clear space around it.</li><li>Use the colours above. Never blue, green or purple.</li><li>Credit the channel when you quote it and link to the video.</li><li>Do not re-upload the videos as your own.</li></ul>
<p>Questions or interview requests: <a href="{REPO}/issues" target="_blank" rel="noopener">open an issue on GitHub</a> or write in the channel comments.</p></section></div>'''
    return (head("Press kit | The Chronicles of History", "Logo, banner, colours and ready-to-use descriptions of The Chronicles of History.", "presskit.html")
            + f'<main id="main" class="legalpage"><section class="lhero"><div class="rays small"></div><div class="container narrow"><p class="kicker"><i></i>For journalists, partners and fans<i></i></p><h1>Press kit</h1><p class="sub">Everything you need to write about The Chronicles of History or to show its brand.</p></div></section><div class="container">{body}</div></main>' + foot())


def legal(fname: str, title: str, desc: str, intro: str, body: str, meta: str) -> str:
    heads = re.findall(r"<h2><i>(\d+)</i>(.*?)</h2>", body)
    for n, _ in heads:
        body = body.replace(f"<h2><i>{n}</i>", f'<h2 id="s{int(n)}"><i>{n}</i>', 1)
    toc = "".join(f'<li><a href="#s{int(n)}"><i>{n}</i>{h}</a></li>' for n, h in heads)
    return (head(f"{title} | The Chronicles of History", desc, fname)
            + f'<main id="main" class="legalpage"><section class="lhero"><div class="rays small"></div><div class="container narrow"><p class="kicker"><i></i>The fine print<i></i></p><h1>{title}</h1><p class="sub">{intro}</p><p class="meta">{meta}</p></div></section>'
            + f'<div class="container doclay"><aside class="toc" aria-label="On this page"><h4>On this page</h4><ol>{toc}</ol></aside><div class="doc">{body}</div></div></main>' + foot())


CONTACT = f'Contact: open an issue at <a href="{REPO}/issues" target="_blank" rel="noopener">{REPO.replace("https://", "")}/issues</a> or write in the comments of the channel.'
PRIVACY = f'''<section class="rv"><h2><i>01</i>Who we are and what this covers</h2><p>This policy explains what data The Chronicles of History handles: this website, the YouTube channel <a href="{YT}">@chroniclesofhistorytv</a>, the TikTok account <a href="{TT}">@chroniclesofhistorytv</a> and the software that produces and publishes the videos. The project is run by one person, who is responsible for the data described here. {CONTACT}</p></section>
<section class="rv"><h2><i>02</i>Visitors to this website</h2><p>The site sets no cookies and uses no analytics or tracking tools. It loads no scripts, fonts or images from other companies: every file is served from this site. It is hosted on GitHub Pages; GitHub may record technical data such as your IP address in its server logs to run the service, under the <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub Privacy Statement</a>. We do not receive those logs. Links to YouTube, TikTok and other sites lead to places where their own policies apply.</p></section>
<section class="rv"><h2><i>03</i>Viewers of the videos</h2><p>YouTube and TikTok handle your viewing data under their own policies (<a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google</a>, <a href="https://www.tiktok.com/legal/page/row/privacy-policy/en" target="_blank" rel="noopener">TikTok</a>). From YouTube we only receive the channel&rsquo;s own statistics through the YouTube Analytics API: views, watch time, audience retention, subscribers gained and traffic sources, as totals per video and per day. These numbers do not identify any viewer and are used only to decide which kinds of stories to make next.</p></section>
<section class="rv"><h2><i>04</i>Comments</h2><p>If comment replies are enabled, the software reads the public comments on the channel&rsquo;s own videos and lists the ones without a reply. Only the comment text, the public display name, the video and the date are used, to answer them. Suggested replies are drafted by an AI model from the comment text (without your name) and a person reads and approves each one: nothing is posted automatically. The working list stays on the owner&rsquo;s computer and is never shared or sold; ask and it will be deleted.</p></section>
<section class="rv"><h2><i>05</i>Google and YouTube API data</h2><p>The software signs in only to its own Google account and channel. It uses the permissions to upload and schedule the channel&rsquo;s videos and thumbnails, read the channel&rsquo;s own videos, and read the channel&rsquo;s own statistics. It does not access anyone else&rsquo;s account. The use and transfer to any other app of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener">Google API Services User Data Policy</a>, including the Limited Use requirements. Access can be revoked at any time in your Google account&rsquo;s security settings.</p></section>
<section class="rv"><h2><i>06</i>TikTok</h2><p>Videos are published to the account <a href="{TT}">@chroniclesofhistorytv</a>. We do not collect or store data about TikTok viewers.</p></section>
<section class="rv"><h2><i>07</i>Services used to make the videos</h2><p>Scripts are drafted with AI language models (Google Gemini) and narrated with a synthetic voice (ElevenLabs). Only the text of the script is sent to them: no personal data of viewers or visitors.</p></section>
<section class="rv"><h2><i>08</i>Keys and security</h2><p>API keys and sign-in tokens stay in files on the owner&rsquo;s computer that are excluded from the public source code.</p></section>
<section class="rv"><h2><i>09</i>How long data is kept, and your choices</h2><p>Statistics are kept as long as they help decide what to make next. You can ask for any comment data about you to be deleted, and you can manage your data on YouTube and TikTok in their own settings.</p></section>
<section class="rv"><h2><i>10</i>Children</h2><p>The videos are general-audience history. The site and the software collect no data from anyone, including children.</p></section>
<section class="rv"><h2><i>11</i>Changes to this policy</h2><p>If this policy changes, the date above changes with it.</p></section>
<section class="rv"><h2><i>12</i>Contact</h2><p>{CONTACT}</p></section>'''
TERMS = f'''<section class="rv"><h2><i>01</i>Acceptance of these terms</h2><p>These terms apply to this website and to the channels YouTube <a href="{YT}">@chroniclesofhistorytv</a> and TikTok <a href="{TT}">@chroniclesofhistorytv</a> (together, &ldquo;The Chronicles of History&rdquo;). By reading the site or watching the videos you accept them. If you do not, please do not use them.</p></section>
<section class="rv"><h2><i>02</i>What The Chronicles of History is</h2><p>A one-person studio that makes short vertical videos (just over a minute) telling real stories from history. Most of the work is automated by software the owner wrote and runs: scripts are drafted by AI language models and checked by an automated fact-check pass; the narration is a synthetic voice; the pictures are drawn by code. There is no sign-up, no user account, nothing to buy and no service for third parties. The software only publishes to the channel&rsquo;s own accounts.</p></section>
<section class="rv"><h2><i>03</i>The videos are information, not advice</h2><ul><li><b>Stories simplify.</b> A video of a minute cannot hold every detail. Where historians disagree, the video says so.</li><li><b>Illustrations are artistic.</b> Characters, buildings and maps are stylised drawings, not historical photographs or surveys.</li><li><b>Mistakes can happen.</b> If you spot an error, write to us and we will correct or remove the video.</li><li><b>Not professional advice.</b> Nothing in the videos is legal, medical, financial or academic advice.</li></ul></section>
<section class="rv"><h2><i>04</i>YouTube and TikTok</h2><p>Watching the videos there is also subject to each platform&rsquo;s terms (<a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube</a>, <a href="https://www.tiktok.com/legal/page/row/terms-of-service/en" target="_blank" rel="noopener">TikTok</a>). The YouTube API Services are used only for the channel&rsquo;s own account. How data is handled is explained in the <a href="privacy.html">Privacy Policy</a>.</p></section>
<section class="rv"><h2><i>05</i>Intellectual property</h2><p>The scripts, narration, drawings, logos and software made for The Chronicles of History belong to the owner, except where an open-source licence applies to a component. You may share links to the videos and quote short passages with credit. Please do not re-upload the videos as your own. Names of real people, peoples and places in the stories are used for education and commentary.</p></section>
<section class="rv"><h2><i>06</i>Using the site and the channels</h2><p>Be respectful in comments. Spam, harassment and attempts to disrupt the site are not allowed, and comments may be removed.</p></section>
<section class="rv"><h2><i>07</i>No warranty and limits of liability</h2><p>The site and the videos are provided &ldquo;as is&rdquo;, without warranties of any kind. To the extent the law allows, the owner is not liable for any loss arising from their use.</p></section>
<section class="rv"><h2><i>08</i>Changes to these terms</h2><p>If the terms change, the date above changes with them.</p></section>
<section class="rv"><h2><i>09</i>Contact</h2><p>{CONTACT}</p></section>'''


CSS = r'''*{box-sizing:border-box;margin:0}
:root{--ink:#100B07;--leather:#1E140C;--panel:#2A1C10;--line:#5A4126;--gold:#D9A441;--gold2:#F0CB7A;--gold3:#FFE9A8;--paper:#F2E3BF;--paper2:#C9B38A;--brick:#B8533A;--disp:"Cinzel","Trajan Pro","Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;--body:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif}
html{scroll-behavior:smooth;scroll-padding-top:70px}
html,body{overflow-x:clip}
body{background:var(--ink);color:var(--paper);font:18px/1.7 var(--body);-webkit-font-smoothing:antialiased}
a{color:var(--gold2);text-underline-offset:3px}a:hover{color:#fff}
.container{max-width:1120px;margin:0 auto;padding:0 24px}.narrow{max-width:800px}
#progress{position:fixed;left:0;top:0;height:3px;width:0;z-index:60;background:linear-gradient(90deg,var(--brick),var(--gold),var(--gold3));box-shadow:0 0 14px var(--gold)}
.grain{position:fixed;inset:0;z-index:50;pointer-events:none;opacity:.07;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .9  0 0 0 0 .75  0 0 0 0 .5  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.glow{position:fixed;width:520px;height:520px;margin:-260px 0 0 -260px;left:0;top:0;z-index:4;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(240,203,122,.13),rgba(240,203,122,.05) 55%,rgba(240,203,122,0));transition:opacity .4s}
#embers{position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
header.top{position:fixed;top:0;left:0;right:0;z-index:40;transition:background .3s,backdrop-filter .3s,border-color .3s;border-bottom:1px solid transparent}
header.top.stuck{background:rgba(16,11,7,.82);backdrop-filter:blur(10px);border-color:var(--line)}
nav{display:flex;align-items:center;gap:22px;max-width:1220px;margin:0 auto;padding:10px 24px}
.brand{white-space:nowrap;display:flex;align-items:center;gap:11px;color:var(--gold2);text-decoration:none;font:700 17px var(--disp);letter-spacing:.06em}
.brand b{color:var(--paper);font-weight:600}.brand img{border-radius:50%;border:2px solid var(--gold);box-shadow:0 0 18px rgba(217,164,65,.5)}
nav ul{display:flex;gap:6px;list-style:none;padding:0;margin-left:auto}
nav ul a{white-space:nowrap;color:var(--paper2);text-decoration:none;font:600 13px var(--disp);letter-spacing:.12em;text-transform:uppercase;padding:8px 12px;border-radius:999px;transition:.25s}
nav ul a:hover{color:var(--gold3);background:rgba(217,164,65,.14)}
.burger{display:none;background:none;border:1px solid var(--line);border-radius:10px;width:42px;height:38px;margin-left:auto;cursor:pointer;flex-direction:column;gap:6px;align-items:center;justify-content:center}.burger i{display:block;width:20px;height:2px;background:var(--gold2)}
.btn{position:relative;display:inline-block;overflow:hidden;background:linear-gradient(180deg,var(--gold3),var(--gold) 60%,#B07F22);color:#2A1A08!important;font:700 14px var(--disp);letter-spacing:.14em;text-transform:uppercase;padding:15px 30px;border-radius:999px;text-decoration:none;border:1px solid #8a6420;box-shadow:0 8px 30px rgba(217,164,65,.35),inset 0 1px 0 #fff8;transition:transform .25s,box-shadow .25s}
.btn:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 14px 40px rgba(217,164,65,.55),inset 0 1px 0 #fff8}
.btn:after{content:"";position:absolute;top:0;left:-70%;width:45%;height:100%;background:linear-gradient(100deg,transparent,#fff9,transparent);transform:skewX(-20deg);animation:sweep 3.6s infinite}
@keyframes sweep{0%,55%{left:-70%}100%{left:130%}}
.btn.ghost{background:rgba(16,11,7,.5);color:var(--gold2)!important;border:1px solid var(--gold);box-shadow:inset 0 0 0 1px rgba(217,164,65,.15)}.btn.ghost:after{display:none}
.btn.ghost:hover{background:rgba(217,164,65,.16)}.btn.sm{padding:10px 20px;font-size:12px}
.cta{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--gold3);outline-offset:3px;border-radius:6px}
.skip{position:fixed;left:12px;top:-60px;z-index:100;background:var(--gold);color:#2A1A08;padding:10px 16px;border-radius:8px;font:700 13px var(--disp);transition:top .2s}.skip:focus{top:12px}
.block+.block:before{content:"";position:absolute;top:0;left:50%;width:min(520px,70%);height:1px;transform:translateX(-50%);background:linear-gradient(90deg,transparent,var(--gold),transparent);opacity:.7}
.backtop{position:fixed;right:20px;bottom:20px;z-index:45;width:48px;height:48px;border-radius:50%;border:1px solid var(--gold);background:rgba(16,11,7,.85);color:var(--gold2);font-size:20px;cursor:pointer;opacity:0;transform:translateY(20px);pointer-events:none;transition:.3s;backdrop-filter:blur(6px)}.backtop.show{opacity:1;transform:none;pointer-events:auto}.backtop:hover{background:var(--gold);color:#2A1A08}
nav ul a.on{color:var(--gold3);background:rgba(217,164,65,.18)}
.burger i{transition:.3s}.burger[aria-expanded=true] i:first-child{transform:translateY(4px) rotate(45deg)}.burger[aria-expanded=true] i:last-child{transform:translateY(-4px) rotate(-45deg)}
/* reveal */
.rv{opacity:0;transform:translateY(34px);transition:opacity .9s cubic-bezier(.2,.7,.2,1) var(--d,0s),transform .9s cubic-bezier(.2,.7,.2,1) var(--d,0s)}
.rv.zoom{transform:scale(.8)}.rv.in{opacity:1;transform:none}
/* hero */
.hero{position:relative;min-height:100vh;min-height:100svh;display:grid;place-items:center;overflow:hidden;background:radial-gradient(1000px 700px at 50% 62%,#6B4220 0,#2A190C 45%,var(--ink) 80%);padding:110px 0 190px}
.rays{position:absolute;left:50%;top:62%;width:260vmax;height:260vmax;margin:-130vmax 0 0 -130vmax;background:repeating-conic-gradient(from 0deg,rgba(240,203,122,.16) 0 3deg,transparent 3deg 9deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 36%);mask:radial-gradient(circle,#000 0,transparent 36%);animation:spin 160s linear infinite;pointer-events:none}
.rays.small{top:50%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;opacity:.55}
@keyframes spin{to{transform:rotate(360deg)}}
.sun{position:absolute;left:50%;top:62%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:radial-gradient(circle,#FFE9A8 0,#F0B952 32%,rgba(217,164,65,.0) 68%);filter:blur(4px);opacity:.85;animation:pulse 7s ease-in-out infinite}
@keyframes pulse{50%{transform:scale(1.07);opacity:1}}
.skyline{position:absolute;left:-4vw;right:-4vw;bottom:-2px;height:46vh;min-height:260px;pointer-events:none}.sky-svg{width:100%;height:100%;display:block}
.sky-svg .blades{animation:spin 14s linear infinite}
.hero:after{content:"";position:absolute;left:0;right:0;bottom:0;height:90px;background:linear-gradient(transparent,var(--ink))}
.hero-in{position:relative;z-index:5;text-align:center;padding:0 22px}.hero-in:before{content:"";position:absolute;inset:-40px -10%;z-index:-1;background:radial-gradient(closest-side,rgba(16,11,7,.62),transparent);pointer-events:none}
.seal{position:relative;width:min(300px,64vw);aspect-ratio:1;margin:0 auto 14px}.seal img{position:absolute;left:15%;top:15%;width:70%;height:70%;display:block;border-radius:50%;border:4px solid var(--gold);box-shadow:0 0 0 8px rgba(217,164,65,.18),0 0 60px rgba(240,203,122,.6),0 20px 50px #000a;animation:float 6s ease-in-out infinite}
.seal .ring{position:absolute;inset:0;width:100%;height:100%;animation:spin 44s linear infinite}.ring text{fill:var(--gold2);font:700 13px var(--disp)}
@keyframes float{50%{transform:translateY(-12px)}}
.title{font:900 clamp(40px,8.6vw,108px)/1 var(--disp);letter-spacing:.03em;text-transform:uppercase;margin:6px 0 20px;filter:drop-shadow(0 4px 0 #3b230b) drop-shadow(0 12px 30px rgba(0,0,0,.6))}
.title .w{background:linear-gradient(180deg,#FFF3C8 0,var(--gold2) 38%,var(--gold) 62%,#8F5F18);-webkit-background-clip:text;background-clip:text;color:transparent;display:inline-block;opacity:0;transform:translateY(60px) rotateX(-70deg);animation:word 1s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(.12s * var(--k,0) + .25s)}
@keyframes word{to{opacity:1;transform:none}}
.tag{font-size:clamp(17px,2.2vw,23px);color:var(--paper);max-width:720px;margin:0 auto 32px;text-shadow:0 2px 14px #000}
.cue{position:absolute;bottom:34px;left:50%;margin-left:-14px;width:28px;height:46px;border:2px solid var(--gold2);border-radius:20px;z-index:6;opacity:.9}.cue i{position:absolute;left:50%;top:8px;width:4px;height:9px;margin-left:-2px;border-radius:2px;background:var(--gold2);animation:wheel 1.8s infinite}
@keyframes wheel{0%{opacity:0;transform:translateY(0)}30%{opacity:1}100%{opacity:0;transform:translateY(16px)}}
/* ribbon */
.ribbon{position:relative;z-index:6;overflow:hidden;background:linear-gradient(180deg,#3a2412,#1E140C);border-block:1px solid var(--gold);padding:14px 0;transform:rotate(-1.2deg);margin:-26px -20px 0;box-shadow:0 10px 40px #000a}
.track{display:flex;gap:30px;width:max-content;animation:marq 55s linear infinite;font:700 22px var(--disp);letter-spacing:.2em;text-transform:uppercase;color:var(--gold2)}.track b{color:var(--brick)}
@keyframes marq{to{transform:translateX(-50%)}}
/* sections */
main{position:relative;z-index:3}
.block{position:relative;padding:120px 0}
.kicker{display:flex;align-items:center;justify-content:center;gap:14px;font:700 13px var(--disp);letter-spacing:.3em;text-transform:uppercase;color:var(--gold);margin-bottom:16px}
.kicker i{display:block;width:64px;height:1px;background:linear-gradient(90deg,transparent,var(--gold))}.kicker i:last-child{transform:scaleX(-1)}
h2,.sub,.tag{text-wrap:balance}
h2{font:800 clamp(32px,5.4vw,62px)/1.08 var(--disp);text-align:center;color:var(--paper);margin-bottom:16px;text-transform:uppercase;letter-spacing:.02em}
h2 em{font-style:normal;background:linear-gradient(180deg,#FFF3C8,var(--gold) 70%,#9A6B1F);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--paper2);text-align:center;max-width:680px;margin:0 auto 40px;font-size:19px}
/* pinned fan */
.pin{position:relative;height:300vh}.stick{--pw:min(24vh,250px);position:sticky;top:0;height:100vh;display:flex;flex-direction:column;justify-content:center;overflow:hidden;padding-top:70px;background:radial-gradient(900px 500px at 50% 80%,rgba(120,70,25,.45),transparent 70%)}
.stick .sub{margin-bottom:10px}
.fan{position:relative;height:calc(var(--pw) * 1.78 + 90px);margin-top:10px}
.phone{position:absolute;left:50%;top:0;width:var(--pw);margin-left:calc(var(--pw) / -2);display:block;text-decoration:none;color:inherit;transform:translateX(calc(var(--i) * var(--p,0) * 1.08 * var(--pw) + var(--i) * var(--p,0) * 18px)) translateY(calc(var(--p,0) * (var(--i) * var(--i)) * 9px)) rotate(calc(var(--i) * var(--p,0) * 6deg));transition:filter .3s;z-index:calc(10 - var(--i) * var(--i))}
.phone:hover{filter:brightness(1.12);z-index:30}.phone:hover .bezel{transform:translateY(-14px) scale(1.06)}
.bezel{position:relative;overflow:hidden;aspect-ratio:9/16;border-radius:24px;padding:5px;background:linear-gradient(145deg,#6a4a20,#2a1a0a 40%,#8a6420);box-shadow:0 22px 50px #000c,0 0 0 1px #000;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
.bezel img{display:block;width:100%;height:100%;object-fit:cover;border-radius:19px}.bezel:before{content:"";position:absolute;z-index:3;top:11px;left:50%;width:34%;height:7px;margin-left:-17%;border-radius:6px;background:#000a}
.shine{position:absolute;inset:5px;border-radius:19px;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.22) 45%,transparent 60%);transform:translateX(-120%);transition:transform .9s}.phone:hover .shine{transform:translateX(120%)}
.cap{position:absolute;left:50%;top:100%;width:260px;margin:16px 0 0 -130px;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none;background:rgba(16,11,7,.9);border:1px solid var(--line);border-radius:12px;padding:8px 12px}.phone:hover .cap{opacity:1}.cap b{display:block;font:700 11px var(--disp);letter-spacing:.2em;color:var(--gold);text-transform:uppercase}.cap span{display:block;font-size:14px;line-height:1.35;color:var(--paper)}
.fanhint{text-align:center;font:600 12px var(--disp);letter-spacing:.25em;text-transform:uppercase;color:var(--paper2);margin-top:36px;opacity:calc(1 - var(--p,0) * 3)}
@media(max-height:760px){.stick{--pw:min(19vh,220px)}.stick .sub{display:none}.stick h2{font-size:clamp(28px,4.4vw,48px);margin-bottom:6px}}
/* numbers */
.numbers{background:linear-gradient(180deg,transparent,rgba(42,26,12,.8) 20%,rgba(42,26,12,.8) 80%,transparent)}
.nums{display:grid;grid-template-columns:repeat(6,1fr);gap:18px;margin:46px 0 50px}@media(max-width:1020px){.nums{grid-template-columns:repeat(3,1fr)}}@media(max-width:560px){.nums{grid-template-columns:repeat(2,1fr);gap:12px}}
.num{text-align:center;padding:26px 10px;border:1px solid var(--line);border-radius:16px;background:linear-gradient(180deg,rgba(255,233,168,.06),rgba(255,233,168,0));position:relative;overflow:hidden}
.num:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 0,rgba(217,164,65,.28),transparent 65%);opacity:0;transition:.4s}.num:hover:before{opacity:1}
.num strong{display:block;font:900 clamp(44px,6vw,70px)/1 var(--disp);background:linear-gradient(180deg,#FFF3C8,var(--gold) 70%,#9A6B1F);-webkit-background-clip:text;background-clip:text;color:transparent}.num span{display:block;font:600 12px var(--disp);letter-spacing:.2em;text-transform:uppercase;color:var(--paper2);margin-top:6px}
.nextpill{display:inline-flex;align-items:center;gap:10px;margin:0 auto 18px;padding:9px 18px 9px 14px;border:1px solid rgba(217,164,65,.55);border-radius:999px;background:rgba(16,11,7,.55);color:var(--paper2);font:600 13px var(--disp);letter-spacing:.12em;text-transform:uppercase;text-decoration:none;backdrop-filter:blur(6px);transition:.3s}
.nextpill:hover{border-color:var(--gold3);color:var(--paper)}.nextpill b{color:var(--gold3);font-weight:700;letter-spacing:.06em;text-transform:none;font-family:var(--body);font-size:15px}
.nextpill i{width:9px;height:9px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 0 rgba(217,164,65,.7);animation:beat 2s infinite}
@keyframes beat{0%{box-shadow:0 0 0 0 rgba(217,164,65,.7)}70%{box-shadow:0 0 0 12px rgba(217,164,65,0)}100%{box-shadow:0 0 0 0 rgba(217,164,65,0)}}
.week .sub b{color:var(--gold2);font-weight:600}
.count{max-width:760px;margin:0 auto 46px;padding:30px 26px 24px;text-align:center;border:1px solid var(--line);border-radius:22px;background:radial-gradient(120% 120% at 50% 0,rgba(217,164,65,.2),rgba(20,13,8,.85) 65%);box-shadow:0 30px 80px #0008,inset 0 1px 0 rgba(255,233,168,.12);position:relative;overflow:hidden}
.count:before{content:"";position:absolute;inset:-60%;background:conic-gradient(from 0deg,transparent,rgba(240,203,122,.12),transparent 30%);animation:spin 18s linear infinite;pointer-events:none}
.count small{position:relative;display:block;font:600 12px var(--disp);letter-spacing:.24em;text-transform:uppercase;color:var(--paper2);margin-bottom:14px}
.cd{position:relative;display:flex;justify-content:center;gap:clamp(10px,3vw,28px)}.cd div{min-width:clamp(64px,14vw,110px)}
.cd b{display:block;font:900 clamp(40px,7vw,78px)/1 var(--disp);font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#FFF3C8,var(--gold) 70%,#9A6B1F);-webkit-background-clip:text;background-clip:text;color:transparent}
.cd span{display:block;margin-top:6px;font:600 11px var(--disp);letter-spacing:.22em;text-transform:uppercase;color:var(--paper2)}
.cdnext{position:relative;margin-top:16px;color:var(--gold2);font-size:18px;font-style:italic}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:10px;margin:0 auto 26px;max-width:1000px}.addcal{text-align:center;margin-bottom:70px}
.day{position:relative;padding:16px 8px 14px;text-align:center;border:1px dashed rgba(90,65,38,.8);border-radius:16px;background:rgba(30,20,12,.45);opacity:.55;transition:.3s}
.day b{display:block;font:700 15px var(--disp);letter-spacing:.14em;text-transform:uppercase;color:var(--paper2)}.day .dnum{display:block;font-size:13px;color:var(--paper2);margin:2px 0 10px;min-height:1em}
.day .rest{display:block;font-size:13px;font-style:italic;color:var(--paper2);opacity:.8}
.day.pub{opacity:1;border:1px solid var(--line);background:linear-gradient(180deg,rgba(217,164,65,.16),rgba(30,20,12,.7));box-shadow:0 14px 40px #0006}.day.pub b{color:var(--gold3)}
.day.pub:hover{border-color:var(--gold);transform:translateY(-4px)}
.slot{display:block;margin:6px auto 0;max-width:110px;padding:6px 4px;border-radius:999px;border:1px solid rgba(217,164,65,.5);background:rgba(16,11,7,.6);color:var(--gold2);font:700 14px var(--body);font-variant-numeric:tabular-nums}
.slot.past{opacity:.45;text-decoration:line-through}.day.today{outline:2px solid var(--gold);outline-offset:3px}.day.today:after{content:"today";position:absolute;top:-11px;left:50%;transform:translateX(-50%);padding:1px 10px;border-radius:999px;background:var(--gold);color:#2A1A08;font:700 10px var(--disp);letter-spacing:.18em;text-transform:uppercase}
.h3{text-align:center;font:700 clamp(22px,3vw,30px) var(--disp);letter-spacing:.08em;text-transform:uppercase;color:var(--gold2);margin-bottom:8px}.sub.small{font-size:16px;margin-bottom:28px}
.ups{display:grid;grid-template-columns:repeat(6,1fr);gap:16px}
.up{display:block;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:rgba(42,28,16,.75);transition:transform .35s,border-color .35s,box-shadow .35s}
.up:hover{transform:translateY(-8px) rotate(-.6deg);border-color:var(--gold);box-shadow:0 18px 44px rgba(217,164,65,.25)}
.up-img{position:relative;overflow:hidden}.up-img img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;filter:blur(7px) sepia(.5) brightness(.6);transform:scale(1.08);transition:filter .6s,transform .6s}
.up:hover .up-img img,.up.out .up-img img{filter:none;transform:none}
.wax{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;display:grid;place-items:center;border-radius:50%;font:900 26px var(--disp);color:#F6D9B8;background:radial-gradient(circle at 35% 30%,#d36a4c,#8E2F1E 60%,#5E1C10);box-shadow:0 6px 18px #000a,inset 0 2px 0 rgba(255,255,255,.25),inset 0 -4px 8px rgba(0,0,0,.35);border:2px dashed rgba(246,217,184,.35);transition:transform .5s,opacity .5s}
.up:hover .wax,.up.out .wax{transform:scale(.4) rotate(40deg);opacity:0}
.up-txt{padding:12px 12px 14px}.up-txt .when{display:block;font:700 11px var(--disp);letter-spacing:.12em;text-transform:uppercase;color:var(--gold)}.up.out .when{color:var(--gold3)}
.up-txt b{display:block;margin-top:6px;font:700 13px var(--disp);color:var(--gold2);letter-spacing:.05em}.up-txt span{display:block;font-size:15px;line-height:1.3;color:var(--paper)}.up-txt .uera{display:block;margin-top:6px;font-size:13px;color:var(--paper2)}
.series{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.scard{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:18px;padding:18px 18px 20px;background:linear-gradient(180deg,rgba(255,233,168,.06),rgba(30,20,12,.7));transition:transform .35s,border-color .35s,box-shadow .35s;position:relative;overflow:hidden}
.scard:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 0,rgba(217,164,65,.25),transparent 60%);opacity:0;transition:.4s}.scard:hover:before{opacity:1}
.scard:hover{transform:translateY(-6px);border-color:var(--gold);box-shadow:0 18px 44px rgba(217,164,65,.2)}
.sstack{position:relative;height:170px;margin-bottom:14px}.sstack img{position:absolute;left:50%;top:0;width:90px;height:160px;object-fit:cover;border-radius:10px;border:2px solid #6a4a20;box-shadow:0 12px 26px #000a;transform:translateX(calc(-50% + var(--o) * 46px)) rotate(calc(var(--o) * 8deg));transition:transform .45s}
.sstack img.sealed{filter:blur(4px) sepia(.6) brightness(.6)}
.scard:hover .sstack img{transform:translateX(calc(-50% + var(--o) * 58px)) rotate(calc(var(--o) * 12deg)) translateY(-4px)}
.sstack i{position:absolute;left:50%;top:10px;width:90px;height:150px;margin-left:-45px;border:2px dashed var(--line);border-radius:10px;background:repeating-linear-gradient(45deg,rgba(90,65,38,.25) 0 8px,transparent 8px 16px)}
.stxt b{display:block;font:700 18px var(--disp);color:var(--gold3);letter-spacing:.06em}.stxt span{display:block;margin:4px 0 10px;color:var(--paper2);font-size:15px;line-height:1.35}
.stxt small{display:inline-block;font:700 11px var(--disp);letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}.stxt .snext{display:block;margin-top:6px;color:var(--paper2);letter-spacing:.08em}
@media(max-width:1020px){.ups{grid-template-columns:repeat(3,1fr)}.series{grid-template-columns:repeat(2,1fr)}.days{gap:6px}.slot{font-size:12px}}
@media(max-width:620px){.days{grid-template-columns:repeat(4,1fr)}.day:not(.pub){display:none}.days{grid-template-columns:repeat(3,1fr)}.ups{grid-template-columns:repeat(2,1fr);gap:12px}.series{grid-template-columns:repeat(2,1fr);gap:12px}.scard{padding:12px 12px 14px}.sstack{height:124px}.sstack img{width:64px;height:114px;transform:translateX(calc(-50% + var(--o) * 30px)) rotate(calc(var(--o) * 8deg))}.stxt b{font-size:15px}.stxt span{font-size:13px}.count{padding:22px 12px 18px}}
@media(prefers-reduced-motion:reduce){.count:before,.nextpill i{animation:none}}
/* timeline */
.tl{position:relative;max-width:980px;margin:60px auto 0}.tl .line{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--line);border-radius:2px}
.tl .line i{display:block;width:100%;height:0;background:linear-gradient(180deg,var(--gold3),var(--gold),var(--brick));box-shadow:0 0 16px var(--gold);border-radius:2px}
.era{position:relative;width:50%;padding:0 46px 30px 0;margin-bottom:4px}.era+.era{margin-top:-96px}.era.r{margin-left:50%;padding:0 0 30px 46px}
.era .dot{position:absolute;top:48px;right:-9px;width:18px;height:18px;border-radius:50%;background:var(--ink);border:3px solid var(--b);box-shadow:0 0 0 0 var(--b);transition:.5s}.era.r .dot{right:auto;left:-9px}
.era.in .dot{background:var(--a);box-shadow:0 0 22px 4px var(--b)}
.era .card{position:relative;display:flex;align-items:center;gap:0;padding:0;border-radius:16px;border:0;background:none;transition:transform .35s,box-shadow .35s}
.era .card:hover{transform:translateY(-6px) scale(1.02);box-shadow:0 18px 50px color-mix(in srgb,var(--b) 30%,transparent)}
.era .pic{flex:none;width:50%;filter:brightness(1.22) saturate(1.12) drop-shadow(0 12px 16px rgba(0,0,0,.6));aspect-ratio:1280/1000;margin:-6px 0 -6px -4px;}
.era.r .card{flex-direction:row-reverse}.era.r .pic{margin:-6px -4px -6px 0}
.era .pic{position:relative}.era .pic:before{content:"";position:absolute;left:-6%;right:-6%;bottom:-1%;height:26%;z-index:0;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--b) 42%,#3a2410) 0,rgba(58,36,16,.55) 38%,rgba(58,36,16,.18) 62%,transparent 74%);filter:blur(7px)}
.era .pic:after{content:"";position:absolute;left:4%;right:4%;bottom:7%;height:1px;z-index:0;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--b) 70%,transparent),transparent);opacity:.55}
.era .pic img{position:relative;z-index:1;display:block;width:100%;height:100%;object-fit:cover;transition:transform .8s cubic-bezier(.2,.7,.2,1)}.era .card:hover .pic img{transform:scale(1.08)}
.era .txt{flex:1;padding:14px 20px 18px 10px}.era.r .txt{padding:14px 10px 18px 20px;text-align:right}
.era small{font:700 12px var(--disp);letter-spacing:.22em;text-transform:uppercase;color:var(--b)}.era h3{font:800 21px/1.1 var(--disp);letter-spacing:.03em;margin:2px 0 6px;color:var(--paper);text-transform:uppercase}.era p{color:var(--paper2);font-size:15px;line-height:1.45}
.era .bar{position:absolute;left:0;bottom:0;height:4px;width:100%;background:linear-gradient(90deg,var(--a),var(--b));transform:scaleX(0);transform-origin:left;transition:transform 1.2s .3s}.era.in .bar{transform:scaleX(1)}
.rv.l:not(.in){transform:translateX(-70px)}.rv.r:not(.in){transform:translateX(70px)}
/* steps */
.steps{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:26px;max-width:1120px;margin:56px auto 0;padding:0}
.step{position:relative;border:1px solid var(--line);border-radius:18px;background:linear-gradient(160deg,rgba(42,28,16,.95),rgba(20,13,8,.95));overflow:hidden;transition:transform .35s,box-shadow .35s,border-color .35s}
.step:hover{transform:translateY(-8px);border-color:var(--gold);box-shadow:0 22px 60px rgba(217,164,65,.22)}
.step .fig{position:relative;aspect-ratio:480/270;margin:10px 18px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(180deg,transparent,#000 12%,#000 80%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(180deg,transparent,#000 12%,#000 80%,transparent);mask-composite:intersect}
.step .fig svg{display:block;width:100%;height:100%;transition:transform 1s cubic-bezier(.2,.7,.2,1)}.step:hover .fig svg{transform:scale(1.07)}
.step .n{position:absolute;left:12px;top:12px;z-index:3;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:linear-gradient(180deg,var(--gold3),var(--gold));color:#2a1a08;font:900 20px var(--disp);box-shadow:0 0 22px rgba(240,203,122,.6),0 0 0 4px rgba(16,11,7,.55)}
.stxt{padding:6px 22px 24px}.step b{display:block;font:800 22px var(--disp);letter-spacing:.05em;text-transform:uppercase;color:var(--gold2);margin-bottom:6px}.step p{color:var(--paper2);font-size:16px;line-height:1.55}
.step:not(:last-child):after{content:"";position:absolute;right:-26px;top:18%;width:26px;height:2px;background:repeating-linear-gradient(90deg,var(--gold) 0 4px,transparent 4px 9px);opacity:.6}.step:nth-child(3n):after{display:none}
/* map */
.two{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}.two.rev .copy{order:2}
.two .copy .kicker{justify-content:flex-start}.two .copy h2,.two .copy .sub{text-align:left;margin-left:0}
.ticks{list-style:none;padding:0}.ticks li{padding:8px 0 8px 34px;position:relative;color:var(--paper)}.ticks li:before{content:"\2726";position:absolute;left:0;color:var(--gold);font-size:20px}
.mapsec .two{grid-template-columns:.8fr 1.35fr}.map{filter:drop-shadow(0 30px 40px #000c)}.map svg{width:100%;height:auto;display:block;overflow:visible}.map figcaption{text-align:center;margin-top:16px;font:italic 15px var(--body);color:var(--paper2);letter-spacing:.04em}
.map .pl{opacity:0;transition:opacity .5s}.map .pl.on{opacity:1}.map .xm{opacity:0;transition:opacity .4s}.map .xm.on{opacity:1;animation:throb 1.6s ease-in-out infinite}
@keyframes throb{50%{filter:drop-shadow(0 0 10px #ff6a3d)}}
/* colour */
.colour .phone.big{position:relative;left:auto;top:auto;margin:0 auto;width:min(320px,70vw);transform:none}
.stack{position:relative;width:100%;height:100%;border-radius:19px;overflow:hidden}.stack img{position:absolute;inset:0;opacity:0;transform:scale(1.06);transition:opacity .7s,transform 1.2s}.stack img.on{opacity:1;transform:none}
.tbs{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px}.tb{cursor:pointer;display:flex;align-items:center;gap:9px;padding:10px 18px;border-radius:999px;border:1px solid var(--line);background:rgba(255,233,168,.05);color:var(--paper);font:700 13px var(--disp);letter-spacing:.12em;text-transform:uppercase;transition:.25s}
.tb i{width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.25)}.tb:hover{border-color:var(--gold);transform:translateY(-2px)}.tb.on{background:linear-gradient(180deg,var(--gold3),var(--gold));color:#2A1A08;border-color:var(--gold2);box-shadow:0 8px 28px rgba(217,164,65,.4)}
.tname{color:var(--paper2);min-height:56px}
/* faq */
details{border:1px solid var(--line);border-radius:14px;background:rgba(42,28,16,.7);margin-bottom:12px;overflow:hidden;transition:.3s}details[open]{border-color:var(--gold);box-shadow:0 10px 40px rgba(217,164,65,.14)}
summary{cursor:pointer;list-style:none;padding:20px 56px 20px 24px;font:700 18px var(--disp);letter-spacing:.04em;color:var(--gold2);position:relative}summary::-webkit-details-marker{display:none}
summary:after{content:"+";position:absolute;right:24px;top:50%;margin-top:-16px;font:400 30px/1 var(--disp);color:var(--gold);transition:transform .3s}details[open] summary:after{transform:rotate(45deg)}
details p{padding:0 24px 22px;color:var(--paper2);animation:drop .4s}@keyframes drop{from{opacity:0;transform:translateY(-8px)}}
/* finale */
.finale{position:relative;z-index:3;text-align:center;padding:150px 0 130px;overflow:hidden;background:radial-gradient(800px 500px at 50% 50%,rgba(150,90,30,.5),transparent 70%)}
.finale .container{position:relative;z-index:2}.medal{position:relative;width:120px;height:120px;margin:0 auto 26px}.medal img{position:relative;z-index:2;display:block;border-radius:50%;border:3px solid var(--gold);box-shadow:0 0 70px rgba(240,203,122,.7);animation:float 6s ease-in-out infinite}.burst{position:absolute;left:50%;top:210px;width:0;height:0;z-index:0}.burst .rays{opacity:.7}
.finale:before,.finale:after{content:"";position:absolute;left:0;right:0;z-index:1;pointer-events:none}.finale:before{top:0;height:340px;background:linear-gradient(var(--ink),transparent)}.finale:after{bottom:0;height:160px;background:linear-gradient(transparent,#0b0705)}
/* footer */
footer{position:relative;z-index:3;border-top:1px solid var(--gold);background:#0b0705;padding:34px 0 40px;color:var(--paper2);font-size:15px}
.foot{display:flex;gap:26px;justify-content:space-between;flex-wrap:wrap;align-items:center}.fbrand{display:flex;gap:16px;align-items:center}.fbrand img{border-radius:50%;border:2px solid var(--gold)}
.foot ul{list-style:none;padding:0;display:flex;gap:18px;flex-wrap:wrap}.foot a{color:var(--paper2);text-decoration:none;font:600 13px var(--disp);letter-spacing:.1em;text-transform:uppercase}.foot a:hover{color:var(--gold3)}
/* legal pages */
.lhero{position:relative;overflow:hidden;padding:150px 0 50px;text-align:center;background:radial-gradient(900px 400px at 50% 100%,rgba(150,90,30,.45),transparent 70%)}
.lhero h1{font:900 clamp(38px,7vw,78px)/1.05 var(--disp);text-transform:uppercase;background:linear-gradient(180deg,#FFF3C8,var(--gold) 70%,#9A6B1F);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:12px;position:relative}
.lhero .container{position:relative}.lhero .sub{margin-bottom:10px}.meta{font:600 12px var(--disp);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.doclay{display:grid;grid-template-columns:230px minmax(0,820px);gap:40px;justify-content:center;padding-bottom:70px;position:relative;z-index:3}.toc{position:sticky;top:96px;align-self:start;font-size:14px}.toc h4{font:700 12px var(--disp);letter-spacing:.25em;text-transform:uppercase;color:var(--gold);margin-bottom:12px}.toc ol{list-style:none;padding:0;border-left:1px solid var(--line)}.toc a{display:block;padding:6px 12px;color:var(--paper2);text-decoration:none;border-left:2px solid transparent;margin-left:-1px;line-height:1.35;transition:.2s}.toc a i{font:700 11px var(--disp);color:var(--brick);font-style:normal;margin-right:8px}.toc a:hover{color:var(--gold3)}.toc a.on{color:var(--gold3);border-left-color:var(--gold);background:linear-gradient(90deg,rgba(217,164,65,.14),transparent)}
.doc{position:relative;z-index:3;min-width:0}.doc h2{scroll-margin-top:90px}.doc section{margin:0 0 18px;padding:26px 30px;border:1px solid var(--line);border-radius:16px;background:rgba(42,28,16,.7)}
.doc h2{text-align:left;font-size:22px;margin:0 0 10px;color:var(--gold2);display:flex;gap:14px;align-items:baseline}.doc h2 i{font:700 14px var(--disp);color:var(--brick);font-style:normal}
.doc p,.doc li{color:#E8D8B2;margin:8px 0}.doc ul{padding-left:22px}
.e404{min-height:100vh;display:grid;place-items:center;text-align:center;padding:120px 24px}
@media(max-width:1180px){
 nav ul{position:fixed;left:0;right:0;top:62px;flex-direction:column;background:rgba(16,11,7,.97);padding:16px;border-bottom:1px solid var(--gold);transform:translateY(-130%);transition:.35s;margin:0}nav ul.open{transform:none}nav .btn.sm{display:none}.burger{display:flex}}
@media(max-width:1020px){
 .steps{grid-template-columns:repeat(2,1fr)}.step:nth-child(3n):after{display:block}.step:nth-child(2n):after{display:none}
}
@media(max-width:860px){
 .doclay{grid-template-columns:1fr}.toc{display:none}
 .brand span{font-size:14px}.block{padding:80px 0}.two{grid-template-columns:1fr;gap:30px}.two.rev .copy{order:0}.two .copy .kicker{justify-content:center}.two .copy h2,.two .copy .sub{text-align:center}
 .pin{height:auto}.stick{position:static;height:auto;display:block;padding:100px 0 40px}.fan{height:auto;display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:20px 24px 30px}
 .phone{position:static;flex:none;width:200px;margin:0;transform:none!important;scroll-snap-align:center}.cap{position:static;opacity:1;width:auto;margin:12px 0 0;background:none;border:0}.fanhint{display:none}
 .era small{letter-spacing:.12em;white-space:nowrap}.mapsec .two{grid-template-columns:1fr}.era.r .card{flex-direction:row}.era.r .pic{margin:-6px 0 -6px -4px}.era.r .txt{text-align:left;padding:14px 12px 18px 6px}.era .txt{padding:14px 12px 18px 6px}.steps{grid-template-columns:1fr;max-width:520px}.era .pic{width:46%}.era h3{font-size:19px}.era p{font-size:14px}.step:after{display:none!important}.era+.era{margin-top:0}.tl .line{left:18px}.era,.era.r{width:100%;margin-left:0;padding:0 0 22px 48px}.era .dot,.era.r .dot{left:9px;right:auto}.rv.l:not(.in),.rv.r:not(.in){transform:translateY(34px)}
 .skyline{height:34vh}.ribbon{margin-top:-14px}.sun{width:360px;height:360px;margin:-180px 0 0 -180px;opacity:.5}.kicker{letter-spacing:.18em;font-size:11px}.kicker i{width:22px}.track{font-size:17px}h2{overflow-wrap:anywhere}.btn{padding:14px 24px}.cta .btn{width:100%;max-width:340px;text-align:center}.fanhint2{display:block}}
@media(hover:none){.glow{display:none}}
/* language switch, library, press kit */
/* library and press kit */
.feat{display:grid;grid-template-columns:150px 1fr;gap:30px;align-items:center;max-width:820px;margin:0 auto 40px;padding:22px;border:1px solid var(--line);border-radius:20px;background:radial-gradient(120% 140% at 0 50%,rgba(217,164,65,.14),rgba(20,13,8,.8) 70%);text-decoration:none;color:inherit;transition:.35s}
.feat:hover{border-color:var(--gold);box-shadow:0 20px 60px rgba(217,164,65,.2);transform:translateY(-4px)}.fimg img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border-radius:14px;border:3px solid #6a4a20;box-shadow:0 18px 40px #000a}
.ftxt small{font:700 12px var(--disp);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}.ftxt h3{font:800 clamp(24px,3.4vw,36px)/1.1 var(--disp);color:var(--paper);margin:8px 0 6px;text-transform:uppercase;letter-spacing:.02em}.ftxt p{color:var(--paper2);margin-bottom:16px}
.chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px}.chip{cursor:pointer;font:700 12px var(--disp);letter-spacing:.14em;text-transform:uppercase;color:var(--paper2);background:rgba(255,233,168,.05);border:1px solid var(--line);border-radius:999px;padding:9px 16px;transition:.25s}
.chip:hover{border-color:var(--gold);color:var(--gold3)}.chip.on{background:linear-gradient(180deg,var(--gold3),var(--gold));color:#2A1A08;border-color:var(--gold2)}
.lib{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(176px,40vw),1fr));gap:clamp(12px,3vw,20px);margin-top:28px}
.lcard{display:block;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:rgba(42,28,16,.7);transition:transform .35s,opacity .35s,border-color .35s,box-shadow .35s}
.lcard:hover{transform:translateY(-8px);border-color:var(--gold);box-shadow:0 18px 44px rgba(217,164,65,.25)}.lcard.off{display:none}.lc-img img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover}
.lc-txt{padding:12px 14px 16px}.lc-txt b{display:block;font:700 11px var(--disp);letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}.lc-txt span{display:block;font-size:15px;line-height:1.3;margin:4px 0 6px}.lc-txt small{display:block;color:var(--paper2);font-size:12px;line-height:1.4}
.empty{text-align:center;color:var(--paper2);margin-top:26px}
.pk{max-width:1000px;margin:0 auto;padding-bottom:70px;position:relative;z-index:3}.pk section{margin-bottom:22px;padding:30px 32px;border:1px solid var(--line);border-radius:18px;background:rgba(42,28,16,.7)}
.pk h2{text-align:left;font-size:24px;margin:0 0 14px;color:var(--gold2)}.pk p{color:#E8D8B2;margin:8px 0}.pk .row{display:flex;flex-wrap:wrap;gap:22px;align-items:center}
.pk .tile{display:grid;place-items:center;border-radius:14px;padding:22px;border:1px solid var(--line)}.pk .tile img{display:block;width:160px;height:160px;border-radius:50%}.pk .tile.light{background:#F2E3BF}.pk .tile.dark{background:#100B07}.pk .wide img{width:min(100%,520px);height:auto;border-radius:10px}
.pk .dl{display:inline-block;margin:6px 10px 0 0;font:700 12px var(--disp);letter-spacing:.14em;text-transform:uppercase;color:var(--gold3);text-decoration:none;border:1px solid var(--gold);border-radius:999px;padding:10px 18px;transition:.25s}.pk .dl:hover{background:var(--gold);color:#2A1A08}
.sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:6px}.sw button{cursor:pointer;text-align:left;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#150E08;color:var(--paper);font:inherit;padding:0;transition:.25s}.sw button:hover{border-color:var(--gold);transform:translateY(-3px)}
.sw i{display:block;height:64px}.sw b{display:block;padding:8px 12px 0;font:700 12px var(--disp);letter-spacing:.1em;text-transform:uppercase}.sw span{display:block;padding:0 12px 10px;font-size:13px;color:var(--paper2)}.sw .done span{color:var(--gold3)}
.pk blockquote{margin:8px 0 10px;padding:14px 18px;border-left:3px solid var(--gold);background:rgba(255,233,168,.05);border-radius:0 12px 12px 0;color:var(--paper);font-size:16px}
.pk ul{padding-left:22px;color:#E8D8B2}.pk li{margin:6px 0}.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.facts div{padding:14px;border-left:3px solid var(--gold);background:rgba(255,233,168,.05);border-radius:0 10px 10px 0}.facts b{display:block;font:800 22px var(--disp);color:var(--gold2)}.facts span{font-size:14px;color:var(--paper2)}
.cbtn{cursor:pointer;font:700 12px var(--disp);letter-spacing:.14em;text-transform:uppercase;color:var(--gold3);background:none;border:1px solid var(--gold);border-radius:999px;padding:8px 16px}.cbtn:hover,.cbtn.done{background:var(--gold);color:#2A1A08}
@media(max-width:860px){.feat{grid-template-columns:120px 1fr;gap:18px}.pk section{padding:22px 20px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.rv{opacity:1;transform:none}.title .w{opacity:1;transform:none}.rays,.sun{animation:none}#embers{display:none}}
'''

JS = r'''(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var vh = function () { return window.innerHeight; };

  // title words: stagger index
  $$('.title .w').forEach(function (w, i) { w.style.setProperty('--k', i); });

  // reveal on scroll
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // counters
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, to = +el.dataset.to, t0 = performance.now();
      (function tick(t) { var k = clamp((t - t0) / 1600, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1 && !reduce) requestAnimationFrame(tick); else el.textContent = to; })(t0);
      cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-to]').forEach(function (el) { cio.observe(el); });

  // header, progress, parallax, scroll-linked sections
  var bar = $('#progress'), head = $('header.top'), hero = $('.hero');
  var pin = $('.pin'), fan = $('.fan'), tl = $('#tl'), tlf = $('#tlfill'), st = $('#steps'), stf = $('#sfill'), map = $('.map'), trail = $('#rmask');
  var par = $$('[data-speed]'), mx = 0, my = 0, ticking = false;
  var stepsEls = st ? $$('.step', st) : [];
  function frac(el, start, end) { var r = el.getBoundingClientRect(); return clamp((vh() * start - r.top) / (r.height + vh() * (start - end)), 0, 1); }
  function frame() {
    ticking = false;
    var y = window.scrollY, h = document.documentElement;
    if (bar) bar.style.width = (y / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%';
    if (head) head.classList.toggle('stuck', y > 40);
    if (!reduce) {
      par.forEach(function (el) { var s = +el.dataset.speed, m = +el.dataset.mx || 0; el.style.transform = 'translate3d(' + (mx * m) + 'px,' + (y * s + my * m * 0.5) + 'px,0)'; });
      $$('[data-mx]:not([data-speed])').forEach(function (el) { var m = +el.dataset.mx; el.style.translate = (mx * m) + 'px ' + (my * m * .5) + 'px'; });
    }
    if (pin && fan && window.innerWidth > 860) { var r = pin.getBoundingClientRect(); var p = clamp(-r.top / (r.height - vh()) * 1.3, 0, 1); fan.parentNode.style.setProperty('--p', reduce ? 1 : p.toFixed(3)); }
    else if (fan) fan.parentNode.style.setProperty('--p', 1);
    if (tl && tlf) tlf.style.height = (frac(tl, 0.65, 0.35) * 100) + '%';
    
    if (map && trail) {
      var q = clamp(frac(map, 0.85, 0.3) * 1.2, 0, 1);
      trail.setAttribute('stroke-dasharray', q.toFixed(3) + ' 2');
      $$('.pl', map).forEach(function (g) { g.classList.toggle('on', q >= +g.dataset.at - 0.02); });
      var xm = $('.xm', map); if (xm) xm.classList.toggle('on', q > 0.98);
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  window.addEventListener('mousemove', function (e) {
    mx = (e.clientX / window.innerWidth - 0.5); my = (e.clientY / window.innerHeight - 0.5);
    var g = $('#glow'); if (g) g.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    if (hero) req();
  });
  frame();

  // 3D tilt on cards
  $$('.era .card, .num').forEach(function (c) {
    c.addEventListener('mousemove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = 'perspective(700px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) translateY(-4px)'; });
    c.addEventListener('mouseleave', function () { c.style.transform = ''; });
  });

  // back to top and menu scroll-spy
  var bt = $('.backtop');
  if (bt) { bt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); addEventListener('scroll', function () { bt.classList.toggle('show', scrollY > 900); }, { passive: true }); }
  var links = $$('#menu a'), secs = links.map(function (a) { var h = a.getAttribute('href'); return h.indexOf('#') > -1 && h.indexOf('index.html') === 0 ? $(h.slice(h.indexOf('#'))) : null; });
  if (secs.some(Boolean) && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a, i) { a.classList.toggle('on', secs[i] === e.target); }); }); }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { if (s) spy.observe(s); });
  }

  // table of contents of the legal pages
  var tocs = $$('.toc a');
  if (tocs.length && 'IntersectionObserver' in window) {
    var tspy = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) tocs.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); }); }); }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.doc h2[id]').forEach(function (h) { tspy.observe(h); });
  }

  // library filters
  var libEl = $('#lib');
  if (libEl) {
    var flt = { era: 'all', series: 'all' }, cards = $$('.lcard', libEl), emp = $('#libempty');
    $$('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        flt[c.dataset.f] = c.dataset.v;
        $$('.chip[data-f="' + c.dataset.f + '"]').forEach(function (x) { x.classList.toggle('on', x === c); });
        var n = 0;
        cards.forEach(function (k) { var ok = (flt.era === 'all' || k.dataset.era === flt.era) && (flt.series === 'all' || k.dataset.series === flt.series); k.classList.toggle('off', !ok); if (ok) n++; });
        emp.hidden = n > 0;
      });
    });
  }

  // copy buttons of the press kit
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.dataset.copy.charAt(0) === '#' && b.dataset.copy.length < 8 ? b.dataset.copy : ($(b.dataset.copy) || {}).innerText || b.dataset.copy, old = b.innerHTML;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.classList.add('done'); b.innerHTML = b.dataset.done || 'Copied'; setTimeout(function () { b.classList.remove('done'); b.innerHTML = old; }, 1600); }).catch(function () {});
    });
  });

  // menu
  var bg = $('.burger'), menu = $('#menu');
  if (bg) { bg.addEventListener('click', function () { var o = menu.classList.toggle('open'); bg.setAttribute('aria-expanded', o); }); $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); }); }); }

  // colour themes
  var tbs = $$('.tb'), sls = $$('.tsl'), tn = $('#tname'), auto = true, idx = 0;
  function pick(k) { tbs.forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); }); sls.forEach(function (s) { s.classList.toggle('on', s.dataset.k === k); }); var b = tbs.filter(function (x) { return x.dataset.k === k; })[0]; if (tn && b) tn.innerHTML = b.dataset.desc; }
  tbs.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; idx = i; pick(b.dataset.k); }); });
  if (tbs.length && !reduce) setInterval(function () { if (!auto) return; idx = (idx + 1) % tbs.length; pick(tbs[idx].dataset.k); }, 3200);

  // embers (a glow sprite drawn once and stamped per frame; paused while the tab is hidden)
  var cv = $('#embers');
  if (cv && !reduce) {
    var cx = cv.getContext('2d'), W, H, P = [], dpr = Math.min(2, window.devicePixelRatio || 1), spr = document.createElement('canvas');
    spr.width = spr.height = 64; var sg = spr.getContext('2d'), gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,225,150,1)'); gr.addColorStop(0.35, 'rgba(240,180,80,.45)'); gr.addColorStop(1, 'rgba(217,164,65,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
    function size() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
    size(); addEventListener('resize', size);
    var n = innerWidth < 700 ? 34 : 64;
    for (var i = 0; i < n; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 12 + 5, v: Math.random() * .00035 + .00012, a: Math.random() * 6.28, s: Math.random() * .7 + .25 });
    (function loop() {
      if (!document.hidden) {
        cx.clearRect(0, 0, W, H);
        P.forEach(function (p) {
          p.y -= p.v * 16; p.a += .01; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
          cx.globalAlpha = p.s; var r = p.r * dpr; cx.drawImage(spr, (p.x + Math.sin(p.a) * .02) * W - r, p.y * H - r, r * 2, r * 2);
        });
      }
      requestAnimationFrame(loop);
    })();
  }

  // the week: publishing days and times in the visitor's own time zone, the countdown to the next story, the sealed stories coming up
  (function () {
    var count = $('#count');
    if (!count) return;
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var tzn = $('#tzname'); if (tzn) tzn.textContent = tz ? 'your time (' + tz.split('/').pop().replace(/_/g, ' ') + ')' : 'your time';
    var hm = function (d) { return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
    var dayLabel = function (d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
    var when = function (d) { return dayLabel(d) + ' · ' + hm(d); };
    var slots = (count.dataset.slots || '').split(',').filter(Boolean), pubDays = (count.dataset.days || '').split(',').filter(Boolean).map(Number);
    var now = new Date();
    // this week's days (Monday first, in UTC: the channel's days are UTC days)
    var t0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    var monday = t0 - ((new Date(t0).getUTCDay() + 6) % 7) * 864e5;
    $$('.day').forEach(function (el) {
      var wd = +el.dataset.wd, base = monday + wd * 864e5, bd = new Date(base);
      var dn = $('.dnum', el); if (dn) dn.textContent = bd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      if (base === t0) el.classList.add('today');
      $$('.slot', el).forEach(function (s) {
        var p = s.dataset.utc.split(':'), at = new Date(base + (+p[0]) * 36e5 + (+p[1]) * 6e4);
        var shift = Math.round((Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) - base) / 864e5);
        s.textContent = hm(at) + (shift > 0 ? ' +1' : shift < 0 ? ' -1' : '');
        s.title = when(at) + ' your time';
        if (at < now) s.classList.add('past');
      });
    });
    // sealed stories: local time, opened once their hour has passed
    var next = null, nextCard = null;
    $$('.up').forEach(function (c) {
      var at = new Date(c.dataset.utc), w = $('.when', c);
      if (at <= now) { c.classList.add('out'); if (w) w.textContent = 'Out now'; return; }
      if (w) w.textContent = when(at);
      if (!next || at < next) { next = at; nextCard = c; }
    });
    $$('.snext').forEach(function (s) { s.textContent = 'Next: ' + when(new Date(s.dataset.utc)); });
    if (!next) { // nothing scheduled on the site: the next slot of the rhythm
      for (var k = 0; k < 15 && !next; k++) {
        var b = t0 + k * 864e5, wd = (new Date(b).getUTCDay() + 6) % 7;
        if (pubDays.indexOf(wd) < 0) continue;
        for (var j = 0; j < slots.length; j++) { var q = slots[j].split(':'), at2 = new Date(b + (+q[0]) * 36e5 + (+q[1]) * 6e4); if (at2 > now && (!next || at2 < next)) next = at2; }
      }
    }
    var cdn = $('#cdnext');
    if (cdn) cdn.textContent = nextCard ? $('.up-txt b', nextCard).textContent + ' · ' + $('.up-txt span', nextCard).textContent + ' · ' + when(next) : (next ? when(next) : '');
    var nw = $('#nextwhen');
    var units = { d: $('[data-u=d]', count), h: $('[data-u=h]', count), m: $('[data-u=m]', count), s: $('[data-u=s]', count) };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    (function tick() {
      if (!next) return;
      var left = Math.max(0, next - new Date()), sec = Math.floor(left / 1000);
      var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
      units.d.textContent = d; units.h.textContent = pad(h); units.m.textContent = pad(m); units.s.textContent = pad(s);
      if (nw) nw.textContent = when(next) + ' · in ' + (d ? d + 'd ' : '') + h + 'h ' + pad(m) + 'm';
      if (left > 0) setTimeout(tick, 1000 - (Date.now() % 1000));
    })();
  })();

  // a series card opens the library filtered by that series
  $$('.scard').forEach(function (c) {
    c.addEventListener('click', function () {
      var chip = $('.chip[data-f=series][data-v="' + c.dataset.series + '"]');
      if (chip) chip.click();
    });
  });
})();
'''


def build() -> None:
    (D / "site.css").write_text(CSS, encoding="utf-8")
    (D / "site.js").write_text(JS, encoding="utf-8")
    pages = {
        "index.html": index(),
        "presskit.html": presskit(),
        "privacy.html": legal("privacy.html", "Privacy Policy", "Privacy Policy: no accounts, cookies or trackers; which YouTube data the channel uses and why.",
                              "What data The Chronicles of History handles and why. The short version: no accounts, no cookies, no trackers, and nothing is ever sold.", PRIVACY, "Last updated: 24 November 2026"),
        "terms.html": legal("terms.html", "Terms of Service", "The rules for the Chronicles of History website and channels, in plain words.",
                            "The rules for this website and the channels, in plain words: what the project is and how to read the videos.", TERMS, "Last updated: 24 November 2026"),
    }
    for name, html in pages.items():
        (D / name).write_text(html, encoding="utf-8")
    e404 = (head("Page not found | The Chronicles of History", "Page not found.", "404.html").replace("<head>", f'<head><base href="{BASE}/">', 1)
            + '<main id="main" class="e404"><div><div class="rays small"></div><p class="kicker"><i></i>Error 404<i></i></p><h1 class="title" style="font-size:clamp(40px,9vw,100px)"><span class="w">Lost</span> <span class="w">to</span> <span class="w">history</span></h1><p class="sub">This page is not in the archive.</p><div class="cta"><a class="btn" href="index.html"><span>Back to the chronicles</span></a></div></div></main>' + foot())
    (D / "404.html").write_text(e404, encoding="utf-8")
    (D / ".nojekyll").write_text("", encoding="utf-8")  # GitHub Pages would hide every file whose name starts with "_" (YouTube ids can: _FDdAsESgCM.jpg)
    (D / "chronicles.ics").write_text(ics(), encoding="utf-8", newline="")
    (D / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    (D / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{BASE}/{p}</loc><lastmod>{datetime.now().strftime('%Y-%m-%d')}</lastmod></url>\n" for p in ["", "presskit.html", "terms.html", "privacy.html"]) + "</urlset>\n", encoding="utf-8")


if __name__ == "__main__":
    build()
