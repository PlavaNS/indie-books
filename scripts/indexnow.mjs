// Pings IndexNow (Bing, Yandex, Seznam, Naver) with all URLs from dist/sitemap.xml. Run after deploy.
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const host = new URL(cfg.url).host;
const urls = [...fs.readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: cfg.indexNow, keyLocation: `${cfg.url}/${cfg.indexNow}.txt`, urlList: urls }),
});
console.log('IndexNow', r.status, urls.length, 'URLs');
if (!r.ok) process.exit(1);
