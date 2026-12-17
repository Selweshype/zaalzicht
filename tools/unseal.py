# Reveals which side was ours, but only after the critic has committed a blind verdict.
# Usage: python3 tools/unseal.py <round_dir>
import json, os, sys
d = sys.argv[1]
v = os.path.join(d, 'verdict.json')
if not os.path.exists(v):
    sys.exit('Refused: write your blind verdict to verdict.json first, e.g. {"winner": "A", "why": "..."}')
verdict = json.load(open(v))
key = json.load(open(os.path.join(d, '.key.json')))
w = str(verdict.get('winner', '')).strip().upper()
if w not in ('A', 'B'):
    sys.exit('Refused: verdict.json needs "winner": "A" or "B"')
res = {'blind_winner': w, 'ours_was': key['ours'], 'ours_won': w == key['ours']}
json.dump(res, open(os.path.join(d, 'result.json'), 'w'))
print(json.dumps(res))
