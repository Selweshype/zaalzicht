# Blind pair: puts our capture and the bar crop side by side as A/B in random order, labels stripped.
# Both get the same treatment (same size, same mild softening and JPEG pass) so capture quality is not a tell.
# Usage: python3 tools/pair.py <bar.png> <ours.png> <round_dir>
# Writes <round_dir>/pair.png (A left, B right) and <round_dir>/.key.json (sealed: read only via unseal.py).
import json, os, secrets, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import io

bar_p, ours_p, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
bar = Image.open(bar_p).convert('RGB')
ours = Image.open(ours_p).convert('RGB')
H = 1000
def norm(im):
    w = round(im.width * H / im.height)
    im = im.resize((w, H), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    buf = io.BytesIO(); im.save(buf, 'JPEG', quality=72); buf.seek(0)
    return Image.open(buf).convert('RGB')
# match our aspect to the bar exactly (centre crop), then normalise both
ba = bar.width / bar.height
if ours.width / ours.height > ba:
    nw = round(ours.height * ba); x0 = (ours.width - nw) // 2; ours = ours.crop((x0, 0, x0 + nw, ours.height))
else:
    nh = round(ours.width / ba); y0 = (ours.height - nh) // 2; ours = ours.crop((0, y0, ours.width, y0 + nh))
bar, ours = norm(bar), norm(ours)
ours_is_a = secrets.randbelow(2) == 0
A, B = (ours, bar) if ours_is_a else (bar, ours)
gap, top = 40, 70
W = A.width + B.width + gap * 3
canvas = Image.new('RGB', (W, H + top + gap), (128, 128, 128))
d = ImageDraw.Draw(canvas)
try:
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 48)
except Exception:
    f = ImageFont.load_default()
canvas.paste(A, (gap, top)); canvas.paste(B, (gap * 2 + A.width, top))
d.text((gap + A.width // 2 - 15, 10), 'A', fill=(0, 0, 0), font=f)
d.text((gap * 2 + A.width + B.width // 2 - 15, 10), 'B', fill=(0, 0, 0), font=f)
canvas.save(os.path.join(out, 'pair.png'))
A.save(os.path.join(out, 'A.png')); B.save(os.path.join(out, 'B.png'))
json.dump({'ours': 'A' if ours_is_a else 'B'}, open(os.path.join(out, '.key.json'), 'w'))
print(json.dumps({'pair': os.path.join(out, 'pair.png')}))
