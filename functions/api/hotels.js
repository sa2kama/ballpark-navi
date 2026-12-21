// Cloudflare Pages Function: /api/hotels?addr=住所&date=YYYY-MM-DD&sort=dist|price
// 楽天のアクセスキーはCloudflareの「変数とシークレット」に置き、ブラウザには出さない。
// 必要な変数: RAKUTEN_APP_ID, RAKUTEN_ACCESS_KEY, RAKUTEN_AFFILIATE_ID, SITE_URL

const json = (body, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${maxAge}` },
  });

// 住所 → 緯度経度（国土地理院の住所検索）
async function geocode(addr) {
  const r = await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(addr), {
    cf: { cacheTtl: 60 * 60 * 24 * 30, cacheEverything: true },
  });
  const j = await r.json();
  const c = j?.[0]?.geometry?.coordinates;
  return c ? { lng: c[0], lat: c[1] } : null;
}

const km = (a, b) => {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const addr = u.searchParams.get('addr') || '';
  const sort = u.searchParams.get('sort') === 'price' ? 'price' : 'dist';
  let date = u.searchParams.get('date') || '';
  if (!addr || !env.RAKUTEN_APP_ID || !env.RAKUTEN_ACCESS_KEY) return json({ hotels: [] }, 200);

  const at = await geocode(addr);
  if (!at) return json({ hotels: [] }, 200, 3600);

  const p = new URLSearchParams({
    applicationId: env.RAKUTEN_APP_ID,
    accessKey: env.RAKUTEN_ACCESS_KEY,
    format: 'json',
    datumType: '1',
    latitude: String(at.lat),
    longitude: String(at.lng),
    searchRadius: '3',
    hits: '30',
    responseType: 'small',
    sort: sort === 'price' ? '+roomCharge' : 'standard',
  });
  if (env.RAKUTEN_AFFILIATE_ID) p.set('affiliateId', env.RAKUTEN_AFFILIATE_ID);
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date) >= new Date(new Date().toDateString())) {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    p.set('checkinDate', date);
    p.set('checkoutDate', d.toISOString().slice(0, 10));
  }

  const r = await fetch('https://openapi.rakuten.co.jp/engine/api/Travel/VacantHotelSearch/20170426?' + p, {
    headers: { Referer: env.SITE_URL || u.origin, Origin: env.SITE_URL || u.origin },
  });
  if (r.status === 404) return json({ hotels: [] }, 200, 600); // 空室なし
  if (!r.ok) return json({ hotels: [], error: r.status }, 200, 60);
  const j = await r.json();

  let hotels = (j.hotels || []).map((h) => {
    const b = h.hotel?.[0]?.hotelBasicInfo || {};
    return {
      name: b.hotelName,
      url: b.hotelInformationUrl,
      thumb: b.hotelThumbnailUrl,
      plan: b.planListUrl,
      minCharge: b.hotelMinCharge,
      review: b.reviewAverage,
      reviews: b.reviewCount,
      address: `${b.address1 || ''}${b.address2 || ''}`,
      special: b.hotelSpecial || '',
      access: b.access || '',
      dist: Math.round(km(at, { lat: +b.latitude, lng: +b.longitude }) * 10) / 10,
    };
  }).filter((h) => h.name && h.url);
  if (sort === 'dist') hotels.sort((a, b) => a.dist - b.dist);
  // 同じ条件の問い合わせは1時間キャッシュして楽天への連続アクセスを避ける
  return json({ hotels: hotels.slice(0, 20) }, 200, 3600);
}
