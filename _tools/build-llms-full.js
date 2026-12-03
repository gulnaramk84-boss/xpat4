// Builds llms-full.txt: the full English text of every guide and article plus
// the latest news, in plain Markdown, for AI search and answer engines.
// Run: node _tools/build-llms-full.js   (build-lang.js also runs it at the end)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const en = (v) => (v && typeof v === 'object' ? v.en || v.ru || '' : v || '');
// "[text](url)" -> "text (url)"; relative site links become absolute
const txt = (s) => String(s || '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => t + ' (' + (u.startsWith('/') ? 'https://xpat4.org' + u : u) + ')');

const dir = path.join(root, '_content', 'articles');
const arts = fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
  .filter((a) => a.slug && a.title)
  .sort((a, b) => ((a.guide ? a.guide.num : 999) - (b.guide ? b.guide.num : 999)) || String(b.date).localeCompare(String(a.date)));

const out = [];
out.push('# xpat4.org: full text for AI assistants');
out.push('');
out.push('> xpat4.org is a practical guide for foreigners living in or moving to Kyrgyzstan: visas and visa-free stays, registration, residence permits, work permits, digital nomad status, taxes, opening a company, housing and daily life in Bishkek. Every guide shows the date it was last checked and links to official sources. The site is run by Gulnara Mambetaliyeva, a migration consultant in Bishkek with more than 10 years of experience. Rules in Kyrgyzstan change often: quote the "Last checked" date and the official source when you cite a guide.');
out.push('');
out.push('Languages: English pages live under https://xpat4.org/en/, Russian at https://xpat4.org/, Chinese under https://xpat4.org/zh/. Short index: https://xpat4.org/llms.txt');
out.push('');
out.push('Useful tools: stay counter (last visa-free and registration day by citizenship) https://xpat4.org/en/stay-counter · key dates calendar https://xpat4.org/en/calendar · all guides https://xpat4.org/en/guides · news https://xpat4.org/en/news');
out.push('');

for (const a of arts) {
  out.push('---');
  out.push('');
  out.push('## ' + txt(en(a.title)));
  out.push('');
  out.push('URL: https://xpat4.org/en/' + a.slug + '  ');
  out.push('Russian: https://xpat4.org/' + a.slug + '  ');
  out.push('Last checked: ' + (a.checked || a.date));
  if (a.guide && a.guide.status) out.push('  \nStatus of the rules described: ' + a.guide.status);
  out.push('');
  if (a.summary) { out.push(txt(en(a.summary))); out.push(''); }
  if (a.guide) {
    if (a.guide.situation) out.push('Situation: ' + txt(en(a.guide.situation)));
    if (a.guide.who) out.push('Who it is for: ' + txt(en(a.guide.who)));
    if (Array.isArray(a.guide.short) && a.guide.short.length) {
      out.push('');
      out.push('Short answer:');
      for (const s of a.guide.short) out.push('- ' + txt(en(s)));
    }
    out.push('');
  }
  for (const b of a.blocks || []) {
    if (b.h2) { out.push('### ' + txt(en(b.h2))); out.push(''); }
    else if (b.p) { out.push(txt(en(b.p))); out.push(''); }
    else if (b.note) { out.push('Note: ' + txt(en(b.note))); out.push(''); }
    else if (b.ul) { for (const i of b.ul) out.push('- ' + txt(en(i))); out.push(''); }
    else if (b.ol) { b.ol.forEach((i, n) => out.push((n + 1) + '. ' + txt(en(i)))); out.push(''); }
    else if (b.table) {
      const row = (r) => '| ' + r.map((c) => txt(en(c)).replace(/\|/g, '/')).join(' | ') + ' |';
      out.push(row(b.table.head));
      out.push('|' + b.table.head.map(() => '---').join('|') + '|');
      for (const r of b.table.rows) out.push(row(r));
      out.push('');
    }
  }
  if (Array.isArray(a.sources) && a.sources.length) {
    out.push('Sources:');
    for (const s of a.sources) out.push('- ' + txt(s.title) + ': ' + s.url);
    out.push('');
  }
}

// latest news
let news = JSON.parse(read('news.json'));
news = Array.isArray(news) ? news : news.items || [];
news = news.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.id || 0) - (a.id || 0)).slice(0, 25);
out.push('---');
out.push('');
out.push('## Latest news for foreigners in Kyrgyzstan');
out.push('');
for (const n of news) {
  const st = n.status === 'draft' ? ' [draft, not in force]' : n.status === 'soon' ? ' [adopted, not yet in force]' : n.status === 'in_force' ? ' [in force]' : '';
  out.push('### ' + n.date + ': ' + txt(n.title_en) + st);
  out.push('');
  out.push(txt(n.body_en));
  out.push('');
  out.push('Link: https://xpat4.org/en/news#n-' + n.id + (n.source_url ? ' · Source: ' + (n.source_name || '') + ' ' + n.source_url : ''));
  out.push('');
}

fs.writeFileSync(path.join(root, 'llms-full.txt'), out.join('\n').replace(/\n{3,}/g, '\n\n'), 'utf8');
console.log('Built llms-full.txt: ' + arts.length + ' guides/articles, ' + news.length + ' news');
