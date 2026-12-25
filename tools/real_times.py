#!/usr/bin/env python3
"""Collect one week of real Amsterdam showtimes from the official Showtimes API (showtimes-api.com).

Step 1 of 2: writes the raw answers to src/data/echt/raw/ (not in git). Step 2 is tools/real_films.py.
Key: added by the environment's network secret for api.showtimes-api.com, or in the variable SHOWTIMES_TOKEN.
The Free plan is for personal, non-commercial use: 1 request a second, 200 a week. One week of Amsterdam takes
about 90 requests, so run this at most twice a week. Pages that are already on disk are not asked for again.
"""
import datetime as dt, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = os.environ.get('SHOWTIMES_API', 'https://api.showtimes-api.com/v5')
RAW = Path(__file__).resolve().parent.parent / 'src/data/echt/raw'
AREA = {'latitude': 52.3545, 'longitude': 4.9, 'radius_km': 7}
DAYS, KEEP_FREE = 7, 10
left = None


def get(path, **q):
    global left
    if left is not None and left <= KEEP_FREE:
        sys.exit(f'Gestopt: nog {left} aanvragen over deze week.')
    head = {'Accept': 'application/json', 'User-Agent': 'movie-time-test/1.0'}
    if os.environ.get('SHOWTIMES_TOKEN'):
        head['Authorization'] = 'Bearer ' + os.environ['SHOWTIMES_TOKEN']
    time.sleep(1.05)  # the free plan allows one request a second
    try:
        with urllib.request.urlopen(urllib.request.Request(f'{API}{path}?{urllib.parse.urlencode(q)}', headers=head), timeout=40) as r:
            left = int(r.headers.get('X-RateLimit-Remaining') or 999)
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f'Showtimes API zegt nee (HTTP {e.code}): {e.read()[:300].decode(errors="replace")}')


def pages(name, path, **q):
    """All pages of a list; each page is saved, so a stopped run goes on where it was."""
    rows, cursor, n = [], None, 0
    while True:
        file = RAW / f'{name}-{n:03}.json'
        if file.exists():
            d = json.loads(file.read_text())
        else:
            d = get(path, per_page=50, **q, **({'cursor': cursor} if cursor else {}))
            file.write_text(json.dumps(d))
        rows += d['data']
        cursor, n = d['meta']['next_cursor'], n + 1
        if not cursor:
            return rows, d['meta']


def main():
    day = dt.date.today()
    RAW.mkdir(parents=True, exist_ok=True)
    stamp = RAW / 'day.txt'
    if not stamp.exists() or stamp.read_text() != day.isoformat():
        for f in RAW.glob('*.json'):
            f.unlink()
        stamp.write_text(day.isoformat())
    cinemas, _ = pages('cinemas', '/cinemas', **AREA)
    here = [c for c in cinemas if ', Amsterdam' in (c.get('address') or '') and not c.get('closed')]
    times, meta = pages('times', '/showtimes', **AREA, **{'from': day.isoformat(), 'to': (day + dt.timedelta(DAYS)).isoformat()})
    films, _ = pages('films', '/films', country='NL')
    ids = {c['id'] for c in here}
    print(f"{len(here)} bioscopen, {sum(t['cinema_id'] in ids for t in times)} voorstellingen, {len(films)} films in Nederland, bijgewerkt {meta['data_as_of'].get('NL')}, nog {left} aanvragen over")


if __name__ == '__main__':
    main()
