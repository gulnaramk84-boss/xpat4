// Usage: node _tools/build-article.js <slug>
// Reads _content/articles/<slug>.json and writes <slug>.html, then updates
// articles.json, sitemap.xml and llms.txt. Folders starting with "_" are not
// published by GitHub Pages, so templates and sources stay private.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('usage: node _tools/build-article.js <slug>   (slug: a-z, 0-9, dashes)');
  process.exit(1);
}

const read = (p) => fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
const art = JSON.parse(read(path.join(root, '_content', 'articles', slug + '.json')));

const MONTHS_RU = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const fmt = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { ru: `${d} ${MONTHS_RU[m - 1]} ${y}`, en: `${MONTHS_EN[m - 1]} ${d}, ${y}`, zh: `${y}年${m}月${d}日` };
};

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escHtml(s).replace(/"/g, '&quot;');

// [text](url) -> <a>. Everything else is escaped.
function toHtml(s) {
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(s))) {
    out += escHtml(s.slice(last, m.index));
    const ext = m[2].startsWith('http');
    out += `<a href="${escAttr(m[2])}"${ext ? ' target="_blank" rel="noopener"' : ''}>${escHtml(m[1])}</a>`;
    last = re.lastIndex;
  }
  return out + escHtml(s.slice(last));
}
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const tr = (t) => ({ ru: t.ru, en: t.en || t.ru, zh: t.zh || '' });
// data-zh only where a Chinese text exists (Chinese pages are published by build-lang.js for listed slugs)
const attrs = (t) => `data-ru="${escAttr(toHtml(t.ru))}" data-en="${escAttr(toHtml(t.en || t.ru))}"` + (t.zh ? ` data-zh="${escAttr(toHtml(t.zh))}"` : '');
const zhAttr = (s) => (s ? ` data-zh="${escAttr(s)}"` : '');
const el = (tag, t, cls) => `<${tag}${cls ? ` class="${cls}"` : ''} ${attrs(t)}>${toHtml(t.ru)}</${tag}>`;

// Рекламные слоты (_content/promo.json): в каждом визовом гайде 2 вставки.
const promoCfg = fs.existsSync(path.join(root, '_content', 'promo.json')) ? JSON.parse(read(path.join(root, '_content', 'promo.json'))) : null;
let blocks = art.blocks;
if (promoCfg && (art.category === 'visa' || (promoCfg.extraSlugs || []).includes(slug)) && art.guide && art.kind !== 'page' && !blocks.some((b) => b.promo)) {
  const sp = (promoCfg.sponsors || {})[slug] || (promoCfg.sponsors || {}).default;
  const proj = ((promoCfg.bySlug || {})[slug] || promoCfg.default || {}).project;
  blocks = blocks.slice();
  // карточка в середине: перед h2 ближе всего к половине текста (после первого экрана)
  if (!blocks.some((b) => b.project) && (sp || proj)) {
    const h2s = blocks.map((b, i) => (b.h2 ? i : -1)).filter((i) => i > 2);
    const at = h2s.length ? h2s.reduce((best, i) => (Math.abs(i - blocks.length / 2) < Math.abs(best - blocks.length / 2) ? i : best), h2s[0]) : blocks.length;
    blocks.splice(at, 0, sp ? { promo: 'sponsor', sponsor: sp } : { project: proj });
  }
}
// Блок о курсе кыргызского (_content/promo.json, поле kyrgyz): вместо общей карточки проекта.
if (promoCfg && (promoCfg.kyrgyz || []).includes(slug)) {
  blocks = blocks.filter((b) => !b.project);
  const h2s = blocks.map((b, i) => (b.h2 ? i : -1)).filter((i) => i > 2);
  const at = h2s.length ? h2s.reduce((best, i) => (Math.abs(i - blocks.length / 2) < Math.abs(best - blocks.length / 2) ? i : best), h2s[0]) : blocks.length;
  blocks.splice(at, 0, { ky: true });
}
let hN = 0;
const heads = [];
const body = blocks.map((b) => {
  if (b.h2) { hN++; heads.push({ id: 'h-' + hN, t: b.h2 }); return '    ' + el('h2', b.h2).replace('<h2 ', '<h2 id="h-' + hN + '" '); }
  if (b.p) return '    ' + el('p', b.p);
  if (b.note) return '    ' + el('div', b.note, 'note');
  // {project: "magnit"} — карточка «Полезный сервис» из XPAT4.PROJECTS в xpat4.js
  if (b.promo === 'contact') return '    <aside class="xp-proj xp-ad"><a class="xp-card" href="/contact"><span class="xp-tag" data-ru="Реклама на xpat4.org" data-en="Advertising on xpat4.org" data-zh="在 xpat4.org 投放广告">Реклама на xpat4.org</span><span class="xp-title" data-ru="Здесь может быть ваше объявление" data-en="Your ad can be here" data-zh="您的广告可以放在这里">Здесь может быть ваше объявление</span><span class="xp-desc" data-ru="Читатели гайда — иностранцы, которые переезжают в Кыргызстан или уже живут здесь. Напишите нам, и мы расскажем об условиях." data-en="Readers of this guide are foreigners moving to Kyrgyzstan or already living here. Write to us and we will tell you the terms." data-zh="本指南的读者是正在迁往或已居住在吉尔吉斯斯坦的外国人。请联系我们了解合作条件。">Читатели гайда — иностранцы, которые переезжают в Кыргызстан или уже живут здесь. Напишите нам, и мы расскажем об условиях.</span><span class="xp-go" data-ru="Написать →" data-en="Contact us →" data-zh="联系我们 →">Написать →</span></a></aside>';
  if (b.promo === 'sponsor') { const x = b.sponsor; return '    <aside class="xp-proj xp-ad"><a class="xp-card" href="' + escAttr(x.url) + '" target="_blank" rel="sponsored noopener"><span class="xp-tag" data-ru="Реклама" data-en="Advertisement" data-zh="广告">Реклама</span><span class="xp-title" ' + attrs(x.title) + '>' + toHtml(x.title.ru) + '</span><span class="xp-desc" ' + attrs(x.desc) + '>' + toHtml(x.desc.ru) + '</span><span class="xp-go" data-ru="Открыть →" data-en="Open →" data-zh="打开 →">Открыть →</span></a></aside>'; }
  if (b.ky) return '    <aside class="xp-proj" data-ky><a class="xp-card" href="https://learn.xpat4.org/try/ky-1?lang=ru&amp;utm_source=xpat4" target="_blank" rel="noopener"><span class="xp-tag" data-ru="Полезный сервис" data-en="Useful service" data-zh="实用服务">Полезный сервис</span><span class="xp-title" data-ru="Кыргызский язык: Magnit Academy" data-en="Kyrgyz language: Magnit Academy">Кыргызский язык: Magnit Academy</span><span class="xp-desc" data-ru="Несколько фраз на кыргызском для такси, базара и кафе. Первый урок бесплатный, без регистрации." data-en="Learn a few Kyrgyz phrases before you go to the bazaar or take a taxi. The first lesson is free, no account needed.">Несколько фраз на кыргызском для такси, базара и кафе. Первый урок бесплатный, без регистрации.</span><span class="xp-go" data-ru="Открыть урок →" data-en="Open the lesson →" data-zh="打开 →">Открыть урок →</span></a></aside>';
  if (b.project) return '    <aside class="xp-proj" data-xp-project="' + escAttr(b.project) + '"></aside>';
  // {img: {src, alt, w, h}, cap: {ru,en}} — иллюстрация с подписью
  if (b.img) return '    <figure style="margin:28px 0"><img src="' + escAttr(b.img.src) + '" alt="' + escAttr(b.img.alt) + '" width="' + b.img.w + '" height="' + b.img.h + '" loading="lazy" style="display:block;max-width:100%;height:auto;border:1px solid rgba(16,39,61,.12)">' + (b.cap ? el('figcaption', b.cap).replace('<figcaption ', '<figcaption style="font-size:13px;color:rgba(16,39,61,.6);margin-top:8px" ') : '') + '</figure>';
  if (b.table) {
    // {table: {head: [{ru,en,zh}], rows: [[{ru,en,zh}, ...]]}}; the first cell of a row is its header
    const head = b.table.head.map((h) => `<th scope="col" ${attrs(h)}>${toHtml(h.ru)}</th>`).join("");
    const rows = b.table.rows.map((r) => "        <tr>" + r.map((c, i) => i === 0 ? `<th scope="row" ${attrs(c)}>${toHtml(c.ru)}</th>` : `<td><span class="cell-label" aria-hidden="true" ${attrs(b.table.head[i])}>${toHtml(b.table.head[i].ru)}</span><span ${attrs(c)}>${toHtml(c.ru)}</span></td>`).join("") + "</tr>").join("\n");
    return `    <div class="table-wrap" tabindex="0">
      <table class="data">
        <thead><tr>${head}</tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
    </div>`;
  }
  if (b.ul || b.ol) {
    const tag = b.ul ? 'ul' : 'ol';
    return `    <${tag}>\n${(b.ul || b.ol).map((i) => '      ' + el('li', i)).join('\n')}\n    </${tag}>`;
  }
  throw new Error('Unknown block: ' + JSON.stringify(b));
}).join('\n');

const sources = (art.sources && art.sources.length)
  ? `  <div class="sources">
    <div class="sources-title" data-ru="Источники" data-en="Sources" data-zh="来源">Источники</div>
    <ul>
${art.sources.map((s) => `      <li><a href="${escAttr(s.url)}" target="_blank" rel="noopener">${escHtml(s.title)}</a>${s.note ? ' — ' + escHtml(s.note) : ''}</li>`).join('\n')}
    </ul>
  </div>`
  : '';

const published = fmt(art.date), checked = fmt(art.checked || art.date);
const title = tr(art.title), summary = tr(art.summary);

const jsonld = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: plain(title.ru),
  description: plain(summary.ru),
  inLanguage: 'ru',
  datePublished: art.date,
  dateModified: art.checked || art.date,
  mainEntityOfPage: `https://xpat4.org/${slug}`,
  publisher: { '@type': 'Organization', name: 'xpat4.org', url: 'https://xpat4.org' },
}, null, 2);

const g = art.guide || null;
const guides = fs.existsSync(path.join(root, 'articles.json')) ? JSON.parse(read(path.join(root, 'articles.json'))).filter((a) => a.guide && a.slug !== slug).concat(g ? [{ slug, guide: g, title_ru: plain(title.ru), title_en: plain(title.en), title_zh: title.zh ? plain(title.zh) : '' }] : []).sort((a, b) => a.guide.num - b.guide.num) : [];
const nextG = g ? guides.find((a) => a.guide.num > g.num) || guides[0] : null;
const shortList = (g && g.short) || art.short;
const shortBox = (shortList && shortList.length)
  ? `  <div class="short">
    <div class="short-title" data-ru="Коротко" data-en="In short" data-zh="要点">Коротко</div>
    <ul>
${shortList.map((s) => '      ' + el('li', s)).join('\n')}
    </ul>
  </div>`
  : '';
const nextBox = (nextG && nextG.slug !== slug)
  ? `<div class="next"><a href="/${nextG.slug}"><small data-ru="Следующий гайд" data-en="Next guide" data-zh="下一篇指南">Следующий гайд</small><span data-ru="${escAttr(nextG.title_ru)}" data-en="${escAttr(nextG.title_en || nextG.title_ru)}"${zhAttr(nextG.title_zh || nextG.title_en)}>${escHtml(nextG.title_ru)}</span></a></div>`
  : '';
const WA = 'https://wa.me/996700522667?text=';
const pageUrl = 'https://xpat4.org/' + slug;
const waAsk = WA + encodeURIComponent('Здравствуйте! Вопрос по материалу «' + plain(title.ru) + '» (' + pageUrl + '): ');
const waErr = WA + encodeURIComponent('Здравствуйте! Кажется, в материале «' + plain(title.ru) + '» (' + pageUrl + ') есть ошибка или устаревший факт: ');
const tocBox = heads.length >= 3
  ? '  <aside class="toc" aria-label="Содержание">\n    <div class="toc-title" data-ru="На этой странице" data-en="On this page" data-zh="本页内容">На этой странице</div>\n' +
    heads.map((h) => '    <a href="#' + h.id + '" ' + attrs(h.t) + '>' + toHtml(h.t.ru) + '</a>').join('\n') + '\n  </aside>'
  : '';
const changesBox = (art.changes && art.changes.length)
  ? '  <div class="changes">\n    <div class="changes-title" data-ru="Что изменилось" data-en="What changed" data-zh="更新记录">Что изменилось</div>\n    <ul>\n' +
    art.changes.slice().sort((x, y) => y.date.localeCompare(x.date)).map((c) => '      <li><time datetime="' + c.date + '">' + fmt(c.date).ru + '</time><span ' + attrs(c) + '>' + toHtml(c.ru) + '</span></li>').join('\n') +
    '\n    </ul>\n  </div>'
  : '';
const isPage = art.kind === 'page';
const map = {
  WA_ASK: waAsk, WA_ERR: waErr,
  TOC: tocBox, CHANGES: changesBox, CONTENT_CLASS: tocBox ? ' has-toc' : '',
  EYEBROW_RU: isPage ? 'О проекте' : g ? 'Гайд · ' + String(g.num).padStart(2, '0') : 'Статья', EYEBROW_EN: isPage ? 'About' : g ? 'Guide · ' + String(g.num).padStart(2, '0') : 'Article',
  CRUMB_URL: isPage ? '/guides' : g ? '/guides' : '/news#articles', CRUMB_RU: g || isPage ? 'Гайды' : 'Статьи', CRUMB_EN: g || isPage ? 'Guides' : 'Articles',
  BACK_URL: g || isPage ? '/guides' : '/news', BACK_RU: g || isPage ? 'Все гайды' : 'Новости и статьи', BACK_EN: g || isPage ? 'All guides' : 'News and articles',
  SHORT: shortBox, NEXT: nextBox,
  SLUG: slug,
  LEADFORM: (art.category === 'visa' && art.guide && !isPage) ? read(path.join(__dirname, 'leadform.html')).replace('{{SLUG}}', slug) : '',
  TITLE_RU_TEXT: escHtml(plain(title.ru)),
  TITLE_RU_ATTR: escAttr(toHtml(title.ru)),
  TITLE_EN_ATTR: escAttr(toHtml(title.en)),
  TITLE_RU_HTML: toHtml(title.ru),
  DESC_RU_ATTR: escAttr(toHtml(summary.ru)),
  DESC_EN_ATTR: escAttr(toHtml(summary.en)),
  DESC_RU_HTML: toHtml(summary.ru),
  DATE_RU: published.ru, DATE_EN: published.en,
  CHECKED_RU: checked.ru, CHECKED_EN: checked.en,
  TITLE_ZH: zhAttr(title.zh ? toHtml(title.zh) : ''), DESC_ZH: zhAttr(summary.zh ? toHtml(summary.zh) : ''),
  EYEBROW_ZH: zhAttr(title.zh ? (isPage ? '关于本站' : g ? '指南 · ' + String(g.num).padStart(2, '0') : '文章') : ''),
  CRUMB_ZH: zhAttr(title.zh ? (g || isPage ? '指南' : '文章') : ''), BACK_ZH: zhAttr(title.zh ? (g || isPage ? '全部指南' : '新闻与文章') : ''),
  META_ZH: zhAttr(title.zh ? `发布于${published.zh}，核实于${checked.zh}。` : ''),
  JSONLD: jsonld, BODY: body, SOURCES: sources,
};
let html = read(path.join(__dirname, 'article-template.html'));
if (art.cta) {
  const c = art.cta;
  html = html.replace(/(<div class="bottom-cta">\s*)<h3[^>]*>[^<]*<\/h3>\s*<p[^>]*>[^<]*<\/p>/, (_, pre) =>
    pre + '<h3 ' + attrs(c.h) + '>' + toHtml(c.h.ru) + '</h3>\n  <p ' + attrs(c.p) + '>' + toHtml(c.p.ru) + '</p>');
}
html = html.replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => {
  if (!(k in map)) throw new Error('Template placeholder without value: ' + k);
  return map[k];
});
fs.writeFileSync(path.join(root, slug + '.html'), html, 'utf8');

// articles.json (newest first)
const aPath = path.join(root, 'articles.json');
let list = fs.existsSync(aPath) ? JSON.parse(read(aPath)) : [];
list = list.filter((a) => a.slug !== slug);
if (!isPage) list.push({
  slug, date: art.date, category: art.category || 'life',
  title_ru: plain(title.ru), title_en: plain(title.en),
  summary_ru: plain(summary.ru), summary_en: plain(summary.en),
  ...(title.zh ? { title_zh: plain(title.zh), summary_zh: plain(summary.zh || '') } : {}),
  ...(art.guide ? { guide: art.guide, checked: art.checked || art.date, sources: (art.sources || []).length } : {}),
});
list.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(aPath, JSON.stringify(list, null, 2) + '\n', 'utf8');

// sitemap.xml
const sPath = path.join(root, 'sitemap.xml');
let sm = read(sPath);
const loc = `<loc>https://xpat4.org/${slug}</loc>`;
const entry = `  <url>${loc}<lastmod>${art.checked || art.date}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n`;
if (sm.includes(loc)) {
  sm = sm.replace(new RegExp(`(<url>${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<lastmod>)[^<]*`), `$1${art.checked || art.date}`);
} else {
  sm = sm.replace('</urlset>', entry + '</urlset>');
}
sm = sm.replace(/(<loc>https:\/\/xpat4\.org\/news<\/loc><lastmod>)[^<]*/, `$1${art.checked || art.date}`);
fs.writeFileSync(sPath, sm, 'utf8');

// llms.txt (appended to the end of the Guides list)
const lPath = path.join(root, 'llms.txt');
let llms = read(lPath);
if (!llms.includes(`https://xpat4.org/${slug})`)) {
  const line = `- [${plain(title.ru)} — xpat4.org](https://xpat4.org/${slug}): ${plain(summary.ru)}`;
  llms = llms.replace(/\s*$/, '\n') + line + '\n';
  fs.writeFileSync(lPath, llms, 'utf8');
}

console.log(`Built ${slug}.html, updated articles.json, sitemap.xml, llms.txt`);

if (art.guide) require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-guides.js')], { stdio: 'inherit' });

// section menu, section page lists, 'More in this section' (_content/sections.json)
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-sections.js')], { stdio: 'inherit' });

require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-search.js')], { stdio: 'inherit' });

// language versions (/en/, /zh/), hreflang, sitemap.xml
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-lang.js')], { stdio: 'inherit' });
