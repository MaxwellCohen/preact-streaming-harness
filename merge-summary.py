# merge-summary.py <summary.json> <part.json>: replace the part's trees in the summary, recompute totals
import json, os, sys
dst, part = sys.argv[1:3]
d = json.load(open(dst)); p = json.load(open(part))
assert d['n'] == p['n'] and d['seed'] == p['seed'], (dst, d['n'], p['n'], d['seed'], p['seed'])
d['scenarios'].update(p['scenarios'])
keys = ['runs', 'fails', 'glitchRuns', 'kept', 'total', 'recov', 'litter']
d['totals'] = {k: sum(s.get(k, 0) for s in d['scenarios'].values()) for k in keys}
json.dump(d, open(dst, 'w'), indent=1)
os.remove(part)
t = d['totals']; print(f"{dst}: {t['fails']}/{t['runs']} fail, kept {round(100*t['kept']/t['total'])}%  (merged {', '.join(p['scenarios'])})")
