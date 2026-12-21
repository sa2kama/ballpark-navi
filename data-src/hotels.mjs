// ビルド時に各球場の近くの宿を集めて src/data/hotels.json を作る。
// 位置：国土地理院の住所検索（住所がある球場）／OpenStreetMap Nominatim（施設名で検索）
// 宿：OpenStreetMap（Overpass API）の tourism=hotel など。データは © OpenStreetMap contributors（ODbL）。
// どこかで失敗しても、ビルドは止めずに空のデータで続ける。
import fs from 'node:fs';
import Encoding from 'encoding-japanese';
import { RAKUTEN_AFF } from '../src/data/affiliate.js';

const OUT = new URL('../src/data/hotels.json', import.meta.url);
const stadiums = JSON.parse(fs.readFileSync(new URL('../src/data/stadiums.json', import.meta.url)));
const UA = 'ballpark-navi-build/1.0 (https://ballpark-navi.pages.dev; ye4449351@gmail.com)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RADIUS = 3000;

async function getJSON(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { 'User-Agent': UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(90000) });
  if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 80)}`);
  return r.json();
}

async function gsi(q) {
  const j = await getJSON('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q));
  const c = j?.[0]?.geometry?.coordinates;
  return c ? { lat: c[1], lon: c[0], by: 'gsi' } : null;
}
async function nominatim(q) {
  await sleep(1100); // 利用規約：1秒に1回まで
  const j = await getJSON('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=jp&q=' + encodeURIComponent(q));
  return j?.[0] ? { lat: +j[0].lat, lon: +j[0].lon, by: 'osm' } : null;
}
// 住所に番地がない（市区町村までの）場合は、施設名の検索を優先する
const precise = (a) => /\d/.test(a || '');

async function locate(s) {
  const tries = [];
  if (precise(s.address)) tries.push(() => gsi(s.address));
  tries.push(() => nominatim(`${s.name} ${s.city}`));
  if (s.formal) tries.push(() => nominatim(`${s.formal} ${s.city}`));
  for (const t of tries) {
    try { const p = await t(); if (p) return p; } catch (e) { console.log('  位置の取得に失敗:', s.name, e.message); }
  }
  return null;
}

const km = (a, b) => {
  const R = 6371, rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const sjis = (s) => Encoding.urlEncode(Encoding.convert(Encoding.stringToCode(s), { to: 'SJIS', from: 'UNICODE' }));
const rakuten = (name) => `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFF}/?pc=${encodeURIComponent('https://kw.travel.rakuten.co.jp/keyword/Search.do?f_query=' + sjis(name))}`;
const KIND = { hotel: 'ホテル', hostel: 'ホステル', guest_house: 'ゲストハウス・民宿', motel: 'モーテル', apartment: 'コンドミニアム' };

async function main() {
  console.log('球場の位置を取得中…');
  const pos = {};
  for (const s of stadiums) {
    const p = await locate(s);
    if (p) pos[s.slug] = p; else console.log('  位置が分からない:', s.name);
  }
  const slugs = Object.keys(pos);
  console.log(`位置が分かった球場：${slugs.length}/${stadiums.length}`);
  if (!slugs.length) throw new Error('位置が1件も取れませんでした');

  console.log('近くの宿を取得中…');
  const around = slugs.map((k) => `nwr(around:${RADIUS},${pos[k].lat},${pos[k].lon})["tourism"~"^(hotel|hostel|guest_house|motel|apartment)$"]["name"];`).join('');
  const q = `[out:json][timeout:180];(${around});out center tags;`;
  let els = [];
  for (const ep of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try { els = (await getJSON(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).elements || []; break; }
    catch (e) { console.log('  宿の取得に失敗:', e.message); }
  }
  const places = els.map((e) => ({
    name: e.tags.name, kind: KIND[e.tags.tourism] || '宿',
    lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon,
  })).filter((h) => h.name && h.lat);

  const out = {};
  for (const k of slugs) {
    const p = pos[k];
    const seen = new Set();
    out[k] = {
      lat: p.lat, lon: p.lon, by: p.by,
      hotels: places
        .map((h) => ({ ...h, dist: km(p, h) }))
        .filter((h) => h.dist <= RADIUS / 1000 && !seen.has(h.name) && seen.add(h.name))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 20)
        .map((h) => ({
          name: h.name, kind: h.kind,
          dist: Math.round(h.dist * 10) / 10,
          walk: Math.max(1, Math.round((h.dist * 1.25) / 0.08)), // 道のりは直線の約1.25倍、徒歩は分速80m
          book: rakuten(h.name),
          route: `https://www.google.com/maps/dir/?api=1&origin=${h.lat},${h.lon}&destination=${p.lat},${p.lon}&travelmode=walking`,
        })),
    };
  }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`宿データを作成：${Object.values(out).reduce((n, v) => n + v.hotels.length, 0)}件`);
}

main().catch((e) => {
  console.log('宿データを作れませんでした（サイトは宿一覧なしで作ります）:', e.message);
  if (!fs.existsSync(OUT)) fs.writeFileSync(OUT, '{}');
});
