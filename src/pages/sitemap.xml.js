import data from '../data/stadiums.json';

const SITE = 'https://ballpark-navi.pages.dev';

export function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const paths = ['/', '/about', '/privacy', '/contact', ...data.map((s) => `/${s.slug}`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
