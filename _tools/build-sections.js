// Usage: node _tools/build-sections.js
// Uses _content/sections.json to rebuild, in the Russian source pages (repo root):
//   1. the top menu: "Guides" opens a list of the site sections;
//   2. on each section page (/visa, /residence, ...) the list of its guides;
//   3. at the end of every guide a "More in this section" block.
// Only the root pages are touched; run build-lang.js afterwards to update /en and /zh.
// build-article.js runs this automatically. Safe to run again and again.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const { sections } = JSON.parse(read(path.join(root, '_content', 'sections.json')));
const redirects = (() => { try { return JSON.parse(read(path.join(root, '_content', 'redirects.json'))); } catch (e) { return {}; } })();

const file = (slug) => path.join(root, slug + '.html');
const exists = (slug) => fs.existsSync(file(slug)) && !redirects[slug];

// Title of a page in three languages, from its <h1 data-ru data-en data-zh>, else <title>.
const attr = (tag, name) => { const m = tag.match(new RegExp(name + '="([^"]*)"')); return m ? m[1] : ''; };
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function titles(slug) {
  const html = read(file(slug));
  const h = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  const t = (html.match(/<title>([^<]*)<\/title>/) || [, ''])[1].replace(/\s*\|\s*xpat4\.org\s*$/, '');
  const tag = h ? h[0].match(/<h1\b[^>]*>/)[0] : '';
  const ru = attr(tag, 'data-ru') || (h ? strip(h[1]) : '') || t;
  const en = attr(tag, 'data-en') || ru;
  const zh = attr(tag, 'data-zh');
  // data-* hold HTML-escaped text; drop tags such as <br> and <em>
  const clean = (s) => s && strip(s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  return { ru: clean(ru), en: clean(en), zh: clean(zh) };
}
const dataAttrs = (t) => ` data-ru="${esc(t.ru)}" data-en="${esc(t.en)}" data-zh="${esc(t.zh || t.en)}"`;

// Replace the text between <!--name:start--> and <!--name:end-->, or insert it with the markers.
function put(html, name, block, insert) {
  const a = `<!--${name}:start-->`, b = `<!--${name}:end-->`;
  const i = html.indexOf(a), j = html.indexOf(b);
  if (i >= 0 && j > i) return html.slice(0, i) + a + block + b + html.slice(j + b.length);
  return insert(html, a + block + b);
}
// Index just after the element that starts at `start` (counts nested tags of the same name).
function endOf(html, start, tagName) {
  const re = new RegExp(`<${tagName}\\b|</${tagName}>`, 'g');
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) { depth += m[0][1] === '/' ? -1 : 1; if (depth === 0) return m.index + m[0].length; }
  return -1;
}

const STYLE = '<style>.xs-sec{max-width:880px;margin:56px auto 0;padding:0 48px;box-sizing:border-box}.xs-sec h2{font-family:\'Onest\',system-ui,sans-serif;font-weight:400;font-size:28px;margin:0 0 18px}.xs-sec-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:10px}.xs-sec-list a{display:block;height:100%;box-sizing:border-box;padding:14px 16px;border:1px solid rgba(16,39,61,.12);color:#10273d;text-decoration:none;font-size:15px;line-height:1.45}.xs-sec-list a:hover{background:#eaf4fb;border-color:transparent}.xs-sec-hub{display:inline-block;margin-top:16px;color:#14679c;font-size:14px}@media(max-width:700px){.xs-sec{padding:0 20px}.xs-sec-list{grid-template-columns:1fr}}</style>';

const L = (t) => ({ ru: t.ru, en: t.en, zh: t.zh });
const titleCache = {};
const T = (slug) => (titleCache[slug] = titleCache[slug] || titles(slug));
const list = (slugs) => '<ul class="xs-sec-list">' + slugs.map((s) => { const t = T(s); return `<li><a href="/${s}"${dataAttrs(t)}>${esc(t.ru)}</a></li>`; }).join('') + '</ul>';

let changed = 0;
const save = (slug, before, after) => { if (after !== before) { fs.writeFileSync(file(slug), after); changed++; } };

// 1. Menu
const subLink = (s) => `<li><a href="${s.hub}"${dataAttrs(L(s))}>${esc(s.ru)}</a></li>`;
const ALL = { ru: 'Все гайды', en: 'All guides', zh: '全部指南' };
const navGuides = `<li class="has-sub">
        <a href="/guides" class="nav-sub-toggle" aria-haspopup="true" data-ru="Гайды" data-en="Guides" data-zh="指南">Гайды</a>
        <ul class="nav-sub">
          ${sections.map(subLink).join('\n          ')}
          <li><a href="/guides"${dataAttrs(ALL)}>${ALL.ru}</a></li>
        </ul>
      </li>`;
const mobileGuides = sections.map((s) => `<a href="${s.hub}"${dataAttrs(L(s))}>${esc(s.ru)}</a>`).join('\n    ') + `\n    <a href="/guides"${dataAttrs(ALL)}>${ALL.ru}</a>`;

for (const f of fs.readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const slug = f.replace(/\.html$/, '');
  const before = read(file(slug));
  let html = before;
  // desktop: the first <li> with the /guides link (plain or already a dropdown)
  const nav = html.indexOf('<ul class="nav-center">');
  if (nav >= 0) {
    const navEnd = endOf(html, nav, 'ul');
    let inner = html.slice(nav, navEnd);
    const sub = inner.match(/<li class="has-sub">\s*<a href="\/guides"[\s\S]*?<\/ul>\s*<\/li>/);
    const plain = inner.match(/<li><a href="\/guides"[^>]*>[^<]*<\/a><\/li>/);
    if (sub) inner = inner.replace(sub[0], navGuides);
    else if (plain) inner = inner.replace(plain[0], navGuides);
    html = html.slice(0, nav) + inner + html.slice(navEnd);
  }
  // mobile: the /guides link, or the block we wrote before
  const mm = html.indexOf('<div class="mobile-menu" id="mobile-menu">');
  if (mm >= 0) {
    const mmEnd = endOf(html, mm, 'div');
    let inner = html.slice(mm, mmEnd);
    if (inner.includes('<!--menu:start-->')) inner = put(inner, 'menu', '\n    ' + mobileGuides + '\n    ', (h) => h);
    else inner = inner.replace(/<a href="\/guides"[^>]*>[^<]*<\/a>/, `<!--menu:start-->\n    ${mobileGuides}\n    <!--menu:end-->`);
    html = html.slice(0, mm) + inner + html.slice(mmEnd);
  }
  save(slug, before, html);
}

// 2. Section pages: the guide list right after the page hero
for (const s of sections) {
  const slug = s.hub.slice(1);
  if (!fs.existsSync(file(slug))) { console.warn('No section page yet: ' + s.hub); continue; }
  const before = read(file(slug));
  // optional "countries": shown first as "Visa by citizenship", then left out of the main list
  const countries = (s.countries || []).filter(exists);
  const pages = s.pages.filter(exists).filter((p) => !countries.includes(p));
  const H = { ru: 'Гайды раздела', en: 'Guides in this section', zh: '本栏目指南' };
  const HC = { ru: 'Виза по гражданству', en: 'Visa by citizenship', zh: '按国籍查签证' };
  const byCountry = countries.length ? `<h2${dataAttrs(HC)}>${HC.ru}</h2>${list(countries)}<h2 style="margin-top:40px"${dataAttrs(H)}>${H.ru}</h2>` : `<h2${dataAttrs(H)}>${H.ru}</h2>`;
  const block = `<section class="xs-sec xs-sec-hub-list" aria-label="${esc(s.ru)}">${STYLE}${byCountry}${list(pages)}</section>`;
  const html = put(before, 'section-guides', block, (h, b) => {
    const hero = h.indexOf('class="page-hero"');
    const at = hero >= 0 ? endOf(h, h.lastIndexOf('<div', hero), 'div') : h.indexOf('<main id="main">') + '<main id="main">'.length;
    return h.slice(0, at) + '\n' + b + '\n' + h.slice(at);
  });
  save(slug, before, html);
}

// 3. Every guide: "More in this section" before </main> (or before the footer)
const seen = new Set();
for (const s of sections) {
  const pages = s.pages.filter(exists);
  for (const slug of pages) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const before = read(file(slug));
    const others = pages.filter((p) => p !== slug).slice(0, 6);
    const H = { ru: 'Ещё в разделе «' + s.ru + '»', en: 'More in ' + s.en, zh: '更多：' + (s.zh || s.en) };
    const hubT = { ru: 'Все гайды раздела →', en: 'All guides in this section →', zh: '本栏目全部指南 →' };
    const block = `<aside class="xs-sec xs-sec-more" aria-label="${esc(s.ru)}">${STYLE}<h2${dataAttrs(H)}>${esc(H.ru)}</h2>${list(others)}<a class="xs-sec-hub" href="${s.hub}"${dataAttrs(hubT)}>${hubT.ru}</a></aside>`;
    const html = put(before, 'section-more', block, (h, b) => {
      let at = h.lastIndexOf('</main>');
      if (at < 0) at = h.indexOf('<footer');
      return h.slice(0, at) + b + '\n' + h.slice(at);
    });
    save(slug, before, html);
  }
}

console.log('build-sections: ' + changed + ' page(s) updated');
