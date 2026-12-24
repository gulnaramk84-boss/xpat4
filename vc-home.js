(function () {
  var L = XPAT4.currentLang === 'ru' ? 'ru' : 'en', P = L === 'ru' ? '' : '/en';
  var T = {
    ru: { free: 'Виза не нужна', days: 'до {n} дней', need: 'Нужна e-Visa', work: 'Нужны виза и разрешение на работу', workFree: 'Виза не нужна, но нужно разрешение на работу', study: 'Нужна учебная виза (S)', gov: 'сбор государства на evisa.e-gov.kg', reg: 'Регистрация не нужна первые {n} дней', msg: 'Здравствуйте! Вопрос по визе в Кыргызстан. Гражданство: {c}. Цель: {p}.', msg0: 'Здравствуйте! Вопрос по визе в Кыргызстан.' },
    en: { free: 'No visa needed', days: 'up to {n} days', need: 'You need an e-visa', work: 'You need a visa and a work permit', workFree: 'No visa needed, but you need a work permit', study: 'You need a study visa (S)', gov: 'government fee on evisa.e-gov.kg', reg: 'No registration for the first {n} days', msg: 'Hello! A question about a visa to Kyrgyzstan. Citizenship: {c}. Purpose: {p}.', msg0: 'Hello! A question about a visa to Kyrgyzstan.' }
  }[L];
  var sel = document.getElementById('vc-country'), pur = document.getElementById('vc-purpose'), out = document.getElementById('vc-result'),
      wa = document.getElementById('kg-wa'), more = document.getElementById('kg-more'), rem = document.getElementById('kg-remind');
  var by = {}, price = {};
  function money(n) { return n.toFixed(2).replace('.', L === 'ru' ? ',' : '.') + ' $'; }
  function show() {
    var c = by[sel.value], p = pur.value;
    var msg = c ? T.msg.replace('{c}', c[L]).replace('{p}', pur.options[pur.selectedIndex].textContent.trim()) : T.msg0;
    wa.href = 'https://wa.me/996700522667?text=' + encodeURIComponent(msg);
    more.href = P + '/visa-check' + (c ? '?c=' + c.c + '&p=' + p : '');
    rem.hidden = !c;
    if (!c) { out.classList.remove('show'); return; }
    var free = c.free !== 0, work = p === 'work' && !c.eaeu, h = '';
    if (work) h = '<b>' + (free ? T.workFree : T.work) + '</b>';
    else if (free) h = '<b>' + T.free + '</b>' + (c.free > 0 ? '<div class="kg-price">' + T.days.replace('{n}', c.free) + '</div>' : '');
    else if (p === 'study') h = '<b>' + T.study + '</b>';
    else h = '<b>' + T.need + '</b><div class="kg-price">' + money(p === 'biz' ? price.b1 : p === 'transit' ? price.tr : price.ts1) + '</div><small>' + T.gov + '</small>';
    if (c.reg && p !== 'transit') h += '<small>' + T.reg.replace('{n}', c.reg) + '</small>';
    out.innerHTML = h; out.classList.add('show');
  }
  fetch('/visa-check.json').then(function (r) { return r.json(); }).then(function (d) {
    price = d.price;
    d.countries.slice().sort(function (x, y) { return x[L].localeCompare(y[L], L); }).forEach(function (c) { by[c.c] = c; var o = document.createElement('option'); o.value = c.c; o.textContent = c[L]; sel.appendChild(o); });
    show();
  });
  sel.addEventListener('change', show); pur.addEventListener('change', show);
})();
