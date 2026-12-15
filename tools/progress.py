# Builds the live progress page from gauntlet/state.json -> gauntlet/progress/ (index.html + img/).
# Usage: python3 tools/progress.py
import html, json, os, shutil, datetime
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = os.path.join(ROOT, 'gauntlet')
OUT = os.path.join(G, 'progress')
IMG = os.path.join(OUT, 'img')
state = json.load(open(os.path.join(G, 'state.json')))
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(IMG)

def thumb(src, name, h=520):
    p = os.path.join(G, src) if not os.path.isabs(src) else src
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGB')
    w = round(im.width * h / im.height)
    im = im.resize((w, h), Image.LANCZOS)
    im.save(os.path.join(IMG, name), 'JPEG', quality=80)
    return 'img/' + name

e = html.escape
pieces = state['pieces']
won = sum(1 for p in pieces if p.get('status') == 'won')
total = len(pieces)
rounds = sum(len(p.get('rounds', [])) for p in pieces)
STATUS = {
    'queued': ('Waiting', 'q'), 'building': ('Builder at work', 'b'), 'judging': ('Critic judging blind', 'j'),
    'lost': ('Bar wins, back to builder', 'l'), 'won': ('Ours wins blind', 'w'),
}

cards = []
for i, p in enumerate(pieces):
    bar = thumb(p['bar'], f"bar-{p['id']}.jpg") if p.get('bar') else None
    last = p['rounds'][-1] if p.get('rounds') else None
    ours = thumb(last['ours'], f"ours-{p['id']}.jpg") if last and last.get('ours') else None
    label, cls = STATUS.get(p.get('status', 'queued'), ('', 'q'))
    hist = ''.join(
        f'<li class="{"w" if r["winner"] == "ours" else "l"}" title="Round {r["n"]}: {e(r["winner"])} picked">{r["n"]}</li>'
        for r in p.get('rounds', []))
    metric = f'<p class="metric">{e(p["metric"])}</p>' if p.get('metric') else ''
    gap = f'<p class="gap"><b>Biggest gap now</b> {e(last["gap"])}</p>' if last and last.get('gap') else ''
    why = f'<p class="why"><b>Critic</b> {e(last["why"])}</p>' if last and last.get('why') else ''
    now = f'<p class="now">{e(p["now"])}</p>' if p.get('now') else ''
    imgs = ''
    if bar or ours:
        imgs = '<div class="pair">' + \
            (f'<figure><img src="{bar}" alt="Reference screenshot for {e(p["name"])}"><figcaption>Bar</figcaption></figure>' if bar else '') + \
            (f'<figure><img src="{ours}" alt="Our latest screenshot for {e(p["name"])}"><figcaption>Ours, round {last["n"]}</figcaption></figure>' if ours else
             '<figure class="empty"><div>First build in progress</div><figcaption>Ours</figcaption></figure>') + '</div>'
    cards.append(f'''
<article class="piece {cls}" id="p-{e(p['id'])}">
  <header><span class="n">{i + 1}</span><h2>{e(p['name'])}</h2><span class="pill {cls}">{label}</span></header>
  {imgs}
  <div class="txt">{now}{metric}{why}{gap}
  <ol class="hist" aria-label="Rounds">{hist or '<li class="none">No verdict yet</li>'}</ol></div>
</article>''')

log = ''.join(f'<li><time>{e(x["t"])}</time> {e(x["text"])}</li>' for x in reversed(state.get('log', [])[-40:]))
updated = state.get('updated', datetime.datetime.now().strftime('%H:%M'))
headline = (f'{won} of {total} pieces beat the bar' if won < total else f'All {total} pieces beat the bar')

page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>movie time · gauntlet progress</title>
<meta name="claude:search" content="Live progress board for building the movie time cinema app demo. Each piece of the app is shown next to its reference screenshot with the latest blind critic verdict, the biggest remaining gap and the round history. Dark cinema-style status board, like a build tracker or scoreboard.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter+Tight:wght@400;600;800&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:dark;--bg:#0c0b10;--p:#17151e;--line:#2c2838;--ink:#f4f1ea;--ink2:#b3adc2;--gold:#ffc23d;--red:#ff5d73;--green:#7fdc9f}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 'Inter Tight',system-ui,sans-serif;overflow-x:clip}}
.wrap{{max-width:1240px;margin:0 auto;padding:28px 20px 60px}}
.top{{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-end;justify-content:space-between;padding-bottom:22px;border-bottom:1px solid var(--line)}}
h1{{font:400 clamp(34px,5vw,52px)/1.05 Anton,Impact,sans-serif;margin:0;letter-spacing:.01em}}
.sub{{color:var(--ink2);margin:8px 0 0;max-width:62ch}}
.score{{display:flex;gap:6px}}.score i{{width:34px;height:34px;border-radius:8px;background:#2a2633}}.score i.w{{background:var(--gold)}}
.stats{{display:flex;gap:28px;margin-top:18px;color:var(--ink2);font-size:14px}}.stats b{{display:block;color:var(--ink);font-size:26px;font-weight:800}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,560px),1fr));gap:18px;margin-top:26px}}
.piece{{background:var(--p);border:1px solid var(--line);border-radius:16px;padding:16px}}
.piece.w{{border-color:var(--gold)}}
.piece header{{display:flex;align-items:center;gap:12px;flex-wrap:wrap}}
.piece h2{{font-size:20px;margin:0;flex:1}}
.n{{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#24212d;font-weight:800;font-size:14px}}
.pill{{font-size:13px;font-weight:600;padding:4px 10px;border-radius:99px;background:#24212d;color:var(--ink2)}}
.pill.b,.pill.j{{color:var(--ink);background:#2f2a40}}.pill.j::before,.pill.b::before{{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--gold);margin-right:7px;animation:p 1.2s infinite}}
.pill.l{{background:#3a1d24;color:#ffb3bf}}.pill.w{{background:var(--gold);color:#1a1203}}
@keyframes p{{50%{{opacity:.2}}}}
@media (prefers-reduced-motion:reduce){{.pill::before{{animation:none!important}}}}
.pair{{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}}
figure{{margin:0;background:#0a090d;border-radius:10px;overflow:hidden;display:flex;flex-direction:column}}
figure img{{width:100%;height:300px;object-fit:contain;background:#000}}
figure.empty div{{height:300px;display:grid;place-items:center;color:var(--ink2);font-size:14px}}
figcaption{{font-size:13px;color:var(--ink2);padding:6px 10px}}
.txt p{{margin:6px 0;font-size:15px}}.txt b{{color:var(--gold);font-weight:600;margin-right:6px}}
.now{{color:var(--ink)}}.metric{{font-variant-numeric:tabular-nums;color:var(--green)}}
.hist{{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:12px 0 0}}
.hist li{{width:28px;height:28px;border-radius:6px;display:grid;place-items:center;font-size:12px;font-weight:800}}
.hist li.l{{background:#3a1d24;color:#ffb3bf}}.hist li.w{{background:var(--gold);color:#1a1203}}.hist li.none{{width:auto;padding:0 10px;color:var(--ink2);background:#1f1c27;font-weight:400}}
.log{{margin-top:34px}}.log h2{{font-size:20px}}.log ol{{list-style:none;padding:0;margin:0;border-left:2px solid var(--line)}}
.log li{{padding:6px 0 6px 16px;font-size:15px}}.log time{{color:var(--ink2);font-variant-numeric:tabular-nums;margin-right:10px}}
.how{{margin-top:30px;color:var(--ink2);font-size:14px;max-width:80ch}}
@media(max-width:600px){{figure img,figure.empty div{{height:220px}}}}
</style></head><body><div class="wrap">
<section class="top"><div><h1>{headline}</h1>
<p class="sub">Each piece of movie time loops builder → blind critic until the critic picks ours over the reference screenshot. Last update {e(updated)}.</p>
<div class="stats"><span><b>{won}/{total}</b>pieces won</span><span><b>{rounds}</b>blind verdicts</span><span><b>{sum(1 for p in pieces if p.get('status') in ('building','judging'))}</b>agents busy</span></div></div>
<div class="score" aria-label="{won} of {total} won">{''.join('<i class="w"></i>' if p.get('status') == 'won' else '<i></i>' for p in pieces)}</div></section>
<div class="grid">{''.join(cards)}</div>
<section class="log"><h2>Latest events</h2><ol>{log}</ol></section>
<p class="how">How a verdict works: our screen is captured from the running app, framed like the reference, and both images get the same softening. They are shown as A and B in random order. A separate critic with fresh context picks the better one before it learns which side was ours. Photo quality of the reference does not count. Speed is measured, not judged: seat switch under 1 second and 60 fps in headless Chromium with software WebGL.</p>
</div></body></html>'''
open(os.path.join(OUT, 'index.html'), 'w').write(page)
print(json.dumps({'out': OUT, 'files': sorted(os.listdir(IMG))}))
