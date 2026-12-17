# Small helper to update gauntlet/state.json.
# python3 tools/state.py status <piece> <status> [now-text]
# python3 tools/state.py round <piece> <ours|bar> <ours_png> <why> <gap>
# python3 tools/state.py metric <piece> <text>
# python3 tools/state.py log <text>
import json, os, sys, datetime
P = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'gauntlet', 'state.json')
s = json.load(open(P))
now = datetime.datetime.now().strftime('%H:%M')
cmd, *a = sys.argv[1:]
piece = lambda pid: next(p for p in s['pieces'] if p['id'] == pid)
if cmd == 'status':
    p = piece(a[0]); p['status'] = a[1]
    if len(a) > 2: p['now'] = a[2]
elif cmd == 'round':
    p = piece(a[0]); n = len(p.setdefault('rounds', [])) + 1
    p['rounds'].append({'n': n, 'winner': a[1], 'ours': a[2], 'why': a[3], 'gap': a[4]})
    p['status'] = 'won' if a[1] == 'ours' else 'lost'
    s['log'].append({'t': now, 'text': f"{p['name']}: round {n}, critic picked {'OURS' if a[1]=='ours' else 'the bar'} blind."})
elif cmd == 'metric':
    piece(a[0])['metric'] = a[1]
elif cmd == 'log':
    s['log'].append({'t': now, 'text': a[0]})
s['updated'] = now + ' (UTC)'
json.dump(s, open(P, 'w'), indent=1, ensure_ascii=False)
