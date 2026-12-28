import data from '../data/stadiums.json';

const SITE = 'https://ballpark-navi.pages.dev';

export function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const addDay = (d) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
  const days = new Set();
  for (const s of data) for (const e of s.events || []) { if (!ISO.test(e.date)) continue; const last = e.end && ISO.test(e.end) ? e.end : e.date; for (let d = e.date; d <= last; d = addDay(d)) days.add(d); }
  const paths = ['/', '/about', '/privacy', '/contact', '/guide/hotels', '/guide/camp-2027', '/guide/camp-okinawa', '/guide/camp-miyazaki', '/guide/local-2027', ...data.map((s) => `/${s.slug}`), ...[...days].sort().map((d) => `/date/${d}`)];
  return new Response(paths.map((p) => SITE + p).join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
