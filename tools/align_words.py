"""Give every caption word the spelling of the script, keeping the measured times:  python tools/align_words.py <project folder>
Whisper writes "gogan" for Gauguin and "99 9" for ninety-nine point nine; the script is the truth for the text, the voice for the time.
Rewrites work/words.json (the original stays in work/words_heard.json). make_video.py timing runs it."""
import difflib, json, os, re, shutil, sys
P = sys.argv[1]; J = os.path.join(P, 'work', 'words.json'); H = os.path.join(P, 'work', 'words_heard.json')
shutil.copy(J, H); w = json.load(open(H, encoding='utf-8'))
S = re.sub(r'\[[^\]]*\]', ' ', open(os.path.join(P, 'script.txt'), encoding='utf-8').read()).split()
n = lambda x: re.sub(r'[^a-z0-9]', '', x.lower().replace('ö', 'o'))
A, B = [n(x) for x in S], [n(x['w']) for x in w]; out = []; odd = []
for op, i, j, k, l in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
    if op == 'equal' or (op == 'replace' and j - i == l - k): out += [{'w': S[i + q], 's': w[k + q]['s'], 'e': w[k + q]['e']} for q in range(j - i)]
    elif op == 'insert': odd.append(('heard, not in the script', ' '.join(x['w'] for x in w[k:l]), round(w[k]['s'], 2)))
    else:
        s0 = w[k]['s'] if l > k else (out[-1]['e'] if out else 0); e0 = w[l - 1]['e'] if l > k else (w[k]['s'] if k < len(w) else s0 + 0.2)
        if l == k: odd.append(('in the script, not heard', ' '.join(S[i:j]), round(s0, 2)))
        L = [len(a) + 1 for a in A[i:j]]; T = sum(L); c = 0
        for q in range(j - i): out.append({'w': S[i + q], 's': round(s0 + (e0 - s0) * c / T, 3), 'e': round(s0 + (e0 - s0) * (c + L[q]) / T, 3)}); c += L[q]
    if op != 'equal': print(f"  script '{' '.join(S[i:j])}'  <-  heard '{' '.join(x['w'] for x in w[k:l])}'")
json.dump(out, open(J, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for o in odd: print('  LISTEN:', *o)
