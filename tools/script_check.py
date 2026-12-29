"""Script gate, BEFORE any voice is paid for:  python tools/script_check.py <slug> [slug ...]
Checks script.txt against the retention findings of 22 Dec 2026 (RULEBOOK 65-69): hook, pace, length, dialogue, and the mould of the other videos.
FAIL = rewrite. WARN = read it again and decide. The reading time is fitted on our own 19 takes (mean error about 3.5 s)."""
import glob, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MONTHS = r'(January|February|March|April|May|June|July|August|September|October|November|December)'
TICS = ['you see', 'wait', 'today', 'and here', 'turns out', 'meet ']


def load(slug):
    t = open(os.path.join(ROOT, 'projects', slug, 'script.txt'), encoding='utf-8').read().strip()
    return t, re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', t)).strip()


def sentences(c): return [s for s in re.split(r'(?<=[.?!])["”]?\s+(?=["“A-Z0-9])', c.replace('...', '…')) if s.strip()]


def seconds(c, speed=1.2): return (0.252 * len(c.split()) + 1.15 * len(sentences(c))) / speed


def check(slug, others):
    raw, c = load(slug); S = sentences(c); n = len(c.split()); sec = seconds(c); first = S[0]; two = ' '.join(S[:2]); out = []
    def add(ok, level, msg): out.append(('ok  ' if ok else level, msg))
    add(not re.match(rf'^(In|On|It is|It was|By|During)\b[^,.]*(\d{{4}}|{MONTHS}|century)', first), 'FAIL', 'the first line does not open with a date')
    add(not re.search(r'\b1[0-9]{3}\b|\b20\d\d\b', first), 'FAIL', 'no year in the first sentence (put it at the first scene change)')
    add(7 <= len(first.split()) <= 24, 'FAIL', f'hook of 7-24 words in one breath ({len(first.split())})')
    add('…' in first or ' and ' in first or ' but ' in first, 'WARN', 'the hook turns in the same sentence (action, then the impossible part)')
    add(len(first.split()) + len(S[1].split()) <= 42, 'WARN', 'the second sentence adds a surprise, not a biography')
    add(62 <= sec <= 84, 'FAIL', f'about {sec:.0f} s at speed 1.2 (62-84)'); add(n / sec >= 3.2, 'WARN', f'{n / sec:.1f} words/s, {len(S)} sentences for {n} words (every full stop costs about 1 s)')
    add(raw.count('[beat]') + c.count('...') <= 9, 'FAIL', f"{raw.count('[beat]') + c.count('...')} written pauses (max 9)")
    q = re.findall(r'["“]([^"”]+)["”]', c); add(len(q) >= 1, 'FAIL', f'{len(q)} quoted lines (min 1, better 2: real quotes, or the question the viewer is asking; never invent words for a named person)')
    low = c.lower(); used = [t for t in TICS if re.search(r'(^|[.?!…] )' + re.escape(t.strip()), low)]; add(len(used) <= 1, 'WARN', f'stock phrases: {used or "none"} (max 1)')
    add(max(len(s.split()) for s in S) <= 34, 'WARN', f'longest sentence {max(len(s.split()) for s in S)} words (max 34)')
    f3 = first.lower().split()[:2]; same = [o for o, oc in others if sentences(oc)[0].lower().split()[:2] == f3]; add(not same, 'WARN', f'opens like {same}' if same else 'opening words not used by the last videos')
    lastw = set(re.findall(r'[a-z]{4,}', ' '.join(S[-2:]).lower())) & set(re.findall(r'[a-z]{4,}', two.lower())); add(bool(lastw), 'WARN', f'the end calls back to the hook ({", ".join(sorted(lastw)) or "no shared word"})')
    print(f'\n{slug}: {len(raw)} characters = ElevenLabs credits'); [print('  ', a, b) for a, b in out]
    return not any(a == 'FAIL' for a, _ in out), len(raw)


if __name__ == '__main__':
    slugs = [os.path.basename(a.rstrip('/\\')) for a in sys.argv[1:]] or sys.exit(__doc__); al = []
    for p in sorted(glob.glob(os.path.join(ROOT, 'projects', '*', 'script.txt')), key=os.path.getmtime)[-13:]:
        s = os.path.basename(os.path.dirname(p)); al.append((s, load(s)[1]))
    R = [check(s, [o for o in al if o[0] != s and o[1]]) for s in slugs]
    print(f'\n{sum(r[0] for r in R)}/{len(R)} pass, {sum(r[1] for r in R)} credits in total'); sys.exit(0 if all(r[0] for r in R) else 1)
