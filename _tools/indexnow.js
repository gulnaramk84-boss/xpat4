// Tells Bing, Copilot, Yandex and other IndexNow engines about new or changed pages.
// Run after the push, once the pages are live:
//   node _tools/indexnow.js https://xpat4.org/en/news https://xpat4.org/<slug> ...
//   node _tools/indexnow.js --all     (every URL in sitemap.xml)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const KEY = 'a2b128e1eb3db2788b175b7641e1446d'; // public by design; file <KEY>.txt sits in the site root
let urls = process.argv.slice(2);
if (urls[0] === '--all') urls = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
urls = urls.filter((u) => u.startsWith('https://xpat4.org/'));
if (!urls.length) { console.log('No xpat4.org URLs given'); process.exit(0); }
for (const u of ['https://xpat4.org/llms.txt', 'https://xpat4.org/llms-full.txt']) if (!urls.includes(u)) urls.push(u);
const body = JSON.stringify({ host: 'xpat4.org', key: KEY, keyLocation: 'https://xpat4.org/' + KEY + '.txt', urlList: urls });
(async () => {
  for (const ep of ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow', 'https://yandex.com/indexnow']) {
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body });
      console.log(ep, r.status);
    } catch (e) { console.log(ep, 'error', e.message); }
  }
  console.log('Sent', urls.length, 'URLs');
})();
