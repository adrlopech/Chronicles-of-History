"""Read the captions back against the script: python tools/check_captions.py projects/<slug>
Prints every place where captions.ass differs from script.txt (numbers written as digits are fine; names and missing words are not)."""
import sys, os, re, difflib
P = sys.argv[1]
norm = lambda t: re.findall(r"[a-z0-9']+", t.lower().replace('-', ' '))
sc = norm(re.sub(r'\[[^\]]*\]', '', open(os.path.join(P, 'script.txt'), encoding='utf-8').read()))
ass = norm(' '.join(re.sub(r'\{[^}]*\}', '', l.split(',', 9)[-1]) for l in open(os.path.join(P, 'captions.ass'), encoding='utf-8') if l.startswith('Dialogue')))
diff = [(' '.join(sc[a:b]), ' '.join(ass[c:d])) for op, a, b, c, d in difflib.SequenceMatcher(None, sc, ass, autojunk=False).get_opcodes() if op != 'equal']
numeric = lambda a, b: bool(re.fullmatch(r'[\d\s]+', b.replace(' ', ''))) and not re.search(r'\d', a)
real = [d for d in diff if not numeric(*d)]
print(f'captions vs script: {len(sc)} script words, {len(ass)} caption words, {len(diff) - len(real)} number spellings')
for a, b in real: print(f'   script "{a}"  ->  captions "{b}"')
if not real: print('   word for word OK')
