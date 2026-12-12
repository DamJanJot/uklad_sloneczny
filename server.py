"""Local solar system viewer. Python 3 standard library only."""
import datetime as dt
import json
import math
import re
import threading
import urllib.parse
import urllib.request
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / '.cache'
CACHE.mkdir(exist_ok=True)
LOCK = threading.Lock()
PLANETS = [(199,'Merkury'),(299,'Wenus'),(399,'Ziemia'),(499,'Mars'),
           (599,'Jowisz'),(699,'Saturn'),(799,'Uran'),(899,'Neptun')]

def ephemeris(day, timeline=False):
    date = dt.date.fromisoformat(day)
    if not 1900 <= date.year <= 2149:
        raise ValueError('Wybierz rok od 1900 do 2149.')
    if timeline:
        # A full year plus a year on each side for scrubbing across New Year.
        first = dt.date(max(1900,date.year-1),1,1)
        last = dt.date(min(2150,date.year+2),1,1)
        start, stop, step = f'{first} 00:00', f'{last} 00:00', '12 h'
        count = (last-first).days*2 + 1
        file = CACHE / f'timeline-{date.year}.json'
    else:
        start, stop, step = f'{day} 00:00', f'{day} 23:00', '1 h'
        count = 24
        file = CACHE / (day + '.json')
    with LOCK:
        if file.exists():
            return json.loads(file.read_text(encoding='utf-8'))
        planets = []
        for code, name in PLANETS:
            params = {'format':'json', 'COMMAND':f"'{code}'", 'CENTER':"'500@10'",
                'EPHEM_TYPE':"'VECTORS'", 'START_TIME':f"'{start}'",
                'STOP_TIME':f"'{stop}'", 'STEP_SIZE':f"'{step}'",
                'OUT_UNITS':"'AU-D'", 'VEC_TABLE':"'2'", 'CSV_FORMAT':"'YES'",
                'VEC_CORR':"'NONE'", 'REF_PLANE':"'ECLIPTIC'", 'TIME_TYPE':"'UT'"}
            url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(params)
            with urllib.request.urlopen(url, timeout=30) as response:
                result = json.load(response)
            raw = result.get('result', '')
            if '$$SOE' not in raw or '$$EOE' not in raw:
                raise RuntimeError('JPL nie zwróciło kompletnych efemeryd. Spróbuj ponownie.')
            rows = []
            for line in raw.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
                cols = line.split(',')
                row = [float(cols[0])] + [float(x) for x in cols[2:8]]
                if len(row) != 7 or not all(math.isfinite(x) for x in row):
                    raise RuntimeError('Nieprawidłowe dane JPL.')
                rows.append(row)
            if timeline:
                origin = (first-dt.date(1970,1,1)).days+2440587.5
                if any(abs(row[0]-origin-i/2)>1e-6 for i,row in enumerate(rows)):
                    raise RuntimeError('Nieciągły zakres efemeryd.')
            if len(rows) != count:
                raise RuntimeError('Niekompletne dane godzinowe JPL.')
            provenance = [x.strip() for x in raw.splitlines()
                          if x.startswith(('Target body name:', 'Center body name:','Reference frame :'))]
            planets.append({'id':code,'name':name,'rows':rows,'provenance':provenance})
        data = {'date':day, 'source':'NASA/JPL Horizons', 'frame':'Ecliptic J2000',
                'center':'Sun (10)', 'timeScale':'UTC (UT for modern dates)',
                'units':'AU, AU/day', 'fetchedAt':dt.datetime.now(dt.timezone.utc).isoformat(),
                'planets':planets}
        if timeline:
            data.update(date=str(first),stepHours=12)
        tmp = file.with_suffix('.tmp')
        tmp.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        tmp.replace(file)
        return data


STATIC = {
    '/src/style.css': 'text/css',
    '/dane/horizons.js': 'text/javascript',
    **{f'/src/{name}.js': 'text/javascript' for name in ('app','planets','timeline','view')},
}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        if url.path == '/api/timeline':
            day = urllib.parse.parse_qs(url.query).get('date', [''])[0]
            try:
                if not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', day):
                    raise ValueError('Nieprawidłowa data.')
                payload = ephemeris(day, timeline=True)
            except ValueError:
                return self.send_error(400)
            except (RuntimeError, OSError, IndexError):
                return self.send_error(502)
            self.reply(json.dumps(payload).encode(), 'application/json')
        elif url.path in ('/', '/index.html'):
            page = (ROOT / 'index.html').read_text(encoding='utf-8')
            page = page.replace('</head>', '<script>window.ORBITA_API=true</script></head>')
            self.reply(page.encode(), 'text/html')
        elif url.path in STATIC:
            self.reply((ROOT / url.path[1:]).read_bytes(), STATIC[url.path])
        else:
            self.send_error(404)

    def reply(self, body, mime):
        self.send_response(200)
        self.send_header('Content-Type', mime+'; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8765), Handler) as server:
        print('Orbita: http://127.0.0.1:8765/  (Ctrl+C kończy pracę)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
