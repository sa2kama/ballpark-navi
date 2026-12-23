// 楽天アフィリエイトID（リンクの中に公開される番号）
export const RAKUTEN_AFF = '5b41b377.dbb7c93b.5b41b378.9a190cd9';

export const PREF = {
  北海道: 'hokkaido', 青森県: 'aomori', 岩手県: 'iwate', 宮城県: 'miyagi', 秋田県: 'akita', 山形県: 'yamagata',
  福島県: 'fukushima', 茨城県: 'ibaraki', 栃木県: 'tochigi', 群馬県: 'gunma', 埼玉県: 'saitama', 千葉県: 'chiba',
  東京都: 'tokyo', 神奈川県: 'kanagawa', 新潟県: 'niigata', 富山県: 'toyama', 石川県: 'ishikawa', 福井県: 'fukui',
  山梨県: 'yamanashi', 長野県: 'nagano', 岐阜県: 'gifu', 静岡県: 'shizuoka', 愛知県: 'aichi', 三重県: 'mie',
  滋賀県: 'shiga', 京都府: 'kyoto', 大阪府: 'osaka', 兵庫県: 'hyogo', 奈良県: 'nara', 和歌山県: 'wakayama',
  鳥取県: 'tottori', 島根県: 'shimane', 岡山県: 'okayama', 広島県: 'hiroshima', 山口県: 'yamaguchi',
  徳島県: 'tokushima', 香川県: 'kagawa', 愛媛県: 'ehime', 高知県: 'kochi', 福岡県: 'fukuoka', 佐賀県: 'saga',
  長崎県: 'nagasaki', 熊本県: 'kumamoto', 大分県: 'oita', 宮崎県: 'miyazaki', 鹿児島県: 'kagoshima', 沖縄県: 'okinawa',
};

// 球場の都道府県の宿一覧（楽天トラベル）へのアフィリエイトリンク
export function rakutenTravelLink(text) {
  const pref = Object.keys(PREF).find((p) => (text || '').startsWith(p));
  const target = pref ? `https://travel.rakuten.co.jp/yado/${PREF[pref]}/` : 'https://travel.rakuten.co.jp/';
  return `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFF}/?pc=${encodeURIComponent(target)}`;
}

export const prefOfText = (text) => Object.keys(PREF).find((p) => (text || '').startsWith(p)) || '';

// 楽パック（交通＋宿）の都道府県ページ
const PKG_REGION = {
  tohoku: ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'], kitakanto: ['茨城県', '栃木県', '群馬県'],
  metropolitan: ['埼玉県', '千葉県', '東京都', '神奈川県'], koshinetsu: ['新潟県', '山梨県', '長野県'], hokuriku: ['富山県', '石川県', '福井県'],
  tokai: ['岐阜県', '静岡県', '愛知県', '三重県'], kinki: ['滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  'sanyo-sanin': ['鳥取県', '島根県', '岡山県', '広島県', '山口県'], shikoku: ['徳島県', '香川県', '愛媛県', '高知県'],
  kyushu: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県'],
};
export function packUrl(pref) {
  if (pref === '北海道') return 'https://travel.rakuten.co.jp/package/hokkaido/';
  if (pref === '沖縄県') return 'https://travel.rakuten.co.jp/package/okinawa/';
  const r = Object.keys(PKG_REGION).find((k) => PKG_REGION[k].includes(pref));
  return r ? `https://travel.rakuten.co.jp/package/${r}/${PREF[pref]}/` : 'https://travel.rakuten.co.jp/package/';
}
export const TRAVEL = {
  ana: 'https://travel.rakuten.co.jp/package/ana/', jal: 'https://travel.rakuten.co.jp/package/jal/',
  jr: 'https://travel.rakuten.co.jp/package/jr/', bus: 'https://travel.rakuten.co.jp/bus/', car: 'https://cars.travel.rakuten.co.jp/',
};
