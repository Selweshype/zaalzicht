#!/usr/bin/env python3
"""Collect films with posters from the official TMDB API, and the real week for Amsterdam when it is there.

Step 1 is tools/real_times.py (showtimes). With its answers on disk this script takes the films with the most
showings in Amsterdam and also writes src/data/echt/week.json. Without them it takes the films now playing in the
Netherlands, and the app shows example times.

Writes src/data/echt/films.json and src/data/echt/img/*.jpg. That folder is not in git: the pictures belong to others.
Key: a TMDB "API Read Access Token", either added to requests by the environment's network secret for
api.themoviedb.org, or in the variable TMDB_TOKEN when you run this on your own computer.
TMDB is free for non-commercial use, with credit (the app shows it).
"""
import datetime as dt, io, json, math, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

API = os.environ.get('TMDB_API', 'https://api.themoviedb.org/3')
IMG = os.environ.get('TMDB_IMG', 'https://image.tmdb.org/t/p')
OUT = Path(__file__).resolve().parent.parent / 'src/data/echt'
COUNT = 18        # films without real showtimes
COUNT_WEEK = 60   # films with real showtimes: about 94% of all showings in Amsterdam
CS = (52.3791, 4.9003)  # Amsterdam Centraal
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


LANG = {'eng': 'Engels', 'nld': 'Nederlands', 'fra': 'Frans', 'deu': 'Duits', 'rus': 'Russisch', 'swe': 'Zweeds', 'nor': 'Noors', 'dan': 'Deens',
        'hin': 'Hindi', 'tur': 'Turks', 'spa': 'Spaans', 'ita': 'Italiaans', 'ron': 'Roemeens', 'jpn': 'Japans', 'kor': 'Koreaans', 'zho': 'Chinees',
        'por': 'Portugees', 'pol': 'Pools', 'ara': 'Arabisch', 'fas': 'Perzisch', 'tam': 'Tamil', 'tel': 'Telugu', 'mal': 'Malayalam', 'ukr': 'Oekraïens'}


def raw(name):
    return [r for f in sorted((OUT / 'raw').glob(f'{name}-*.json')) for r in json.loads(f.read_text())['data']]


def week():
    """The raw showtimes, or None: (cinemas by id, showtimes, tmdb id by film id, update time)."""
    times = raw('times')
    if not times:
        return None
    cinemas = {c['id']: c for c in raw('cinemas') if ', Amsterdam' in (c.get('address') or '')}
    tmdb = {f['id']: f['tmdb_id'] for f in raw('films') if f.get('tmdb_id')}
    meta = json.loads((OUT / 'raw/times-000.json').read_text())['meta']
    return cinemas, [t for t in times if t['cinema_id'] in cinemas and tmdb.get(t['film_ids'][0])], tmdb, meta['data_as_of']['NL']


def write_week(films, data):
    cinemas, times, tmdb, updated = data
    where = {int(f['id'].rsplit('-', 1)[1]): i for i, f in enumerate(films)}
    names, halls, shows = [], [], []
    for c in cinemas.values():
        chain = 'Pathé' if c['chain'].startswith('pathe') else 'Vue' if c['chain'].startswith('vue') else ''
        name = c['name'].replace('Koninklijk Theater ', '')
        dx, dy = (c['longitude'] - CS[1]) * 111.32 * math.cos(math.radians(CS[0])), (c['latitude'] - CS[0]) * 110.57
        names.append({'id': f"c{c['id']}", 'name': f'{chain} {name}'.strip(), 'chain': chain, 'address': c['address'].split(',')[0], 'km': round(math.hypot(dx, dy), 1)})
    order = {c: i for i, c in enumerate(cinemas)}
    for t in sorted(times, key=lambda t: (t['starts_at'], t['id'])):
        film = where.get(tmdb[t['film_ids'][0]])
        if film is None:
            continue
        hall = [order[t['cinema_id']], (t['auditorium'] or '').replace('SILO - ', '')]
        if hall not in halls:
            halls.append(hall)
        spoken, subs = t['audio_languages'] or [], t['subtitle_languages'] or []
        words = '/'.join(LANG.get(x, x) for x in spoken[:2])
        if subs:
            words += (', ' if words else '') + '/'.join('NL' if x == 'nld' else LANG.get(x, x) for x in subs) + ' ondertiteld'
        elif words:
            words += ' gesproken'
        link = t['booking_link'] or ''
        shows.append([film, halls.index(hall), t['starts_at'][:10], t['starts_at'][11:16], 'NL' if 'nld' in spoken else 'OV', words, 1 if t['sold_out'] else 0, link if link.startswith('https://') else ''])
    local = dt.datetime.fromisoformat(updated.replace('Z', '+00:00')).astimezone(__import__('zoneinfo').ZoneInfo('Europe/Amsterdam'))
    (OUT / 'week.json').write_text(json.dumps({'updated': local.strftime('%Y-%m-%dT%H:%M'), 'day': (OUT / 'raw/day.txt').read_text(), 'cinemas': names, 'halls': halls, 'shows': shows}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(f'{len(names)} bioscopen, {len(halls)} zalen, {len(shows)} van de {len(times)} voorstellingen')


def main():
    data = week()
    if data and '--week' in sys.argv:  # only the times again, with the films that are already here
        return write_week(json.loads((OUT / 'films.json').read_text()), data)
    count = COUNT_WEEK if data else COUNT
    try:
        if data:
            most = {}
            for t in data[1]:
                k = data[2][t['film_ids'][0]]
                most[k] = most.get(k, 0) + 1
            rows = [{'id': k} for k, _ in sorted(most.items(), key=lambda x: -x[1])]
        else:
            rows = [r for page in (1, 2) for r in api('/movie/now_playing', language='nl-NL', region='NL', page=page)['results']]
    except urllib.error.HTTPError as e:
        sys.exit(f'TMDB zegt nee (HTTP {e.code}). ' + ('De sleutel ontbreekt of klopt niet.' if e.code in (401, 403) else ''))
    (OUT / 'img').mkdir(parents=True, exist_ok=True)
    seen, unique = set(), []
    for r in rows:
        if r['id'] not in seen and not r.get('adult'):
            seen.add(r['id']); unique.append(r)
    with ThreadPoolExecutor(4) as pool:
        films = [f for f in pool.map(film, unique[:count + 12]) if f][:count]
    keep = {n for f in films for n in (f['poster'], f['still'])}
    for p in (OUT / 'img').glob('*.jpg'):
        if p.name not in keep:
            p.unlink()
    (OUT / 'films.json').write_text(json.dumps(films, ensure_ascii=False, indent=1), encoding='utf8')
    (OUT / 'week.json').unlink(missing_ok=True)
    print(f'{len(films)} films:', ', '.join(f['title'] for f in films))
    if data:
        write_week(films, data)


if __name__ == '__main__':
    main()
