# 国土数値情報（行政区域）を加工して、ガイド用の簡易地図（SVGパス）を作る。一度だけ実行して src/data/maps.json に保存。
import json, math, sys
SRC = sys.argv[1]  # japan-choropleth/data/geojson/by-prefecture
REG = {
  'okinawa': {'pref': '47', 'bbox': (127.62, 26.05, 128.36, 26.90), 'W': 560},
  'ishigaki': {'pref': '47', 'bbox': (124.05, 24.30, 124.36, 24.62), 'W': 150},
  'miyazaki': {'pref': '45', 'bbox': (130.68, 31.33, 131.92, 32.86), 'W': 520},
}
def ring_area(r): return abs(sum(r[i][0]*r[i-1][1]-r[i-1][0]*r[i][1] for i in range(len(r))))/2
out = {}
for key, c in REG.items():
  x0, y0, x1, y1 = c['bbox']; k = math.cos(math.radians((y0+y1)/2))
  sx = c['W']/((x1-x0)*k); H = (y1-y0)*sx
  P = lambda lon, lat: ((lon-x0)*k*sx, (y1-lat)*sx)
  d = json.load(open(f"{SRC}/{c['pref']}/municipalities.geojson"))
  feats = []
  for f in d['features']:
    g = f['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    parts = []
    for poly in polys:
      ring = poly[0]
      if not any(x0-.02 <= lo <= x1+.02 and y0-.02 <= la <= y1+.02 for lo, la in ring): continue
      pts = [P(lo, la) for lo, la in ring]; simp = [pts[0]]
      for p in pts[1:]:
        if math.dist(p, simp[-1]) >= 1.2: simp.append(p)
      if len(simp) < 4 or ring_area(simp) < 6: continue
      parts.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in simp) + 'Z')
    if parts: feats.append({'n': f['properties']['municipality'] or '', 'd': ''.join(parts)})
  out[key] = {'W': c['W'], 'H': round(H, 1), 'bbox': c['bbox'], 'k': k, 's': sx, 'f': feats}
  print(key, len(feats), sum(len(x['d']) for x in feats))
json.dump(out, open('src/data/maps.json', 'w'), ensure_ascii=False, separators=(',', ':'))
