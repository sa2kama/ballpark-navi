// シートから書き出した data-src/sheets.json を、ページ生成用の src/data/stadiums.json に変換する
import fs from 'node:fs';

const src = JSON.parse(fs.readFileSync(new URL('./sheets.json', import.meta.url)));
const out = [];

// 「正式名称（愛称）」→ 愛称を見出しに、正式名称をサブに
const splitName = (s) => {
  const m = s.match(/^(.*?)（(.*)）$/);
  return m ? { name: m[2], formal: m[1] } : { name: s, formal: '' };
};
const prefOf = (addr) => (addr.match(/^(.+?[都道府県])(.+?[市区町村郡])?/) || [])[0] || addr;
const list = (s) => (s ? s.split('／').map((x) => x.trim()).filter(Boolean) : []);
const srcs = (s) => (s ? s.split(/,\s*/) : []);

for (const [short, slug, full, addr, access, parking, cap, gate, areas, caution, sources] of src.local) {
  const n = splitName(full);
  const events = src.games
    .filter((g) => g[2] === short)
    .map((g) => ({ date: g[0], label: `${g[1]}（${g[3]}）`, time: '開始時刻未発表', note: g[4], cat: '地方開催' }));
  out.push({
    slug: `local-${slug}`, kind: '地方開催', ...n, city: prefOf(addr), address: addr,
    access: list(access), parking, capacity: cap, gate, areas: list(areas), caution,
    sources: srcs(sources), events,
  });
}

const campByVenue = {};
for (const c of src.camp) {
  const key = c[4];
  (campByVenue[key] ||= []).push(c);
}
const campEvents = (venue) =>
  (campByVenue[venue] || []).map((c) => ({
    date: c[8] === '2026年実績' ? '2027-02' : c[2],
    end: c[8] === '2026年実績' ? '' : (() => { const m = [...c[3].matchAll(/(\d+)\/(\d+)/g)].pop(); return m ? `2027-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : ''; })(),
    cat: 'キャンプ',
    label: `${c[0]} 春季キャンプ ${c[1]}（${c[3]}）`,
    time: c[6] && c[6] !== '要確認' ? `休養日：${c[6]}` : '', note: c[8] === '2026年実績' ? '2027年は未発表。2026年の実績です' : c[8] === '球場未発表' ? '沖縄市でのキャンプは球団発表済み。球場名は発表に書かれていませんが、2026年まではこの球場でした' : '',
  }));

const farmCamp = { chikugo: 'HAWKSベースボールパーク筑後', yuu: '由宇・大野練習場' };
for (const [team, slug, full, addr, access, parking, cap, gate, areas, caution, sources] of src.farm) {
  const n = splitName(full);
  const events = [
    ...(farmCamp[slug] ? campEvents(farmCamp[slug]) : []),
    { date: '2027-03', label: `${team} ファーム公式戦`, time: '2027年の日程は1月下旬に発表される見込み', note: '', cat: 'ファーム' },
  ];
  out.push({
    slug: `farm-${slug}`, kind: '二軍本拠地', team, ...n, city: prefOf(addr), address: addr,
    access: list(access), parking, capacity: cap, gate, areas: list(areas), caution,
    sources: srcs(sources), events,
  });
}

// キャンプ地（二軍本拠地と同じ場所はそちらに載せる）
const campSlugs = {
  'ひなたサンマリンスタジアム宮崎ほか': 'miyazaki-sunmarine', '沖縄セルラースタジアム那覇ほか': 'naha',
  '高城運動公園野球場ほか': 'takajo', '読売ジャイアンツ球場': 'giants-kyujo',
  'バイトするならエントリー宜野座スタジアム': 'ginoza', 'うるま市具志川野球場': 'gushikawa',
  'ユニオンですからスタジアム宜野湾': 'ginowan', '嘉手納野球場': 'kadena', '天福球場': 'tenpuku',
  '東光寺球場': 'tokoji', 'ANA BALL PARK 浦添': 'urasoe', 'ヤクルト戸田球場': 'toda',
  '西都原運動公園野球場': 'saitobaru', 'Agreスタジアム北谷': 'chatan', 'オキハム読谷平和の森球場': 'yomitan',
  'アイ・ホーム VITALITY FIELD 生目の杜': 'ikime', '南郷中央公園野球場': 'nango',
  '春野総合運動公園野球場': 'haruno', 'Enagicスタジアム名護': 'nago', 'かいぎんスタジアム国頭': 'kunigami',
  '清武総合運動公園': 'kiyotake', '都城運動公園（コアラのマーチスタジアム）': 'miyakonojo',
  '西崎運動公園': 'nishizaki', '石垣市中央運動公園': 'ishigaki', '金武町ベースボールスタジアム': 'kin',
  'メディキットスタジアム': 'hyuga', 'コザしんきんスタジアム': 'koza',
};
for (const [venue, rows] of Object.entries(campByVenue)) {
  const slug = campSlugs[venue];
  if (!slug) continue;
  const n = splitName(venue.replace(/ほか$/, ''));
  const first = rows[0];
  const teams = [...new Set(rows.map((r) => r[0]))].join('・');
  out.push({
    slug: `camp-${slug}`, kind: '春季キャンプ', team: teams, ...n, city: first[5], address: '',
    mapQuery: `${n.name} ${first[5]}`,
    access: [], parking: '要確認（キャンプ期間中の駐車場は球団・自治体の案内を参照）', capacity: '',
    gate: '見学エリアと入口は球団のキャンプ案内で確認してください。',
    areas: list(first[7].replace(/・/g, '／')), caution: rows.some((r) => r[8] === '2026年実績') ? '2027年の日程は未発表のため、2026年の実績を載せています。' : rows.some((r) => r[8] === '球場未発表') ? '2027年の沖縄キャンプの期間と休日は球団から発表済みです。球場名は発表に書かれていないため、2026年までの会場を載せています。' : '',
    sources: [...new Set(rows.flatMap((r) => srcs(r[9])))], events: campEvents(venue),
  });
}

for (const [team, slug, name, addr, access, parking, areas, caution] of src.pro) {
  out.push({
    slug: `pro-${slug}`, kind: '一軍本拠地', team, name, formal: '', city: prefOf(addr), address: addr,
    access: list(access), parking, capacity: '要確認', gate: '', areas: list(areas.replace(/・/g, '／')), caution,
    sources: ['球団公式で要照合'],
    events: [],
  });
}

// オープン戦・練習試合・開幕戦などを球場ページに割り当てる
const ev = JSON.parse(fs.readFileSync(new URL('./events.json', import.meta.url)));
const extra = [
  ['ivy', 'ひなたアイビースタジアム', '宮崎県総合運動公園', '宮崎県宮崎市'],
  ['naruto', 'むつみスタジアム', '鳴門総合運動公園野球場', '徳島県鳴門市'],
  ['ise', 'ダイムスタジアム伊勢', '伊勢市倉田山公園野球場', '三重県伊勢市'],
  ['okazaki', '岡崎市民球場', '', '愛知県岡崎市'],
  ['hotto-kobe', 'ほっともっとフィールド神戸', '神戸総合運動公園野球場', '兵庫県神戸市'],
];
for (const [slug, name, formal, city] of extra) {
  out.push({ slug: `other-${slug}`, kind: slug === 'hotto-kobe' ? '一軍本拠地' : 'その他の球場', team: slug === 'hotto-kobe' ? 'オリックス（準本拠地）' : '', name, formal, city, address: '', mapQuery: `${name} ${city}`,
    access: [], parking: '', capacity: '', gate: '', areas: [], caution: '', sources: ['npb.jp'], events: [] });
}
const VENUE = {
  嘉手納: 'camp-kadena', 西崎: 'camp-nishizaki',
  金武: 'camp-kin', 北谷: 'camp-chatan', 浦添: 'camp-urasoe', 那覇: 'camp-naha', 名護: 'camp-nago', 宜野湾: 'camp-ginowan',
  都城: 'camp-miyakonojo', 春野: 'camp-haruno', アイビー: 'other-ivy', 鳴門: 'other-naruto', 伊勢: 'other-ise', 岡崎: 'other-okazaki',
  ほっと神戸: 'other-hotto-kobe', 静岡: 'local-shizuoka', SGL: 'farm-amagasaki', エスコン: 'pro-escon', バンテリン: 'pro-vantelin',
  京セラ: 'pro-kyocera', 甲子園: 'pro-koshien', みずほ: 'pro-fukuoka-dome', マツダ: 'pro-mazda', ZOZO: 'pro-zozo', 神宮: 'pro-jingu',
  横浜: 'pro-hamasta', 東京ドーム: 'pro-tokyo-dome', 楽天モバイル: 'pro-miyagi', ベルーナ: 'pro-belluna',
};
const bySlug = Object.fromEntries(out.map((s) => [s.slug, s]));
const put = (venue, e) => { const s = bySlug[VENUE[venue]]; if (!s) throw new Error('no venue ' + venue); s.events.push(e); if (!s.sources.includes('npb.jp')) s.sources.push('npb.jp'); };
for (const [d, card, v, t] of ev.op) put(v, { date: d, label: `オープン戦 ${card}`, time: t ? `${t}開始` : '', note: '', cat: 'オープン戦' });
for (const [d, label, v, t, cat] of ev.other) put(v, { date: d, label, time: t ? `${t}開始` : '', note: '', cat });

// 表示用の整理：調査メモ（要確認など）をページに出さない
const tidy = (v) => (v || '').replace(/（番地は要確認）/g, '').replace(/（系統・停留所は要確認）/g, '').replace(/（所要時間は要確認）/g, '').replace(/（試合日の臨時バスは要確認）/g, '（試合日は臨時バスが出る場合があります）').replace(/（無料。試合日は要確認）/g, '（無料。試合日は運用が変わる場合があります）').replace(/（尼崎市イベントチラシの地図より。要確認）/g, '').replace(/。詳細は要確認/g, '').replace(/（要確認）/g, '（目安）').replace(/（要照合）/g, '').trim();
const blank = (v) => (!v || /^要確認/.test(v) ? '' : tidy(v));
for (const s of out) {
  s.events.sort((a, b) => a.date.localeCompare(b.date));
  s.address = tidy(s.address);
  s.access = s.access.map(tidy).filter(Boolean);
  s.parking = blank(s.parking).replace(/（目安）/g, '');
  s.capacity = blank(s.capacity);
  s.gate = blank(s.gate).replace(/。?（目安）|（[^）]*より。?目安）/g, '');
  s.caution = /要確認|要調査|再確認|想定/.test(s.caution || '') ? '' : s.caution;
  s.sources = s.sources.map(tidy).filter((x) => x && !/要照合/.test(x));
  if (s.kind === '春季キャンプ') s.parking = 'キャンプ期間中の駐車場の場所と料金は、球団・自治体のキャンプ案内で発表されます。';
}
fs.writeFileSync(new URL('../src/data/stadiums.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, 'stadiums', Object.fromEntries(['地方開催', '二軍本拠地', '春季キャンプ', '一軍本拠地'].map((k) => [k, out.filter((s) => s.kind === k).length])));
