"""print word@frame for a project: python tools/wf.py <slug>"""
import json, sys
w = json.load(open(f'projects/{sys.argv[1]}/work/words.json', encoding='utf-8'))
print(' '.join(f"{x['w']}@{round(x['s']*30)}" for x in w))
