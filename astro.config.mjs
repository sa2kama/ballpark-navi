import { defineConfig } from 'astro/config';

// プレビュー用: 各ページを slug.html として平らに出力し、相対リンクで動かす。
// 本番（Cloudflare Pages）では format を 'directory' に戻して /stadium/slug/ 形式にする。
export default defineConfig({
  build: { format: 'file', inlineStylesheets: 'always' },
  trailingSlash: 'never',
});
