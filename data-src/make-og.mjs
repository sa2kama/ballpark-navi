// OGP画像（1200x630）を作る。node data-src/make-og.mjs （sharpが必要。ビルド時には実行しない）
import fs from 'fs';
import sharp from 'sharp';
const D = JSON.parse(fs.readFileSync('src/data/stadiums.json'));
const M = JSON.parse(fs.readFileSync('src/data/maps.json'));
const G = JSON.parse(fs.readFileSync('src/data/venue-geo.json'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const F = "font-family='Noto Sans CJK JP'";
const wrap = (t, n) => { const r = []; let s = ''; for (const c of t) { s += c; if (s.length >= n) { r.push(s); s = ''; } } if (s) r.push(s); return r; };
const base = (inner) => `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630'>
<rect width='1200' height='630' fill='#145a3c'/>
<rect x='0' y='560' width='1200' height='70' fill='#0f3a28'/>
<text x='60' y='607' ${F} font-size='30' font-weight='900' fill='#fff'>球場遠征ナビ</text>
<text x='1140' y='607' ${F} font-size='22' fill='#cfe3d7' text-anchor='end'>球場への行き方と、近くの宿</text>
${inner}</svg>`;
const title = (lines, y0, size) => lines.map((l, i) => `<text x='60' y='${y0 + i * size * 1.25}' ${F} font-size='${size}' font-weight='900' fill='#fff'>${esc(l)}</text>`).join('');
const tag = (t, y = 110) => `<rect x='60' y='${y - 36}' rx='22' width='${t.length * 26 + 40}' height='48' fill='#b98a5a'/><text x='80' y='${y - 3}' ${F} font-size='26' font-weight='900' fill='#1a120a'>${esc(t)}</text>`;
function mapSvg(region, slugs, x, y, w) {
  const m = M[region]; const s = w / m.W; const h = m.H * s;
  const pins = slugs.filter((k) => G[k]).map((k) => { const [la, lo] = G[k]; const px = (lo - m.bbox[0]) * m.k * m.s * s, py = (m.bbox[3] - la) * m.s * s; return `<circle cx='${px}' cy='${py}' r='10' fill='#c8321f' stroke='#fff' stroke-width='3'/>`; }).join('');
  const cid = 'c' + region + Math.round(w); return { svg: `<g transform='translate(${x},${y})'><clipPath id='${cid}'><rect width='${w}' height='${h}' rx='20'/></clipPath><rect width='${w}' height='${h}' rx='20' fill='#dcebf2'/><g clip-path='url(#${cid})'><g transform='scale(${s})'>${m.f.map((f) => `<path d='${f.d}' fill='#e9e4d6' stroke='#b9b09a' stroke-width='${0.8 / s}'/>`).join('')}</g></g>${pins}</g>`, h };
}
async function out(name, svg) { await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`public/og/${name}.png`); }

await out('default', base(title(['プロ野球の遠征ホテルと', '球場への行き方'], 250, 72) + `<text x='60' y='420' ${F} font-size='32' fill='#cfe3d7'>一軍・二軍・地方開催・春季キャンプ 77球場</text><text x='60' y='470' ${F} font-size='32' fill='#cfe3d7'>近くの宿・終電・駐車場・レンタカー</text>`));
const camp = (pref) => D.filter((s) => s.kind === '春季キャンプ' && s.city.startsWith(pref)).map((s) => s.slug);
{ const mp = mapSvg('okinawa', camp('沖縄県'), 700, 30, 440); const sc = 500 / mp.h; const g = mapSvg('okinawa', camp('沖縄県'), 0, 0, 440 * Math.min(1, sc));
  await out('guide-camp-okinawa', base(`<g transform='translate(${1160 - 440 * Math.min(1, sc)},30)'>${g.svg}</g>` + tag('2027年 春季キャンプ') + title(['沖縄キャンプ', '見学ガイド'], 250, 80) + `<text x='60' y='430' ${F} font-size='30' fill='#cfe3d7'>球団別の日程と球場</text><text x='60' y='476' ${F} font-size='30' fill='#cfe3d7'>北部・中部・南部 泊まるエリアの選び方</text>`)); }
{ const g0 = mapSvg('miyazaki', camp('宮崎県'), 0, 0, 400); const sc = Math.min(1, 500 / g0.h); const g = mapSvg('miyazaki', camp('宮崎県'), 0, 0, 400 * sc);
  await out('guide-camp-miyazaki', base(`<g transform='translate(${1160 - 400 * sc},30)'>${g.svg}</g>` + tag('2027年 春季キャンプ') + title(['宮崎キャンプ', '見学ガイド'], 250, 80) + `<text x='60' y='430' ${F} font-size='30' fill='#cfe3d7'>球団別の日程と球場</text><text x='60' y='476' ${F} font-size='30' fill='#cfe3d7'>宮崎市・日南・都城 泊まるエリアの選び方</text>`)); }
await out('guide-hotels', base(tag('12球団・全球場') + title(['プロ野球', '遠征先ホテル一覧'], 250, 80) + `<text x='60' y='430' ${F} font-size='30' fill='#cfe3d7'>本拠地・二軍・地方開催・キャンプの球場</text><text x='60' y='476' ${F} font-size='30' fill='#cfe3d7'>球場近くの宿と行き方・終電</text>`));
await out('guide-camp-2027', base(tag('12球団まとめ') + title(['2027年 春季キャンプ', '日程・場所一覧'], 250, 76) + `<text x='60' y='430' ${F} font-size='30' fill='#cfe3d7'>一軍・二軍の球場、期間、休養日</text><text x='60' y='476' ${F} font-size='30' fill='#cfe3d7'>練習試合・オープン戦の日程と近くの宿</text>`));
await out('guide-local-2027', base(tag('2027年') + title(['プロ野球 地方開催', '日程とホテル'], 250, 76) + `<text x='60' y='430' ${F} font-size='30' fill='#cfe3d7'>月別の試合一覧と球場近くの宿</text><text x='60' y='476' ${F} font-size='30' fill='#cfe3d7'>行き方・ナイター後の帰り方</text>`));
for (const s of D) {
  const nm = wrap(s.name, 13); const size = nm.length > 2 ? 58 : 72;
  const lab = s.kind + (s.team ? `｜${s.team}` : '');
  await out(s.slug, base(tag(lab) + title(nm.slice(0, 3), 230, size) + `<text x='60' y='${230 + Math.min(nm.length, 3) * size * 1.25 + 20}' ${F} font-size='34' fill='#cfe3d7'>${esc(s.city)}</text><text x='60' y='520' ${F} font-size='30' font-weight='700' fill='#fff'>近くのホテル・行き方・駐車場・終電</text>`));
}
console.log('done', fs.readdirSync('public/og').length);
