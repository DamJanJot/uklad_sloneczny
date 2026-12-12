"""Rebuild the local datasets from JPL Horizons. Requires network access."""
import base64
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from server import PLANETS, CACHE, ephemeris
import datetime as dt, json, math, struct, urllib.parse, urllib.request
first=dt.date(1900,1,1)
end=dt.date(2150,1,1)
step=3
count=math.ceil((end-first).days/step)+1
last=first+dt.timedelta(days=(count-1)*step)
origin=(first-dt.date(1970,1,1)).days+2440587.5
def download(code,start,stop):
    params={'format':'json','COMMAND':f"'{code}'",'CENTER':"'500@10'",'EPHEM_TYPE':"'VECTORS'",
            'START_TIME':f"'{start} 00:00'",'STOP_TIME':f"'{stop} 00:00'",'STEP_SIZE':f"'{step} d'",
            'OUT_UNITS':"'AU-D'",'VEC_TABLE':"'2'",'CSV_FORMAT':"'YES'",'VEC_CORR':"'NONE'",
            'REF_PLANE':"'ECLIPTIC'",'TIME_TYPE':"'UT'"}
    url='https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(params)
    with urllib.request.urlopen(url,timeout=60) as response:
        obj=json.load(response)
    raw=obj.get('result','')
    if '$$SOE' not in raw or '$$EOE' not in raw:
        raise ValueError(obj.get('error',raw[-400:]))
    print(next(l for l in raw.splitlines() if l.startswith('Target body name:')))
    return [list(map(float,[c[0],*c[2:8]])) for line in raw.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines() if (c:=line.split(','))]
if __name__=='__main__':
    print(first,last,count)
    parts=[]
    for code,name in PLANETS:
        path=CACHE/f'{code}-{first}-{last}-{step}.dat'
        if not path.exists():
            rows=download(code,first,last)
            assert len(rows)==count, len(rows)
            out=bytearray()
            for i,row in enumerate(rows):
                assert abs(row[0]-origin-i*step)<1e-6 and len(row)==7 and all(map(math.isfinite,row))
                out.extend(struct.pack('<6d',*row[1:]))
            path.write_bytes(out)
        assert path.stat().st_size==count*48
        parts.append(path.read_bytes())
    block=struct.pack('<3d',origin,step,count)+b''.join(parts)
    encoded=base64.b64encode(block).decode('ascii')
    fine=json.dumps(ephemeris('2026-01-01',timeline=True), ensure_ascii=False)
    target=ROOT/'dane'/'horizons.js'
    tmp=target.with_suffix('.tmp')
    tmp.write_text(f'window.ORBITA_BASE64="{encoded}";\nwindow.ORBITA_FINE={fine};\n', encoding='utf-8')
    tmp.replace(target)
    print(target)
