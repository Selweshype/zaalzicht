#!/usr/bin/env python3
"""Collect the films now playing in the Netherlands, with posters, from the official TMDB API.

Writes src/data/echt/films.json and src/data/echt/img/*.jpg. That folder is not in git: the pictures belong to others.
Key: a TMDB "API Read Access Token", either added to requests by the environment's network secret for
api.themoviedb.org, or in the variable TMDB_TOKEN when you run this on your own computer.
TMDB is free for non-commercial use, with credit (the app shows it).
"""
import io, json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

API = os.environ.get('TMDB_API', 'https://api.themoviedb.org/3')
IMG = os.environ.get('TMDB_IMG', 'https://image.tmdb.org/t/p')
OUT = Path(__file__).resolve().parent.parent / 'src/data/echt'
COUNT = 18
AGES = {'AL', '6', '9', '12', '14', '16', '18'}


def get(url):
    head = {'Accept': 'application/json', 'User-Agent': 'movie-time-test/1.0'}
    if os.environ.get('TMDB_TOKEN') and url.startswith(API):
        head['Authorization'] = 'Bearer ' + os.environ['TMDB_TOKEN']
    with urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=30) as r:
        return r.read()


def api(path, **q):
    return json.loads(get(f'{API}{path}?{urllib.parse.urlencode(q)}'))


def slug(title, ident):
    t = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode().lower()
    return (re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:40] or 'film') + f'-{ident}'


def short(t, n=130):
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0].rstrip(' ,.;:') + '…'


def palette(im):
    """Dominant dark, support and accent colour of the poster."""
    q = im.convert('RGB').resize((60, 90)).quantize(10)
    p, cols = q.getpalette(), sorted(q.getcolors(), reverse=True)
    rgb = [tuple(p[i * 3:i * 3 + 3]) for _, i in cols]
    vivid = max(rgb, key=lambda c: (max(c) - min(c)) * 1.0 + max(c) * 0.2)
    dark = min(rgb[:5], key=sum)
    support = next((c for c in rgb if c not in (vivid, dark)), dark)
    return ['#%02x%02x%02x' % c for c in (dark, support, vivid)]


def film(row):
    d = api(f"/movie/{row['id']}", language='nl-NL', append_to_response='credits,release_dates,translations')
    if not (d.get('poster_path') and d.get('backdrop_path') and d.get('runtime')):
        return None
    # no Dutch text, or a title in another script: take the English one
    en = next((t['data'] for t in d['translations']['translations'] if t['iso_639_1'] == 'en'), {})
    if en.get('title') and not re.search(r'[A-Za-z]', d['title']):
        d['title'] = en['title']
    fid = slug(d['title'], d['id'])
    poster = Image.open(io.BytesIO(get(f"{IMG}/w500{d['poster_path']}"))).convert('RGB')
    still = Image.open(io.BytesIO(get(f"{IMG}/w1280{d['backdrop_path']}"))).convert('RGB')
    poster.save(OUT / 'img' / f'{fid}-poster.jpg', quality=88)
    still.save(OUT / 'img' / f'{fid}-still.jpg', quality=86)
    # the part of the picture that the 2.39:1 screen shows, in 12 x 5 colours
    h = round(still.width * 857 / 2048)
    top = round((still.height - h) * 0.4)
    small = still.crop((0, top, still.width, top + h)).resize((12, 5), Image.BOX).tobytes()
    nl = next((r['release_dates'] for r in d['release_dates']['results'] if r['iso_3166_1'] == 'NL'), [])
    age = next((x['certification'] for x in nl if x['certification'] in AGES), '')
    lang = next((l.get('name') or l.get('english_name') for l in d.get('spoken_languages', []) if l['iso_639_1'] == d['original_language']), d['original_language'])
    text = (d.get('overview') or en.get('overview') or '').strip()
    first = re.split(r'(?<=[.!?])(?<!\.\.\.)\s', text)[0] if text else ''
    return {
        'id': fid, 'title': d['title'], 'tagline': short(d.get('tagline') or en.get('tagline') or first), 'synopsis': text,
        'genres': [g['name'] for g in d['genres']][:3] or ['Film'], 'minutes': d['runtime'], 'rating': age,
        'language': 'Nederlands gesproken' if d['original_language'] == 'nl' else f'Originele taal: {lang}',
        'director': ', '.join(c['name'] for c in d['credits']['crew'] if c['job'] == 'Director'),
        'cast': [c['name'] for c in d['credits']['cast'][:5]],
        'year': int((d.get('release_date') or '0')[:4]), 'score': round(d.get('vote_average') or 0, 1),
        'palette': palette(poster), 'motif': '', 'poster': f'{fid}-poster.jpg', 'still': f'{fid}-still.jpg', 'stillPreview': small.hex(),
    }


def main():
    try:
        rows = [r for page in (1, 2) for r in api('/movie/now_playing', language='nl-NL', region='NL', page=page)['results']]
    except urllib.error.HTTPError as e:
        sys.exit(f'TMDB zegt nee (HTTP {e.code}). ' + ('De sleutel ontbreekt of klopt niet.' if e.code in (401, 403) else ''))
    (OUT / 'img').mkdir(parents=True, exist_ok=True)
    seen, unique = set(), []
    for r in rows:
        if r['id'] not in seen and not r.get('adult'):
            seen.add(r['id']); unique.append(r)
    with ThreadPoolExecutor(4) as pool:
        films = [f for f in pool.map(film, unique[:COUNT + 8]) if f][:COUNT]
    keep = {n for f in films for n in (f['poster'], f['still'])}
    for p in (OUT / 'img').glob('*.jpg'):
        if p.name not in keep:
            p.unlink()
    (OUT / 'films.json').write_text(json.dumps(films, ensure_ascii=False, indent=1), encoding='utf8')
    print(f'{len(films)} films:', ', '.join(f['title'] for f in films))


if __name__ == '__main__':
    main()
