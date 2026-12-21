// GitHubの一番上に置かれたファイルを、ビルドに必要な場所へ移してからビルドする。
// （スマホなどからアップロードすると、フォルダが崩れて一番上に並ぶため）
import fs from 'node:fs';
const map = {
  'Base.astro': 'src/layouts/Base.astro',
  '[slug].astro': 'src/pages/[slug].astro',
  'index.astro': 'src/pages/index.astro',
  'about.astro': 'src/pages/about.astro',
  'privacy.astro': 'src/pages/privacy.astro',
  'contact.astro': 'src/pages/contact.astro',
  'affiliate.js': 'src/data/affiliate.js',
  'site.js': 'src/data/site.js',
  'gen.mjs': 'data-src/gen.mjs',
  'sheets.json': 'data-src/sheets.json',
  'events.json': 'data-src/events.json',
  'hotels.js': 'functions/api/hotels.js',
  'hero.svg': 'public/hero.svg',
};
for (const [from, to] of Object.entries(map)) {
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(to.split('/').slice(0, -1).join('/'), { recursive: true });
  fs.copyFileSync(from, to);
  console.log('配置:', from, '→', to);
}
