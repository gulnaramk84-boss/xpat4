// Removes news older than 6 months from news.json (the site), then rebuilds
// search and language pages. Source files in _content/news stay as an archive.
// Run: node _tools/prune-news.js   (the daily task runs it every day)
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const nPath = path.join(root, 'news.json');
const news = JSON.parse(fs.readFileSync(nPath, 'utf8').replace(/^﻿/, ''));
const d = new Date(); d.setMonth(d.getMonth() - 6);
const cutoff = d.toISOString().slice(0, 10);
const keep = news.filter((n) => n.date >= cutoff);
const gone = news.filter((n) => n.date < cutoff);
if (!gone.length) { console.log('No news older than ' + cutoff + '.'); process.exit(0); }
for (const n of gone) console.log('removed n-' + n.id + ' ' + n.date + ' ' + n.title_ru);
fs.writeFileSync(nPath, JSON.stringify(keep, null, 2) + '\n', 'utf8');
console.log('news.json now has ' + keep.length + ' (cutoff ' + cutoff + ').');
const run = (f) => require('child_process').execFileSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
run('build-search.js');
run('build-lang.js');
