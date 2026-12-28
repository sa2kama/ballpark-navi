// IndexNow（Bingなど）へ全ページのURLを送る。?k=鍵 が合うときだけ動く。
const KEY = '14088016edf859d2f4ca1202667ca6fd';
const HOST = 'ballpark-navi.pages.dev';
export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  if (u.searchParams.get('k') !== KEY) return new Response('not found', { status: 404 });
  const list = (await (await fetch('https://' + HOST + '/sitemap.txt')).text()).split('\n').filter(Boolean);
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: 'https://' + HOST + '/' + KEY + '.txt', urlList: list }),
  });
  return new Response('urls=' + list.length + ' status=' + r.status + ' ' + (await r.text()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
