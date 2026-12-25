/* ============================================================
   xpat4.js — Shared utilities for xpat4.org
   - 3-language system (RU / EN / ZH) with browser auto-detect
   - AI Chat Widget (Claude API; falls back to WhatsApp when no key is set)
   - WhatsApp escalation to Gulnara Mambetaliyeva
   ============================================================ */

/* ── CONFIG ── */
const XPAT4_CONFIG = {
  // API-ключи НЕ хранить здесь — репозиторий публичный!
  // Ключ вводится через admin.html → кнопка "🤖 API" → сохраняется в localStorage браузера
  CLAUDE_API_KEYS: [], // оставить пустым
  CLAUDE_API_URL: 'https://api.anthropic.com/v1/messages',
  CLAUDE_MODEL:   'claude-sonnet-4-20250514',
  GULNARA_WA:     '996700522667',
};

let _apiKeyIndex = 0;

function getActiveApiKey() {
  // Читаем из localStorage — туда ключ вводится через admin.html
  const stored = localStorage.getItem('xpat4-claude-key');
  if (stored && stored.startsWith('sk-ant')) return stored;
  // Запасной вариант — массив в конфиге (если вдруг заполнен)
  const keys = XPAT4_CONFIG.CLAUDE_API_KEYS.filter(k => k && k.length > 10);
  if (keys.length) return keys[_apiKeyIndex % keys.length];
  return '';
}

function rotateApiKey() {
  _apiKeyIndex++;
  console.warn('xpat4: API key rotated');
  return true;
}

/* ── NAV CSS INJECTION ── */
/* Injected via JS so there is ONE source of truth across all pages */
(function() {
  var style = document.createElement('style');
  style.id = 'xpat4-nav-css';
  style.textContent = `
    nav {
      position: fixed !important;
      top: 0; left: 0; right: 0;
      z-index: 100;
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: space-between !important;
      padding: 18px 48px;
      background: rgba(255,255,255,0.92);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(16,39,61,0.12);
      box-sizing: border-box;
    }
    .logo {
      font-family: 'Onest',system-ui,sans-serif;
      font-size: 22px; font-weight: 400;
      color: #10273d; text-decoration: none;
      letter-spacing: 0.04em; flex-shrink: 0;
    }
    .logo span { color: #14679c; }
    .nav-center {
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      gap: 28px;
      list-style: none !important;
      margin: 0; padding: 0;
    }
    .nav-center li {
      list-style: none !important;
      margin: 0; padding: 0;
      display: inline !important;
    }
    .nav-center a {
      font-size: 13px; font-weight: 400;
      color: rgba(16,39,61,0.6);
      text-decoration: none;
      letter-spacing: 0.02em;
      transition: color 0.2s;
      display: inline !important;
    }
    .nav-center a:hover { color: #10273d; }
    .nav-right {
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      gap: 16px; flex-shrink: 0;
    }
    .lang-switch {
      display: flex !important;
      flex-direction: row !important;
      gap: 2px;
      background: rgba(16,39,61,0.08);
      border-radius: 3px; padding: 3px;
    }
    .lang-btn {
      font-size: 11px; font-weight: 500;
      letter-spacing: 0.06em;
      padding: 5px 10px; border: none;
      background: transparent; cursor: pointer;
      color: rgba(16,39,61,0.6);
      border-radius: 2px;
      transition: background 0.15s, color 0.15s;
      font-family: 'Onest',system-ui,sans-serif;
    }
    .lang-btn.active {
      background: #ffffff; color: #10273d;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    }
    .gt-btn { font-size: 14px !important; padding: 4px 8px !important; opacity: 0.7; }
    .gt-btn:hover { opacity: 1 !important; background: rgba(20,103,156,0.08) !important; }
    .nav-cta {
      font-size: 13px; font-weight: 500;
      color: #14679c; text-decoration: none;
      border: 1px solid #14679c;
      padding: 7px 18px; border-radius: 2px;
      white-space: nowrap;
      transition: background 0.2s, color 0.2s;
    }
    .nav-cta:hover { background: #14679c; color: #fff; }
    /* Burger — hidden on desktop */
    .nav-burger {
      display: none !important;
      flex-direction: column;
      gap: 5px; background: none; border: none;
      cursor: pointer; padding: 4px;
    }
    .nav-burger span {
      display: block;
      width: 22px; height: 2px;
      background: #10273d; border-radius: 2px;
    }
    /* Mobile menu — hidden by default */
    .mobile-menu {
      display: none !important;
      position: fixed;
      top: 60px; left: 0; right: 0;
      background: #ffffff;
      border-bottom: 1px solid rgba(16,39,61,0.12);
      padding: 16px 24px;
      z-index: 99;
      flex-direction: column; gap: 0;
      box-shadow: 0 4px 16px rgba(0,0,0,0.08);
    }
    .mobile-menu.open { display: flex !important; }
    .mobile-menu a {
      font-size: 16px; color: rgba(16,39,61,0.7);
      text-decoration: none;
      padding: 12px 0;
      border-bottom: 1px solid rgba(16,39,61,0.08);
      display: block !important;
      transition: color 0.2s;
    }
    .mobile-menu a:last-child { border-bottom: none; }
    .mobile-menu a:hover { color: #10273d; }
    /* ── RESPONSIVE ── */
    @media (max-width: 900px) {
      nav { padding: 14px 20px !important; }
      .nav-center { display: none !important; }
      .nav-cta { display: none !important; }
      .nav-burger { display: flex !important; }
    }
    /* ── FOOTER ── */
    footer {
      padding: 36px 48px !important;
      border-top: 1px solid rgba(16,39,61,0.12);
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 20px;
      flex-wrap: wrap;
    }
    .footer-logo {
      font-family: 'Onest',system-ui,sans-serif;
      font-size: 18px; font-weight: 400;
      color: rgba(16,39,61,0.6); text-decoration: none;
    }
    .footer-logo span { color: #14679c; }
    .footer-links {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: wrap !important;
      gap: 20px !important;
      list-style: none !important;
      margin: 0 !important; padding: 0 !important;
    }
    .footer-links li {
      list-style: none !important;
      margin: 0 !important; padding: 0 !important;
      display: inline !important;
    }
    .footer-links a {
      font-size: 12px;
      color: rgba(16,39,61,0.35);
      text-decoration: none;
      letter-spacing: 0.03em;
      transition: color 0.2s;
      display: inline !important;
    }
    .footer-links a:hover { color: rgba(16,39,61,0.6); }
    .footer-copy { font-size: 12px; color: rgba(16,39,61,0.3); }
    @media (max-width: 700px) {
      footer { padding: 28px 20px !important; flex-direction: column !important; align-items: flex-start !important; }
      .footer-links { gap: 14px !important; }
    }
  `;
  document.head.appendChild(style);
})();

/* ── LANGUAGE SYSTEM ── */
window.XPAT4 = window.XPAT4 || {};

// Each language has its own URL: / (Russian), /en/... (English), /zh/... (Chinese).
// The page language comes from the address, not from the browser.
XPAT4.detectLang = function() {
  const p = location.pathname;
  if (p === '/en' || p.indexOf('/en/') === 0) return 'en';
  if (p === '/zh' || p.indexOf('/zh/') === 0) return 'zh';
  return 'ru';
};

XPAT4.currentLang = XPAT4.detectLang();

// Language map written by _tools/build-lang.js: {zh:[slugs with Chinese], noen:[slugs without English]}
XPAT4.langMap = (function () {
  try { const m = document.querySelector('meta[name="xpat4-langs"]'); return m ? JSON.parse(m.content) : { zh: [], noen: [] }; } catch (e) { return { zh: [], noen: [] }; }
})();
// "/visa" -> "/en/visa" on English pages; Chinese pages fall back to English where there is no Chinese version.
XPAT4.localPath = function (p) {
  const lang = XPAT4.currentLang;
  if (lang === 'ru' || typeof p !== 'string' || p.charAt(0) !== '/' || p.charAt(1) === '/') return p;
  const m = p.match(/^\/([a-z0-9-]*)([#?].*)?$/);
  if (!m) return p;
  const slug = m[1] || 'index', rest = m[2] || '';
  if ((XPAT4.langMap.noen || []).indexOf(slug) >= 0) return p;
  const target = lang === 'zh' && (XPAT4.langMap.zh || []).indexOf(slug) >= 0 ? 'zh' : 'en';
  return '/' + target + (slug === 'index' ? '/' : '/' + slug) + rest;
};
XPAT4.altUrl = function (lang) {
  const l = document.querySelector('link[rel="alternate"][hreflang="' + (lang === 'zh' ? 'zh-Hans' : lang) + '"]');
  return l ? l.getAttribute('href').replace(/^https?:\/\/[^/]+/, '') : null;
};
(function () {
  const KEY = 'xpat4-lang-choice';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  // a visitor who picked a language in the switch is taken to that version of the page
  if (saved && saved !== XPAT4.currentLang && ['ru', 'en', 'zh'].indexOf(saved) >= 0) {
    const alt = XPAT4.altUrl(saved);
    if (alt) { location.replace(alt + location.search + location.hash); return; }
  }
  document.addEventListener('click', function (e) {
    const a = e.target.closest && e.target.closest('a.lang-btn[data-lang]');
    if (a) { try { localStorage.setItem(KEY, a.dataset.lang); } catch (err) {} }
  });
  // first visit with the browser in another language: offer that version, never redirect
  if (saved) return;
  const nav = (navigator.language || 'ru').toLowerCase();
  let want = nav.indexOf('zh') === 0 ? 'zh' : (nav.indexOf('ru') === 0 || nav.indexOf('ky') === 0) ? 'ru' : 'en';
  if (want === 'zh' && !XPAT4.altUrl('zh')) want = 'en';
  const alt = XPAT4.altUrl(want);
  if (want === XPAT4.currentLang || !alt) return;
  const TXT = { ru: 'Эта страница есть на русском', en: 'This page is available in English', zh: '本页有中文版' };
  const show = function () {
    if (document.getElementById('xpat4-langbar')) return;
    const bar = document.createElement('div');
    bar.id = 'xpat4-langbar';
    bar.setAttribute('role', 'note');
    bar.style.cssText = 'position:fixed;left:16px;right:88px;bottom:20px;z-index:9998;max-width:440px;margin:0 auto;background:#10273d;color:#ffffff;border-radius:10px;padding:12px 14px;display:flex;gap:12px;align-items:center;font:400 14px/1.4 "Onest",system-ui,sans-serif;box-shadow:0 12px 32px -12px rgba(0,0,0,.5)';
    bar.innerHTML = '<a href="' + alt + '" data-lang="' + want + '" class="lang-btn" style="flex:1;color:#ffffff;text-decoration:underline;text-underline-offset:3px;background:none;box-shadow:none;padding:0;font-size:14px">' + TXT[want] + ' →</a>' +
      '<button type="button" aria-label="Close" style="background:none;border:0;color:#ffffff;font-size:18px;cursor:pointer;padding:0 4px">×</button>';
    bar.querySelector('button').onclick = function () { try { localStorage.setItem(KEY, XPAT4.currentLang); } catch (e) {} bar.remove(); };
    document.body.appendChild(bar);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();

XPAT4.setLang = function(lang) {
  XPAT4.currentLang = lang;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  document.documentElement.dir = 'ltr';
  document.body.style.direction = '';

  // Remove RTL style if any
  const rtl = document.getElementById('xpat4-rtl');
  if (rtl) rtl.remove();

  // Update active button
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });

  // Update all tagged elements
  document.querySelectorAll('[data-ru]').forEach(el => {
    const text = el.getAttribute('data-' + lang) || el.getAttribute('data-en') || el.getAttribute('data-ru');
    if (text !== null) el.innerHTML = text;
  });

  // Update select options
  document.querySelectorAll('select option[data-ru]').forEach(opt => {
    const t = opt.getAttribute('data-' + lang) || opt.getAttribute('data-en');
    if (t) opt.textContent = t;
  });

  document.dispatchEvent(new CustomEvent('xpat4-lang-change', { detail: { lang } }));
};

// Google Translate — opens translation in new tab
window.openGoogleTranslate = function() {
  const url = encodeURIComponent(window.location.href);
  window.open('https://translate.google.com/translate?sl=auto&tl=auto&u=' + url, '_blank');
};

/* ── AI CHAT WIDGET ── */
XPAT4.WIDGET_I18N = {
  ru: {
    title:       'Помощник xpat4',
    subtitle:    'Спросите об экспат-жизни в КР',
    placeholder: 'Введите вопрос…',
    send:        'Отправить',
    greeting:    'Привет! Я помогу с вопросами о жизни и документах в Кыргызстане. Спрашивайте — виза, регистрация, работа, бизнес.',
    thinking:    'Думаю…',
    escalate_msg:'Это сложный вопрос — лучше проконсультируйтесь с Гульнарой Мамбеталиевой лично.',
    wa_btn:      'Написать Гульнаре в WhatsApp',
    error:       'Ошибка соединения. Попробуйте ещё раз.',
    no_key_msg:  'ИИ-помощник сейчас недоступен — но вы можете написать Гульнаре напрямую, она ответит лично.',
    wa_greeting: 'Здравствуйте, Гульнара! С сайта xpat4.org пришёл вопрос от потенциального клиента:\n\n',
    wa_suffix:   '\n\nПожалуйста, ответьте клиенту или дайте добро на ответ от нашего ИИ-помощника.',
  },
  en: {
    title:       'xpat4 Assistant',
    subtitle:    'Ask about expat life in Kyrgyzstan',
    placeholder: 'Type your question…',
    send:        'Send',
    greeting:    'Hi! I can help with questions about living in Kyrgyzstan — visas, registration, work permits, business setup.',
    thinking:    'Thinking…',
    escalate_msg:'This is a complex question — I recommend a personal consultation with Gulnara Mambetaliyeva.',
    wa_btn:      'Message Gulnara on WhatsApp',
    error:       'Connection error. Please try again.',
    no_key_msg:  'The AI assistant is temporarily unavailable — but you can message Gulnara directly and she\'ll reply personally.',
    wa_greeting: 'Hello Gulnara! A potential client from xpat4.org sent a question:\n\n',
    wa_suffix:   '\n\nPlease reply to the client or give approval for our AI assistant to respond.',
  },
  zh: {
    title:       'xpat4 助手',
    subtitle:    '询问吉尔吉斯斯坦的外籍人士生活',
    placeholder: '输入您的问题…',
    send:        '发送',
    greeting:    '您好！我可以帮助解答在吉尔吉斯斯坦生活的问题——签证、注册、工作许可、商业注册等。',
    thinking:    '思考中…',
    escalate_msg:'这是一个复杂的问题，建议您直接咨询顾问古尔纳拉·马姆别塔利耶娃。',
    wa_btn:      '通过WhatsApp联系古尔纳拉',
    error:       '连接错误，请重试。',
    no_key_msg:  'AI助手暂时不可用——但您可以直接联系古尔纳拉，她会亲自回复。',
    wa_greeting: '您好，古尔纳拉！来自xpat4.org网站的潜在客户提出了以下问题：\n\n',
    wa_suffix:   '\n\n请回复客户，或批准我们的AI助手代为回答。',
  }
};

XPAT4.WIDGET_HUMAN = {
  ru: {
    title: 'Помощник xpat4',
    subtitle: 'Частые вопросы и связь с Гульнарой',
    placeholder: 'Ваш вопрос, гражданство и сроки…',
    greeting: 'Задайте вопрос словами или выберите ниже: на частые вопросы отвечаю выдержками из гайдов. Сложный случай передам Гульнаре Мамбеталиевой, миграционному консультанту. Она отвечает только в рабочие дни и часы.',
    no_key_msg: 'Готово. Нажмите кнопку: откроется WhatsApp с вашим вопросом, его останется только отправить.',
    wa_greeting: 'Здравствуйте, Гульнара! Вопрос с сайта xpat4.org',
    wa_suffix: '',
    powered: 'Автоответы из гайдов, не ИИ · xpat4.org'
  },
  en: {
    title: 'xpat4 helper',
    subtitle: 'Common questions and Gulnara',
    placeholder: 'Your question, citizenship and dates…',
    greeting: 'Ask a question or pick one below: I answer common ones with extracts from our guides. For a harder case you can message Gulnara Mambetaliyeva, a migration consultant. Replies on working days and hours only.',
    no_key_msg: 'Done. Tap the button: WhatsApp opens with your question ready to send.',
    wa_greeting: 'Hello Gulnara! A question from xpat4.org',
    wa_suffix: '',
    powered: 'Automatic answers from our guides, not AI · xpat4.org'
  },
  zh: {
    title: 'xpat4 小助手',
    subtitle: '常见问题与人工咨询',
    placeholder: '您的问题、国籍和时间…',
    greeting: '请提问或从下面选择：常见问题我会用指南摘要回答。复杂情况可以联系移民顾问古尔纳拉·马姆别塔利耶娃，仅在工作日的工作时间回复。',
    no_key_msg: '准备好了。点击按钮，WhatsApp将打开并附上您的问题，直接发送即可。',
    wa_greeting: '您好，古尔纳拉！来自xpat4.org的问题',
    wa_suffix: '',
    powered: '指南自动回复，非AI · xpat4.org'
  }
};
XPAT4.widgetText = function (lang) {
  const base = XPAT4.WIDGET_I18N[lang] || XPAT4.WIDGET_I18N.en;
  if (getActiveApiKey()) return Object.assign({ powered: 'Powered by Claude AI · xpat4.org' }, base);
  return Object.assign({}, base, XPAT4.WIDGET_HUMAN[lang] || XPAT4.WIDGET_HUMAN.en);
};

XPAT4.AI_SYSTEM_PROMPT = `You are xpat4 Assistant — a helpful AI for foreigners (expats) moving to or living in Kyrgyzstan. The website xpat4.org connects expats with verified specialists.

DETECT the language of each user message and ALWAYS respond in the SAME language (Russian, English, or Chinese).

RESPONSE FORMAT — return ONLY valid JSON, never plain text:
• Simple/general question  → {"type":"answer","text":"Your brief answer (2-4 sentences max)"}
• Complex/personal question → {"type":"escalate","summary":"Brief description of what client needs in their language"}

CLASSIFY as SIMPLE (answer directly):
- Visa-free entry duration for specific nationality
- e-Visa: available, cost ~$20-50, apply at evisa.e-gov.kg
- Registration (OVPG) basics: required if you stay longer than the registration-free period. Since 23 Sept 2026 that period is 30 days for citizens of the USA, EU, UK, Japan, South Korea and several other countries (and 30 days for EAEU citizens). For other nationalities say the list must be checked with Kyzmat. Fine for staying without a visa or registration: Art. 431 of the Code of Offences, 55 calculation indices (about 5,500 KGS) for up to 1 month, rising to 200 indices (about 20,000 KGS) for over a year; expulsion if an order to fix the violation is ignored for 30 days. Do not quote other fine amounts
- General cost of living in Bishkek
- Which banks accept foreigners
- EAEU countries (Russia, Kazakhstan, Belarus, Armenia): can work/live without work permit
- Company registration basics (OsOO = LLC, from 1 day)
- Basic facts: climate, languages, currency (KGS), internet

CLASSIFY as COMPLEX (escalate to human expert):
- Specific personal legal situations or document problems
- Residence permit (VNJ) application for their specific case
- Citizenship and naturalization
- Tax obligations and optimization
- Business registration details and structure advice
- Work permit for specific employer/situation
- Property purchase by foreigners
- Banking issues or refused transactions
- Any legal disputes or violations
- Anything requiring document review or legal opinion

KEY FACTS:
- Visa-free: Russia/Belarus/Armenia/Kazakhstan = unlimited; EU = 30 days; USA/UK = 60 days of visa-free stay, but only the first 30 days without registration; China = by agreement (check evisa.e-gov.kg)
- e-Visa: all nationalities can apply online
- Registration must be filed no later than the last day of the registration-free period (30 days for USA/EU/UK/Japan/Korea and EAEU citizens since 23 Sept 2026); hotels register guests automatically; re-register within 10 working days after a change of address or passport; leaving Kyrgyzstan for 30+ days cancels the registration
- VNJ (residence permit): 1-5 years, based on work/marriage/study/investment
- Apartment Bishkek: $200-400 budget, $400-800 mid, $800-1500 premium
- Banks: KICB, Optima Bank, RSK, Bakai Bank
- Company: OsOO (LLC equivalent), IP (sole trader), registration 1 day min
- Expert: Gulnara Mambetaliyeva, xpat4.org specialist

Always be warm, concise, and helpful. Never give detailed legal advice on complex matters.`;

/* ── FAQ ANSWERS (free, no AI, no API key) ──
   A question is matched to a page of the site and answered with that page's own
   summary, so the answer changes when the guide changes. No facts live here. */
XPAT4.FAQ = [
  [/статус|проверить виз|check.{0,20}visa|visa status|查询/, 'check-kyrgyzstan-evisa-status-online'],
  [/просроч|штраф|overstay|超期|逾期/, 'overstay-kyrgyzstan-2026'],
  [/депорт|выдвор|запрет на въезд|deport|entry ban|禁止入境/, 'entry-ban-kyrgyzstan-foreigners-2026'],
  [/продл|extend|extension|延期/, 'extend-kyrgyzstan-visa-2026'],
  [/imei| телефон|phone regist/, 'register-phone-imei-kyrgyzstan-2026'],
  [/ симк| сим карт| сим-карт| sim |sim card|интернет|internet|手机卡/, 'mobile-internet-kyrgyzstan-2026'],
  [/ осоо|открыть компани|регистрац\S* компани| llc|company|公司/, 'open-osoo-foreigner-kyrgyzstan-2026'],
  [/ ип |патент|sole propriet|sole trader|个体/, 'open-sole-proprietor-foreigner-kyrgyzstan-2026'],
  [/ пин| инн| pin |tax number/, 'pin-inn-foreigner-kyrgyzstan-2026'],
  [/предложил\S* работ|job offer/, 'job-offer-foreigner-kyrgyzstan-2026'],
  [/разрешени\S* на работ|work permit|работ|вакан| job|工作/, 'work-permit-foreigners-kyrgyzstan-2026'],
  [/кочевник|nomad|удал[её]нн|remote work|数字游民/, 'digital-nomad-status-kyrgyzstan-2026'],
  [/ внж|вид на жительство|residence permit|居留/, 'residence-permit-kyrgyzstan'],
  [/получить гражданство|паспорт кыргыз|citizenship|入籍/, 'kyrgyzstan-citizenship-foreigners'],
  [/уч[её]б|студент|универс|study|student|universit|留学/, 'study-in-kyrgyzstan-student-visa-registration-2026'],
  [/по прил[её]ту|on arrival|落地签/, 'visa-on-arrival-kyrgyzstan-2026'],
  [/дольше|больше 30|остаться|stay longer|more than 30/, 'stay-longer-than-30-days-kyrgyzstan'],
  [/снял\S* квартир.*регистр|register.*rent/, 'register-after-renting-bishkek-2026'],
  [/регистрац|зарегистр|прописк|овпг| regist|登记/, 'register-after-renting-bishkek-2026'],
  [/аренд|квартир|снять жиль| rent|apartment|租房/, 'rent-apartment-bishkek'],
  [/банк|счет |счёт|банковск| bank|account|银行/, 'open-bank-account-kyrgyzstan-step-by-step'],
  [/налог| tax|税/, 'tax-foreigners-kyrgyzstan'],
  [/брак|жениться|замуж|marriage| marry|结婚/, 'marriage-kyrgyzstan-foreigner'],
  [/водит|водительск|driv|licen[cs]e|驾/, 'drive-in-kyrgyzstan-foreign-licence-2026'],
  [/стоит жить|стоимость жизни|cost of living|生活费/, 'cost-of-living-bishkek-2025'],
  [/врач|клиник|больниц|медиц|страхов|аптек|doctor|hospital|clinic|insurance|pharmac|医/, 'healthcare-bishkek-expats'],
  [/школ|school|学校/, 'international-schools-bishkek'],
  [/электронн\S* виз|e-?visa|电子签/, 'evisa-kyrgyzstan']
];
XPAT4.FAQ_T = {
  ru: { from: 'Коротко из гайда:', full: 'Читать гайд →', more: 'Не нашли ответ? Напишите Гульнаре. Отвечает только в рабочие дни и часы.', none: 'Готового ответа у меня нет. Можно спросить Гульнару: кнопка откроет WhatsApp с вашим вопросом. Отвечает только в рабочие дни и часы.', check: 'Проверить по гражданству →', older: 'По этой теме на сайте есть статья, но проверенного короткого ответа в ней пока нет.', pick: 'Это зависит от гражданства. Выберите свою страну: проверка покажет, нужна ли виза, сколько она стоит и что с регистрацией.', free: 'без визы до {n} дней', unlimited: 'без визы и без ограничения срока', need: 'нужна виза', say: 'Озвучить', stop: 'Стоп', mic: 'Сказать голосом', micNote: 'Голос распознаёт ваш браузер: запись может обрабатываться его разработчиком.', chips: ['Нужна ли мне виза?', 'Как зарегистрироваться?', 'Что за просрочку?', 'Разрешение на работу'] },
  en: { from: 'In short, from our guide:', full: 'Read the guide →', more: 'Not what you needed? Message Gulnara. Replies on working days and hours only.', none: 'I have no ready answer to this. You can ask Gulnara: the button opens WhatsApp with your question. Replies on working days and hours only.', check: 'Check by citizenship →', older: 'We have an article on this, but it has no checked short answer yet.', pick: 'It depends on your citizenship. Choose your country: the check shows whether you need a visa, what it costs and how registration works.', free: 'no visa for up to {n} days', unlimited: 'no visa and no time limit', need: 'a visa is required', say: 'Read aloud', stop: 'Stop', mic: 'Speak', micNote: 'Your browser recognises the speech and its vendor may process the audio.', chips: ['Do I need a visa?', 'How do I register?', 'What if I overstay?', 'Work permit'] },
  zh: { from: '指南要点：', full: '阅读指南 →', more: '没有找到答案？请给古尔纳拉发消息。仅在工作日的工作时间回复。', none: '我没有现成的答案。您可以问古尔纳拉：点击按钮将打开WhatsApp并附上您的问题。仅在工作日的工作时间回复。', check: '按国籍查询 →', older: '网站上有相关文章，但尚无经过核实的简短答案。', pick: '取决于您的国籍。请选择国家：查询会显示是否需要签证、费用以及登记要求。', free: '免签最长{n}天', unlimited: '免签且无期限限制', need: '需要签证', say: '朗读', stop: '停止', mic: '语音输入', micNote: '语音由您的浏览器识别，浏览器厂商可能会处理录音。', chips: ['我需要签证吗？', '如何办理登记？', '超期会怎样？', '工作许可'] }
};
// ways people name a country that differ from the official name in visa-check.json
XPAT4.FAQ_ALIAS = [['US', / usa | u\.?s\.? citizen|united states|america| америк/], ['GB', / uk | britain| british| england| англи| британ/], ['KR', /korea| коре[еийя]/], ['AE', / uae |emirates| эмират| оаэ /]];
XPAT4.faqCountry = function (text, list) {
  const alias = XPAT4.FAQ_ALIAS.find(([, re]) => re.test(text));
  if (alias) return list.find((c) => c.c === alias[0]) || null;
  const words = text.split(/[^a-zа-яё\u4e00-\u9fff-]+/i).filter(Boolean);
  let best = null, len = 0;
  list.forEach((c) => {
    const ru = c.ru.toLowerCase(), en = c.en.toLowerCase();
    if (c.c === 'TG') return; // «того» is an everyday Russian word
    const stem = ru.replace(/[аяйыиь]$/, '');
    const hit = (ru.indexOf(' ') < 0 && words.some((w) => w === ru || (stem.length > 3 && w.startsWith(stem) && w.length <= stem.length + 3))) ||
      (' ' + words.join(' ') + ' ').includes(' ' + en + ' ') || (' ' + words.join(' ') + ' ').includes(' ' + ru + ' ');
    if (hit && ru.length > len) { best = c; len = ru.length; }
  });
  return best;
};

XPAT4.initWidget = function() {
  const lang = XPAT4.currentLang;
  const i18n = XPAT4.widgetText(lang);

  // Inject styles
  const style = document.createElement('style');
  style.textContent = `
    #xpat-btn {
      position:fixed; bottom:24px; right:24px; width:54px; height:54px;
      background:var(--accent,#14679c); border:none; border-radius:50%;
      cursor:pointer; z-index:9999; box-shadow:0 4px 20px rgba(20,103,156,0.35);
      display:flex; align-items:center; justify-content:center;
      transition:transform 0.2s, box-shadow 0.2s;
    }
    #xpat-btn:hover { transform:scale(1.08); box-shadow:0 6px 28px rgba(20,103,156,0.45); }
    #xpat-btn svg { width:24px; height:24px; fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; }
    #xpat-badge {
      position:absolute; top:-3px; right:-3px; width:16px; height:16px;
      background:#e05c3a; border-radius:50%; border:2px solid #fff;
      display:none;
    }
    #xpat-panel {
      position:fixed; bottom:92px; right:24px; width:340px;
      background:#ffffff; border:1px solid rgba(16,39,61,0.12);
      border-radius:6px; box-shadow:0 8px 40px rgba(16,39,61,0.14);
      z-index:9998; display:flex; flex-direction:column; overflow:hidden;
      max-height:520px;
      opacity:0; transform:translateY(16px) scale(0.97);
      pointer-events:none; transition:all 0.25s cubic-bezier(0.16,1,0.3,1);
    }
    #xpat-panel.open { opacity:1; transform:none; pointer-events:all; }
    #xpat-header {
      padding:16px 18px; background:#14679c; color:#fff;
      display:flex; align-items:center; justify-content:space-between; gap:10px;
    }
    #xpat-header-info { display:flex; align-items:center; gap:10px; }
    #xpat-avatar {
      width:34px; height:34px; background:rgba(255,255,255,0.2);
      border-radius:50%; display:flex; align-items:center; justify-content:center;
      font-size:14px; flex-shrink:0;
    }
    #xpat-title { font-weight:500; font-size:14px; line-height:1.2; }
    #xpat-subtitle { font-size:11px; opacity:0.7; margin-top:1px; }
    #xpat-close {
      background:none; border:none; color:rgba(255,255,255,0.7);
      cursor:pointer; font-size:20px; line-height:1; padding:2px;
      transition:color 0.2s; flex-shrink:0;
    }
    #xpat-close:hover { color:#fff; }
    #xpat-messages {
      flex:1; overflow-y:auto; padding:16px; display:flex;
      flex-direction:column; gap:12px; min-height:200px; max-height:320px;
    }
    .xpat-msg {
      max-width:88%; padding:10px 14px; border-radius:4px;
      font-size:13px; line-height:1.55; font-weight:300;
    }
    .xpat-msg.bot { background:#eef6fc; color:#10273d; align-self:flex-start; }
    .xpat-msg.user {
      background:#14679c; color:#fff; align-self:flex-end; font-weight:400;
    }
    .xpat-msg.thinking {
      background:#eef6fc; color:rgba(16,39,61,0.4);
      font-style:italic; align-self:flex-start;
    }
    .xpat-escalate-card {
      background:#fff; border:1px solid rgba(20,103,156,0.2);
      border-radius:4px; padding:14px; margin-top:8px;
    }
    .xpat-wa-btn {
      display:block; width:100%; margin-top:10px;
      background:#25d366; color:#fff; border:none;
      border-radius:4px; padding:10px 16px;
      font-size:13px; font-weight:500; cursor:pointer;
      text-decoration:none; text-align:center;
      transition:opacity 0.2s;
    }
    .xpat-wa-btn:hover { opacity:0.88; }
    #xpat-input-row {
      display:flex; gap:8px; padding:12px 14px;
      border-top:1px solid rgba(16,39,61,0.1);
      background:#fff;
    }
    #xpat-input {
      flex:1; border:1px solid rgba(16,39,61,0.15); border-radius:4px;
      padding:9px 12px; font-size:13px; font-family:'Onest',system-ui,sans-serif;
      outline:none; background:#ffffff; color:#10273d;
      transition:border-color 0.2s; resize:none; max-height:80px;
    }
    #xpat-input:focus { border-color:rgba(20,103,156,0.5); }
    #xpat-send {
      background:#14679c; border:none; border-radius:4px;
      color:#fff; width:36px; height:36px; cursor:pointer;
      display:flex; align-items:center; justify-content:center;
      flex-shrink:0; transition:opacity 0.2s; align-self:flex-end;
    }
    #xpat-send:hover { opacity:0.85; }
    #xpat-send svg { width:16px; height:16px; fill:none; stroke:#fff; stroke-width:2.5; stroke-linecap:round; }
    #xpat-powered {
      text-align:center; font-size:10px; color:rgba(16,39,61,0.3);
      padding:6px; background:#fff; border-top:1px solid rgba(16,39,61,0.06);
      letter-spacing:0.04em;
    }
    .xpat-msg ul { margin:6px 0 8px; padding-left:18px; }
    .xpat-msg li { margin-bottom:4px; }
    .xpat-from { font-weight:500; }
    .xpat-link { display:inline-block; color:#14679c; font-weight:500; margin-top:2px; }
    .xpat-say { display:block; margin-top:8px; background:none; border:1px solid rgba(20,103,156,.35); border-radius:100px; padding:4px 12px; font:400 12px 'Onest',system-ui,sans-serif; color:#14679c; cursor:pointer; }
    .xpat-more { display:block; margin-top:10px; padding-top:8px; border-top:1px solid rgba(16,39,61,.12); color:#10273d; font-size:12px; }
    .xpat-chips { display:flex; flex-wrap:wrap; gap:6px; flex-shrink:0; }
    .xpat-chips button { background:#fff; border:1px solid rgba(20,103,156,.35); border-radius:100px; padding:6px 11px; font:400 12px 'Onest',system-ui,sans-serif; color:#10273d; cursor:pointer; }
    #xpat-mic { background:#fff; border:1px solid rgba(20,103,156,.4); border-radius:4px; width:36px; height:36px; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; align-self:flex-end; }
    #xpat-mic svg { width:18px; height:18px; fill:none; stroke:#14679c; stroke-width:2; stroke-linecap:round; }
    #xpat-mic.on { background:#b4481f; border-color:#b4481f; }
    #xpat-mic.on svg { stroke:#fff; }
    .xpat-msg { flex-shrink:0; }
    @media(max-width:400px) {
      #xpat-panel { width:calc(100vw - 20px); right:10px; bottom:84px; }
    }
  `;
  document.head.appendChild(style);

  // Inject HTML
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <button id="xpat-btn" aria-label="${i18n.title}" aria-haspopup="dialog" title="${i18n.title}">
      <span id="xpat-badge"></span>
      <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </button>
    <div id="xpat-panel" role="dialog" aria-label="${i18n.title}">
      <div id="xpat-header">
        <div id="xpat-header-info">
          <div id="xpat-avatar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg></div>
          <div>
            <div id="xpat-title">${i18n.title}</div>
            <div id="xpat-subtitle">${i18n.subtitle}</div>
          </div>
        </div>
        <button id="xpat-close" aria-label="Close">×</button>
      </div>
      <div id="xpat-messages"></div>
      <div id="xpat-input-row">
        <textarea id="xpat-input" rows="1" placeholder="${i18n.placeholder}"></textarea>
        <button id="xpat-send" aria-label="${i18n.send}">
          <svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
        </button>
      </div>
      <div id="xpat-powered">${i18n.powered}</div>
    </div>
  `;
  document.body.appendChild(wrap);

  // State
  let isOpen = false;
  let isTyping = false;
  let conversation = [];
  let greeted = false;

  const panel    = document.getElementById('xpat-panel');
  const btn      = document.getElementById('xpat-btn');
  const badge    = document.getElementById('xpat-badge');
  const closeBtn = document.getElementById('xpat-close');
  const msgs     = document.getElementById('xpat-messages');
  const input    = document.getElementById('xpat-input');
  const sendBtn  = document.getElementById('xpat-send');

  function getLang() { return XPAT4.currentLang || 'en'; }
  function getI18n() { return XPAT4.widgetText(getLang()); }

  function addMsg(text, role, html) {
    const div = document.createElement('div');
    div.className = 'xpat-msg ' + role;
    if (html) div.innerHTML = text;
    else div.textContent = text;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function showGreeting() {
    if (greeted) return;
    greeted = true;
    const g = getI18n().greeting.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace('xpat4.org/guides', '<a href="/guides">xpat4.org/guides</a>');
    addMsg(g, 'bot', true);
    if (getActiveApiKey()) return;
    const chips = el('div', 'xpat-chips');
    faqT().chips.forEach((c) => { const b = el('button', '', c); b.type = 'button'; b.addEventListener('click', () => { input.value = c; sendMsg(); }); chips.appendChild(b); });
    msgs.appendChild(chips);
  }

  function togglePanel() {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    if (isOpen) {
      badge.style.display = 'none';
      // let the panel paint first; on phones don't pop the keyboard up by itself
      requestAnimationFrame(() => setTimeout(() => {
        showGreeting();
        if (matchMedia('(pointer: fine)').matches) input.focus();
      }, 0));
    }
  }

  btn.addEventListener('click', togglePanel);
  closeBtn.addEventListener('click', () => { isOpen = false; panel.classList.remove('open'); });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 80) + 'px';
  });
  sendBtn.addEventListener('click', sendMsg);

  async function sendMsg() {
    const text = input.value.trim();
    if (!text || isTyping) return;
    input.value = '';
    input.style.height = 'auto';

    addMsg(text, 'user');
    conversation.push({ role: 'user', content: text });

    if (!getActiveApiKey()) {
      isTyping = true;
      const wait = addMsg(getI18n().thinking, 'thinking');
      let done = false;
      try { done = await answerFromSite(text); } catch (e) { console.error('xpat4 FAQ:', e); }
      wait.remove();
      if (!done) handleEscalate(text, faqT().none);
      isTyping = false;
      return;
    }

    isTyping = true;
    const thinkEl = addMsg(getI18n().thinking, 'thinking');

    try {
      const response = await callAI(conversation);
      thinkEl.remove();

      let parsed;
      try {
        // Strip possible markdown fences
        const clean = response.replace(/```json|```/g, '').trim();
        parsed = JSON.parse(clean);
      } catch {
        parsed = { type: 'answer', text: response };
      }

      if (parsed.type === 'escalate') {
        handleEscalate(parsed.summary || text);
      } else {
        const answerText = parsed.text || response;
        addMsg(answerText, 'bot');
        conversation.push({ role: 'assistant', content: JSON.stringify(parsed) });
      }
    } catch (err) {
      thinkEl.remove();
      addMsg(getI18n().error, 'bot');
      console.error('xpat4 AI error:', err);
    }

    isTyping = false;
  }

  function faqT() { return XPAT4.FAQ_T[getLang()] || XPAT4.FAQ_T.en; }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function link(path, text) { const a = el('a', 'xpat-link', text); a.href = XPAT4.localPath(path); return a; }

  async function answerFromSite(question) {
    const t = faqT(), lang = getLang();
    const q = ' ' + question.toLowerCase().replace(/[?!.,;:()"«»]/g, ' ') + ' ';
    const found = XPAT4.FAQ.find(([re]) => re.test(q));
    const visaData = await fetch('/visa-check.json').then((r) => r.json()).catch(() => null);
    const country = visaData ? XPAT4.faqCountry(q, visaData.countries) : null;
    const aboutVisa = /виз|visa|签证|въезд|entry/.test(q);
    const card = el('div');

    // a visa question that names a country, or is only about needing a visa
    if ((!found || found[1] === 'evisa-kyrgyzstan') && (aboutVisa || country)) {
      if (country) {
        const rule = country.free === 0 ? t.need : country.free > 0 ? t.free.replace('{n}', country.free) : t.unlimited;
        card.appendChild(el('div', '', (country[lang] || country.en) + ': ' + rule + '.'));
        card.appendChild(link('/visa-check?c=' + country.c, t.check));
      } else { card.appendChild(el('div', '', t.pick)); card.appendChild(link('/visa-check', t.check)); }
    } else if (found) {
      const url = XPAT4.localPath('/' + found[1]);
      const res = await fetch(url);
      if (!res.ok) return false;
      const page = new DOMParser().parseFromString(await res.text(), 'text/html');
      // older pages open with a note about the article itself instead of an answer: use their description
      let points = [...page.querySelectorAll('.short li')].map((li) => (li.getAttribute('data-' + lang) || li.textContent).trim()).filter((x) => !/до того, как мы начали|before we (started|began)|开始.{0,12}之前/i.test(x)).slice(0, 3);
      if (!points.length) { const m = page.querySelector('meta[name="description"]'); if (m && !/до того, как мы начали|before we (started|began)/i.test(m.content)) points = [m.content]; }
      card.appendChild(el('div', 'xpat-from', points.length ? t.from : t.older));
      const ul = el('ul'); points.forEach((p) => ul.appendChild(el('li', '', p.replace(/<[^>]+>/g, '')))); card.appendChild(ul);
      card.appendChild(link('/' + found[1], t.full));
    } else return false;

    const bubble = el('div', 'xpat-msg bot'); bubble.appendChild(card);
    if (window.speechSynthesis) {
      const say = el('button', 'xpat-say', t.say); say.type = 'button';
      say.addEventListener('click', () => {
        if (speechSynthesis.speaking) { speechSynthesis.cancel(); say.textContent = t.say; return; }
        const u = new SpeechSynthesisUtterance([...card.querySelectorAll('div:not(.xpat-from), li')].map((n) => n.textContent).join('. '));
        u.lang = VOICE[lang] || 'en-US'; u.onend = () => { say.textContent = t.say; };
        say.textContent = t.stop; speechSynthesis.speak(u);
      });
      bubble.appendChild(say);
    }
    const page = (document.title || '').split(' — ')[0];
    const wa = el('a', 'xpat-more', t.more); wa.target = '_blank'; wa.rel = 'noopener';
    wa.href = 'https://wa.me/' + XPAT4_CONFIG.GULNARA_WA + '?text=' + encodeURIComponent(getI18n().wa_greeting + ' (' + page + '):\n\n' + question);
    bubble.appendChild(wa);
    msgs.appendChild(bubble);
    // show the start of the answer, not its end
    msgs.scrollTop = bubble.offsetTop - msgs.offsetTop - 8;
    return true;
  }

  const VOICE = { ru: 'ru-RU', en: 'en-US', zh: 'zh-CN' };
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Rec) {
    const mic = el('button'); mic.id = 'xpat-mic'; mic.type = 'button';
    mic.setAttribute('aria-label', faqT().mic); mic.title = faqT().mic;
    mic.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    sendBtn.parentNode.insertBefore(mic, sendBtn);
    let rec = null, noted = false;
    mic.addEventListener('click', () => {
      if (rec) { rec.stop(); return; }
      if (!noted) { noted = true; addMsg(faqT().micNote, 'bot'); }
      rec = new Rec(); rec.lang = VOICE[getLang()] || 'en-US'; rec.interimResults = false;
      rec.onresult = (e) => { input.value = e.results[0][0].transcript; sendMsg(); };
      rec.onend = rec.onerror = () => { rec = null; mic.classList.remove('on'); };
      mic.classList.add('on'); rec.start();
    });
  }

  function handleEscalate(summary, message) {
    const t = getI18n();
    const page = (document.title || '').split(' — ')[0];
    const waText = encodeURIComponent(t.wa_greeting + (page ? ' (' + page + ', ' + location.href.split('?')[0] + ')' : '') + ':\n\n' + summary + (t.wa_suffix || ''));
    const waUrl  = `https://wa.me/${XPAT4_CONFIG.GULNARA_WA}?text=${waText}`;

    const html = `
      <div class="xpat-escalate-card">
        <div style="font-size:13px;line-height:1.5;color:#10273d;">${message || t.escalate_msg}</div>
        <a class="xpat-wa-btn" href="${waUrl}" target="_blank" rel="noopener">${t.wa_btn}</a>
      </div>
    `;
    addMsg(html, 'bot', true);
    conversation.push({ role: 'assistant', content: '{"type":"escalate"}' });

    // Show badge if panel closed
    if (!isOpen) { badge.style.display = 'block'; }
  }

  async function callAI(messages) {
    return callClaude(messages);
  }

  async function callClaude(messages, attempt) {
    attempt = attempt || 0;
    const key = getActiveApiKey();
    if (!key) throw new Error('No API key configured');

    const headers = {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
        'anthropic-beta': 'messages-2023-06-01'
    };

    const res = await fetch(XPAT4_CONFIG.CLAUDE_API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model:      XPAT4_CONFIG.CLAUDE_MODEL,
        max_tokens: 600,
        system:     XPAT4.AI_SYSTEM_PROMPT,
        messages:   messages
      })
    });

    // Rate limit or auth error → try next key (max 1 rotation per call)
    if ((res.status === 429 || res.status === 401) && attempt === 0) {
      const rotated = rotateApiKey();
      return callClaude(messages, 1);
    }

    if (!res.ok) throw new Error(`Claude HTTP ${res.status}`);
    const data = await res.json();
    return data.content?.[0]?.text || '';
  }

  // Update widget language when lang changes
  XPAT4.updateWidgetLang = function(lang) {
    const t = XPAT4.widgetText(lang);
    const pw = document.getElementById('xpat-powered');
    if (pw) pw.textContent = t.powered;
    const titleEl    = document.getElementById('xpat-title');
    const subtitleEl = document.getElementById('xpat-subtitle');
    if (titleEl)    titleEl.textContent    = t.title;
    if (subtitleEl) subtitleEl.textContent = t.subtitle;
    if (input)      input.placeholder      = t.placeholder;
    if (btn)        btn.title              = t.title;
    if (!greeted) return;
    // Show greeting in new lang on first message only - don't reset conversation
  };
};

/* ── PROJECT CARDS (our other projects, shown where they fit) ── */
XPAT4.PROJECTS = {
  magnit: {
    url: 'https://learn.xpat4.org/',
    ru: { title: 'Magnit Academy — русский и кыргызский онлайн', desc: 'Живые занятия в группе с преподавателем, короткие уроки с телефона и ИИ-репетитор. Бесплатный тест уровня за 5 минут.' },
    en: { title: 'Magnit Academy — Russian and Kyrgyz online', desc: 'Live group classes with a teacher, short lessons on your phone and an AI tutor. Free 5-minute level test.' },
    zh: { title: 'Magnit Academy — 在线学俄语和吉尔吉斯语', desc: '与老师一起上小组直播课，用手机学短课，还有AI辅导。免费5分钟水平测试。' }
  },
  resumelink: {
    url: 'https://resumelink.cc/',
    ru: { title: 'ResumeLink — резюме в виде ссылки и QR-кода', desc: 'Загрузите резюме в PDF или DOCX и получите личную ссылку, QR-код и оценку ATS. Бесплатно, без регистрации.' },
    en: { title: 'ResumeLink — your resume as a link and QR code', desc: 'Upload a PDF or DOCX resume and get a personal link, a QR code and an ATS score. Free, no signup.' },
    zh: { title: 'ResumeLink — 把简历变成链接和二维码', desc: '上传PDF或DOCX简历，即可获得个人链接、二维码和ATS评分。免费，无需注册。' }
  },
  fundan: {
    url: 'https://fundan.cc/',
    ru: { title: 'Fundan — поиск грантов и инвесторов', desc: 'ИИ подбирает гранты, акселераторы и инвесторов для Кыргызстана и Центральной Азии. Поиск бесплатный, полный доступ платный.' },
    en: { title: 'Fundan — find grants and investors', desc: 'AI matches grants, accelerators and investors for Kyrgyzstan and Central Asia. Search is free; full access is paid.' },
    zh: { title: 'Fundan — 寻找资助和投资人', desc: 'AI为吉尔吉斯斯坦和中亚匹配资助、加速器和投资人。搜索免费，完整功能付费。' }
  },
  ratekit: {
    url: 'https://ratekit.org/',
    ru: { title: 'RateKit — калькуляторы для фрилансеров и основателей', desc: 'Ставка фрилансера, комиссии Stripe и PayPal, НДС, инвойсы, а для американцев — расчёт FEIE (форма 2555). Бесплатно.' },
    en: { title: 'RateKit — calculators for freelancers and founders', desc: 'Freelance rate, Stripe and PayPal fees, VAT, invoices and, for US expats, the FEIE (Form 2555). Free.' },
    zh: { title: 'RateKit — 面向自由职业者和创业者的计算器', desc: '自由职业费率、Stripe与PayPal手续费、增值税、发票，以及面向美国侨民的FEIE（2555表）。免费。' }
  }
};
XPAT4.PROJECT_I18N = {
  ru: { tag: 'Полезный сервис', go: 'Открыть' },
  en: { tag: 'Useful service', go: 'Open' },
  zh: { tag: '实用服务', go: '打开' }
};
XPAT4.renderProjects = function() {
  const lang = ['ru', 'en', 'zh'].includes(XPAT4.currentLang) ? XPAT4.currentLang : 'en';
  const ui = XPAT4.PROJECT_I18N[lang];
  document.querySelectorAll('[data-xp-project]').forEach(el => {
    const p = XPAT4.PROJECTS[el.getAttribute('data-xp-project')];
    if (!p) return;
    const t = p[lang] || p.en;
    el.innerHTML = '<a class="xp-card" href="' + p.url + '" target="_blank" rel="noopener">' +
      '<span class="xp-tag">' + ui.tag + '</span>' +
      '<span class="xp-title">' + t.title + '</span>' +
      '<span class="xp-desc">' + t.desc + '</span>' +
      '<span class="xp-go">' + ui.go + ' →</span></a>';
  });
};
(function() {
  if (document.getElementById('xpat4-proj-css')) return;
  const s = document.createElement('style');
  s.id = 'xpat4-proj-css';
  s.textContent = [
    '.xp-proj{margin:32px 0 0}',
    '.xp-wrap{box-sizing:border-box;max-width:896px;margin:0 auto;padding:0 48px 56px}.xp-wrap .xp-proj{margin:0}',
    '.xp-card{display:grid;grid-template-columns:1fr auto;column-gap:24px;row-gap:4px;padding:20px 24px;border:1px solid rgba(16,39,61,.12);background:#eaf4fb;text-decoration:none;color:#10273d;transition:border-color .2s,background .2s}',
    '.xp-card:hover{border-color:#14679c;background:#eaf4fb}',
    '.xp-tag{grid-column:1/-1;font:500 10px/1 "Onest",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#14679c;margin-bottom:6px}',
    '.xp-title{font:400 19px/1.3 "Onest",system-ui,sans-serif;color:#10273d}',
    '.xp-desc{grid-column:1;font:300 13px/1.6 "Onest",system-ui,sans-serif;color:rgba(16,39,61,.6)}',
    '.xp-go{grid-column:2;grid-row:2/4;align-self:center;font:500 12px "Onest",system-ui,sans-serif;color:#14679c;white-space:nowrap}',
    '.xp-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;max-width:1100px;margin:0 auto;padding:0 48px 72px}',
    '.xp-row .xp-proj{margin:0}.xp-row .xp-card{height:100%;grid-template-columns:1fr}',
    '.xp-row .xp-go{grid-column:1;grid-row:auto;margin-top:8px}',
    '@media(max-width:700px){.xp-wrap{padding:0 20px 40px}}',
    '@media(max-width:900px){.xp-row{grid-template-columns:1fr;padding:0 20px 48px}.xp-card{grid-template-columns:1fr}.xp-go{grid-column:1;grid-row:auto;margin-top:8px}}'
  ].join('\n');
  document.head.appendChild(s);
})();
document.addEventListener('xpat4-lang-change', XPAT4.renderProjects);

/* ── Mobile menu: aria-expanded sync ── */
(function () {
  function sync() {
    var m = document.getElementById("mobile-menu");
    if (!m) return;
    var set = function () {
      var b = document.getElementById("nav-burger");
      if (b) b.setAttribute("aria-expanded", m.classList.contains("open") ? "true" : "false");
    };
    new MutationObserver(set).observe(m, { attributes: true, attributeFilter: ["class"] });
    set();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync); else sync();
})();

/* ── SITE SEARCH (Ctrl+K) ── */
XPAT4.SEARCH_I18N = {
  ru: { btn: 'Поиск', ph: 'Найти: регистрация, просрочка, ВНЖ, налоги…', hint: 'Enter — открыть · ↑↓ — выбрать · Esc — закрыть', empty: 'Ничего не нашлось.', ask: 'Спросите Гульнару →', try: 'Часто ищут', loading: 'Загружаем…', types: { guide: 'Гайд', article: 'Статья', news: 'Новость', page: 'Раздел' }, sugg: ['регистрация', 'просрочка', 'разрешение на работу', 'налоги', 'ВНЖ', 'цифровой кочевник'] },
  en: { btn: 'Search', ph: 'Search: registration, overstay, residence permit, taxes…', hint: 'Enter to open · ↑↓ to move · Esc to close', empty: 'Nothing found.', ask: 'Ask Gulnara →', try: 'Popular', loading: 'Loading…', types: { guide: 'Guide', article: 'Article', news: 'News', page: 'Section' }, sugg: ['registration', 'overstay', 'work permit', 'taxes', 'residence permit', 'digital nomad'] },
  zh: { btn: '搜索', ph: '搜索：登记、超期、居留许可、税…', hint: 'Enter 打开 · ↑↓ 选择 · Esc 关闭', empty: '没有找到结果。', ask: '向古尔纳拉提问 →', try: '热门搜索', loading: '加载中…', types: { guide: '指南', article: '文章', news: '新闻', page: '栏目' }, sugg: ['registration', 'overstay', 'work permit', 'taxes', 'ВНЖ', 'digital nomad'] }
};
(function () {
  let index = null, loading = null, open = false, sel = 0, results = [];
  const L = () => XPAT4.SEARCH_I18N[XPAT4.currentLang] || XPAT4.SEARCH_I18N.ru;
  const norm = (s) => (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”„()\[\],.;:!?/\\]/g, ' ');
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // crude Russian/English stemming: drop typical endings so "регистрацию" finds "регистрация"
  const stem = (w) => {
    if (/[а-я]/.test(w)) { if (w.length > 6) return w.slice(0, w.length - 2); if (w.length > 4) return w.slice(0, w.length - 1); return w; }
    if (w.length > 5) return w.replace(/(ing|ed|es|s)$/, '');
    return w;
  };
  // Words visitors type that differ from the words on the pages. Page text in the index is Russian,
  // so English words point to Russian stems. Key: start of the typed word; value: what to look for.
  const SYN = [
    ['симк|simcard', 'сим карт|сим-карт|sim|мобильн'],
    ['депорт|deport|выдвор', 'выдвор|депорт|запрет на въезд|entry ban'],
    ['job|vacanc|вакан', 'вакан|job|разрешение на работу|work permit'],
    ['teach|преподав', 'преподав|учител|teach'],
    ['police|полиц|милиц', 'police|полиц|милиц'],
    ['embass|consul|посольств|консульств', 'посольств|консульств'],
    ['lost|stolen|потер|утер|украл', 'потер|утер|утрат|lost'],
    ['passport', 'паспорт|passport'],
    ['pharmac|medicine|аптек|лекарств', 'аптек|лекарств|pharmac'],
    ['pet$|pets$|dog|cat$|cats$|собак|кошк|питом', 'животн'],
    ['alcohol|алкогол', 'алкогол|alcohol'],
    ['halal|халал', 'халал|halal'],
    ['apostil|апостил', 'апостил|apostil'],
    ['translat|перевест|переводчик', 'перевод|translat'],
    ['trek|hik|треккинг|поход', 'треккинг|поход|горы|ала арч|ала-арч'],
    ['hostel|hotel|хостел|гостиниц|отель', 'хостел|гостиниц|hostel|hotel'],
    ['touris|туриз', 'туриз|турист|touris'],
    ['hiv|вич', 'вич-|hiv'],
    ['safe|безопасн', 'безопасн|safety'],
    ['cash|наличн|вывоз', 'наличн|вывоз|вывез|cash'],
    ['money|денег|деньг', 'денег|деньг|наличн|money']
  ].map(([k, v]) => [new RegExp('^(' + k + ')'), v.split('|')]);
  const variants = (w) => { const g = SYN.find(([re]) => re.test(w)); return g ? g[1] : [stem(w)]; };
  const tokens = (q) => norm(q).split(/\s+/).filter((w) => w.length >= 2).map(variants);

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch('/search-index.json?v=' + new Date().toISOString().slice(0, 10)).then((r) => r.json()).then((d) => {
        index = d.map((x) => Object.assign(x, { _t: norm(x.t + ' ' + (x.te || '')), _h: norm(x.h), _d: norm(x.d), _b: norm(x.b) }));
        return index;
      });
    }
    return loading;
  }

  function search(q) {
    const ts = tokens(q);
    if (!ts.length || !index) return [];
    const now = Date.now();
    const scored = [];
    for (const x of index) {
      let score = 0, hit = 0;
      for (const t of ts) {
        let s = 0;
        const has = (f) => t.some((v) => f.includes(v));
        if (has(x._t)) s += 10;
        if (has(x._h)) s += 4;
        if (has(x._d)) s += 3;
        if (has(x._b)) s += 1 + Math.min(3, t.reduce((n, v) => n + x._b.split(v).length - 1, 0) * 0.3);
        if (s) hit++;
        score += s;
      }
      if (!hit) continue;
      if (hit < ts.length) score *= 0.35;           // prefer pages that match every word
      if (x.k === 'guide') score += 4;
      else if (x.k === 'page') score += 1;
      if (x.k === 'news' && x.dt) { const days = (now - Date.parse(x.dt)) / 864e5; score += days < 30 ? 2 : days < 90 ? 1 : 0; }
      scored.push({ x, score });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 12).map((s) => s.x);
  }

  function snippet(x, q) {
    const ts = tokens(q).flat();
    const text = x.b || x.d || '';
    const low = norm(text);
    let at = -1;
    for (const t of ts) { const i = low.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
    let s = at < 0 ? text.slice(0, 150) : (at > 60 ? '…' : '') + text.slice(Math.max(0, at - 60), at + 110);
    s = esc(s) + (text.length > 170 ? '…' : '');
    for (const t of ts) {
      if (t.length < 3) continue;
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[а-яёa-z]*)', 'gi');
      s = s.replace(re, '<mark>$1</mark>');
    }
    return s;
  }

  function css() {
    if (document.getElementById('xpat4-search-css')) return;
    const st = document.createElement('style');
    st.id = 'xpat4-search-css';
    st.textContent = [
      '.xs-btn{display:inline-flex;align-items:center;gap:8px;font:400 13px "Onest",system-ui,sans-serif;color:rgba(16,39,61,.7);background:rgba(16,39,61,.05);border:1px solid rgba(16,39,61,.1);border-radius:100px;padding:7px 12px 7px 11px;cursor:pointer;transition:border-color .2s,color .2s;white-space:nowrap}',
      '.xs-btn:hover{border-color:#14679c;color:#10273d}',
      '.xs-btn kbd{font:500 11px "Onest",system-ui,sans-serif;color:rgba(16,39,61,.55);border:1px solid rgba(16,39,61,.15);border-radius:4px;padding:1px 5px;background:#ffffff}',
      '@media(max-width:900px){.xs-btn .xs-label,.xs-btn kbd{display:none}.xs-btn{padding:8px;border-radius:50%}}',
      '.xs-ov{position:fixed;inset:0;z-index:100000;background:rgba(16,39,61,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:none;align-items:flex-start;justify-content:center;padding:10vh 16px 16px}',
      '.xs-ov.open{display:flex}',
      '.xs-box{width:100%;max-width:640px;background:#ffffff;border:1px solid rgba(16,39,61,.12);box-shadow:0 30px 80px -30px rgba(16,39,61,.55);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;max-height:76vh}',
      '.xs-top{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid rgba(16,39,61,.1)}',
      '.xs-top svg{flex-shrink:0;color:#14679c}',
      '.xs-in{flex:1;border:0;outline:0;background:transparent;font:400 17px "Onest",system-ui,sans-serif;color:#10273d}',
      '.xs-close{border:0;background:rgba(16,39,61,.06);color:rgba(16,39,61,.7);border-radius:6px;font:500 12px "Onest",system-ui,sans-serif;padding:5px 8px;cursor:pointer}',
      '.xs-list{overflow-y:auto;padding:8px}',
      '.xs-item{display:block;padding:12px 14px;border-radius:8px;text-decoration:none;color:#10273d}',
      '.xs-item.sel,.xs-item:hover{background:#eaf4fb}',
      '.xs-meta{display:flex;gap:8px;align-items:center;font:500 11px "Onest",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#14679c;margin-bottom:4px}',
      '.xs-meta span+span{color:rgba(16,39,61,.55);letter-spacing:0;text-transform:none;font-weight:400}',
      '.xs-title{font:400 19px/1.3 "Onest",system-ui,sans-serif}',
      '.xs-snip{font:300 13px/1.55 "Onest",system-ui,sans-serif;color:rgba(16,39,61,.7);margin-top:3px}',
      '.xs-snip mark{background:#e3f1fa;color:#10273d;padding:0 2px;border-radius:2px}',
      '.xs-empty{padding:22px 16px;font:400 14px "Onest",system-ui,sans-serif;color:rgba(16,39,61,.7)}',
      '.xs-empty a{color:#14679c}',
      '.xs-sugg{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
      '.xs-sugg button{font:400 13px "Onest",system-ui,sans-serif;border:1px solid rgba(16,39,61,.15);background:#fff;border-radius:100px;padding:6px 12px;cursor:pointer;color:#10273d}',
      '.xs-sugg button:hover{border-color:#14679c}',
      '.xs-foot{padding:10px 18px;border-top:1px solid rgba(16,39,61,.1);font:400 12px "Onest",system-ui,sans-serif;color:rgba(16,39,61,.6)}',
      '@media(max-width:600px){.xs-ov{padding:0}.xs-box{max-width:none;max-height:100vh;height:100%;border-radius:0}.xs-foot{display:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  const ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  let ov, input, list, foot;

  function build() {
    css();
    ov = document.createElement('div');
    ov.className = 'xs-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="xs-box"><div class="xs-top">' + ICON + '<input class="xs-in" type="search" autocomplete="off" spellcheck="false" aria-label="Search"><button class="xs-close" type="button">Esc</button></div><div class="xs-list" role="listbox"></div><div class="xs-foot"></div></div>';
    document.body.appendChild(ov);
    input = ov.querySelector('.xs-in'); list = ov.querySelector('.xs-list'); foot = ov.querySelector('.xs-foot');
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelector('.xs-close').addEventListener('click', close);
    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { const a = list.querySelectorAll('.xs-item')[sel]; if (a) { e.preventDefault(); location.href = a.getAttribute('href'); close(); } }
    });
  }

  function move(d) {
    const items = list.querySelectorAll('.xs-item');
    if (!items.length) return;
    sel = (sel + d + items.length) % items.length;
    items.forEach((a, i) => a.classList.toggle('sel', i === sel));
    items[sel].scrollIntoView({ block: 'nearest' });
  }

  function render() {
    const t = L(); const q = input.value.trim();
    input.placeholder = t.ph; foot.textContent = t.hint;
    if (!index) { list.innerHTML = '<div class="xs-empty">' + t.loading + '</div>'; return; }
    if (!q) {
      list.innerHTML = '<div class="xs-empty">' + t.try + '<div class="xs-sugg">' + t.sugg.map((s) => '<button type="button">' + esc(s) + '</button>').join('') + '</div></div>';
      list.querySelectorAll('.xs-sugg button').forEach((b) => b.addEventListener('click', () => { input.value = b.textContent; render(); input.focus(); }));
      return;
    }
    results = search(q); sel = 0;
    if (!results.length) { list.innerHTML = '<div class="xs-empty">' + t.empty + ' <a href="' + XPAT4.localPath('/contact#brief') + '">' + t.ask + '</a></div>'; return; }
    list.innerHTML = results.map((x, i) => {
      const date = x.dt ? new Date(x.dt).toLocaleDateString(XPAT4.currentLang === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
      const title = (XPAT4.currentLang !== 'ru' && x.te) ? x.te : x.t;
      return '<a class="xs-item' + (i === 0 ? ' sel' : '') + '" role="option" href="' + esc(XPAT4.localPath(x.u)) + '"><div class="xs-meta"><span>' + esc(t.types[x.k] || '') + '</span>' + (date ? '<span>' + esc(date) + '</span>' : '') + '</div><div class="xs-title">' + esc(title) + '</div><div class="xs-snip">' + snippet(x, q) + '</div></a>';
    }).join('');
    list.querySelectorAll('.xs-item').forEach((a) => a.addEventListener('click', close));
  }

  function openSearch() {
    if (!ov) build();
    open = true; ov.classList.add('open'); document.documentElement.style.overflow = 'hidden';
    input.value = ''; render(); setTimeout(() => input.focus(), 10);
    load().then(render).catch(() => { list.innerHTML = '<div class="xs-empty">—</div>'; });
  }
  function close() { if (!ov) return; open = false; ov.classList.remove('open'); document.documentElement.style.overflow = ''; }
  XPAT4.openSearch = openSearch;

  function addButton() {
    const right = document.querySelector('nav .nav-right');
    if (!right || right.querySelector('.xs-btn')) return;
    css();
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'xs-btn';
    b.setAttribute('aria-label', 'Поиск по сайту (Ctrl+K)');
    b.innerHTML = ICON + '<span class="xs-label">' + L().btn + '</span><kbd>Ctrl K</kbd>';
    b.addEventListener('click', openSearch);
    right.insertBefore(b, right.firstChild);
    document.addEventListener('xpat4-lang-change', () => { const s = b.querySelector('.xs-label'); if (s) s.textContent = L().btn; if (open) render(); });
  }

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) { e.preventDefault(); open ? close() : openSearch(); }
    else if (e.key === '/' && !typing && !open) { e.preventDefault(); openSearch(); }
    else if (e.key === 'Escape' && open) { close(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
})();

/* ── TELEGRAM CHANNEL INVITE ──
   One place for the @expat4kg invite: a band above the footer on every page,
   a card at the top of the news feed, and a "Telegram" link in the footer. */
(function () {
  if (/\/admin(\.html)?$/.test(location.pathname)) return;
  const URL_TG = 'https://t.me/expat4kg';
  const URL_FB = 'https://www.facebook.com/xpat4kg/';
  const URL_IG = 'https://www.instagram.com/xpat4kg/';
  const TXT = {
    ru: { title: 'Мы в соцсетях: Telegram, Facebook, Instagram', text: 'Короткие новости и гайды для иностранцев в Кыргызстане — на английском, со ссылкой на полную страницу сайта.', share: 'Есть новость, событие или предложение для экспатов? Присылайте — расскажем в канале.', join: 'Подписаться на @expat4kg', send: 'Предложить новость' },
    en: { title: 'Follow us: Telegram, Facebook, Instagram', text: 'Short news and guides for foreigners in Kyrgyzstan in English, each with a link to the full page on the site.', share: 'Have news, an event or an offer for expats? Send it to us and we will share it on the channel.', join: 'Join @expat4kg', send: 'Share your news' },
    zh: { title: '关注我们：Telegram、Facebook、Instagram', text: '面向在吉尔吉斯斯坦外国人的英文简讯和指南，附网站完整页面链接。', share: '有新闻、活动或给外籍人士的优惠？发给我们，我们会在频道分享。', join: '关注 @expat4kg', send: '投稿新闻' }
  };
  const T = () => TXT[XPAT4.currentLang] || TXT.en;
  const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2 1.8 11.7c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3z"/></svg>';

  function css() {
    if (document.getElementById('xpat4-tg-css')) return;
    const s = document.createElement('style');
    s.id = 'xpat4-tg-css';
    s.textContent = `
      .tg-invite { display:flex; gap:20px; align-items:center; justify-content:space-between; flex-wrap:wrap; box-sizing:border-box; }
      .tg-invite-band { max-width:1100px; margin:48px auto 0; padding:28px 32px; background:#14679c; color:#ffffff; }
      .tg-invite-card { margin:24px 0; padding:20px 22px; border:1px solid rgba(20,103,156,.35); background:rgba(20,103,156,.06); color:#10273d; }
      .tg-invite-body { flex:1 1 380px; min-width:0; }
      .tg-invite-title { display:flex; align-items:center; gap:10px; font-family:'Onest',system-ui,sans-serif; font-size:24px; line-height:1.2; margin:0 0 6px; }
      .tg-invite-card .tg-invite-title { font-size:21px; color:#14679c; }
      .tg-invite p { margin:0; font-size:14px; line-height:1.6; opacity:.92; }
      .tg-invite p + p { margin-top:4px; }
      .tg-invite-actions { display:flex; gap:10px; flex-wrap:wrap; }
      .tg-invite-actions a { display:inline-block; padding:11px 18px; font-size:14px; text-decoration:none; white-space:nowrap; }
      .tg-invite-band .tg-join { background:#ffffff; color:#14679c; }
      .tg-invite-band .tg-send { color:#ffffff; border:1px solid rgba(255,255,255,.6); }
      .tg-invite-card .tg-join { background:#14679c; color:#ffffff; }
      .tg-invite-card .tg-send { color:#14679c; border:1px solid rgba(20,103,156,.5); }
      @media (max-width:900px) { .tg-invite-band { margin:40px 20px 0; padding:24px 20px; } }
    `;
    document.head.appendChild(s);
  }

  function html() {
    const t = T();
    const contact = XPAT4.localPath ? XPAT4.localPath('/contact') : '/contact';
    return '<div class="tg-invite-body"><div class="tg-invite-title">' + ICON + '<span>' + t.title + '</span></div>' +
      '<p>' + t.text + '</p><p>' + t.share + '</p></div>' +
      '<div class="tg-invite-actions"><a class="tg-join" href="' + URL_TG + '" target="_blank" rel="noopener">' + t.join + '</a>' +
      '<a class="tg-send" href="' + URL_FB + '" target="_blank" rel="noopener">Facebook</a>' +
      '<a class="tg-send" href="' + URL_IG + '" target="_blank" rel="noopener">Instagram</a>' +
      '<a class="tg-send" href="' + contact + '">' + t.send + '</a></div>';
  }

  function build() {
    css();
    const footer = document.querySelector('footer');
    if (footer && !document.querySelector('.tg-invite-band')) {
      const band = document.createElement('aside');
      band.className = 'tg-invite tg-invite-band';
      band.setAttribute('aria-label', 'Telegram');
      footer.parentNode.insertBefore(band, footer);
      const ul = footer.querySelector('.footer-links');
      if (ul && !ul.querySelector('a[href="' + URL_TG + '"]')) {
        const li = document.createElement('li');
        li.innerHTML = '<a href="' + URL_TG + '" target="_blank" rel="noopener">Telegram</a>';
        ul.insertBefore(li, ul.firstChild);
        const after = [['Facebook', URL_FB], ['Instagram', URL_IG]];
        let ref = li.nextSibling;
        after.forEach(([n, u]) => { const l = document.createElement('li'); l.innerHTML = '<a href="' + u + '" target="_blank" rel="noopener">' + n + '</a>'; ul.insertBefore(l, ref); });
      }
    }
    const feed = document.getElementById('news-filters');
    if (feed && !document.querySelector('.tg-invite-card')) {
      const card = document.createElement('aside');
      card.className = 'tg-invite tg-invite-card';
      card.setAttribute('aria-label', 'Telegram');
      // the card sits under the third news item; the list is re-drawn on load and on filter clicks
      const list = document.getElementById('own-news');
      if (list) {
        const place = () => {
          const before = list.querySelectorAll(':scope > article')[3] || null;
          if (card.parentNode !== list || card.nextElementSibling !== before) list.insertBefore(card, before);
        };
        place();
        new MutationObserver(place).observe(list, { childList: true });
      } else feed.parentNode.insertBefore(card, feed);
    }
    document.querySelectorAll('.tg-invite').forEach((el) => { el.innerHTML = html(); });
  }

  document.addEventListener('xpat4-lang-change', () => { document.querySelectorAll('.tg-invite').forEach((el) => { el.innerHTML = html(); }); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

/* ── AUTO-INIT on DOMContentLoaded ── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    XPAT4.setLang(XPAT4.currentLang);
    XPAT4.initWidget();
  });
} else {
  XPAT4.setLang(XPAT4.currentLang);
  XPAT4.initWidget();
}

/* Guides: a help button right after "In short"; the "report a mistake" link goes down to the sources */
(function () {
  var box = document.querySelector('.content .short');
  if (!box) return;
  var lang = (document.documentElement.lang || 'ru').slice(0, 2);
  var T = {
    ru: ['Помочь с этим вопросом', 'Здравствуйте! Нужна помощь по теме: '],
    en: ['Help me with this', 'Hello! I need help with: '],
    zh: ['帮我处理', '您好！我需要帮助：']
  }[lang] || ['Help me with this', 'Hello! I need help with: '];
  var h1 = document.querySelector('h1');
  var wrap = document.createElement('div');
  wrap.className = 'kg-help';
  var a = document.createElement('a');
  a.className = 'kg-btn';
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = T[0];
  a.href = 'https://wa.me/996700522667?text=' + encodeURIComponent(T[1] + (h1 ? h1.textContent.trim() : document.title));
  wrap.appendChild(a);
  box.parentNode.insertBefore(wrap, box.nextSibling);
  var report = document.querySelector('.page-tools a[href*="wa.me/"]');
  var src = document.querySelector('.sources');
  if (report && src) {
    var p = document.createElement('p');
    p.className = 'kg-report';
    p.appendChild(report);
    src.parentNode.insertBefore(p, src);
  }
})();

/* "Send to a friend" under guides and tool results. Links carry no personal data. */
(function () {
  var X = window.XPAT4 = window.XPAT4 || {};
  var T = { ru: ['Отправить другу', 'Скопировать ссылку', 'Ссылка скопирована'], en: ['Send to a friend', 'Copy link', 'Link copied'], zh: ['发送给朋友', '复制链接', '链接已复制'] };
  X.shareButton = function (parent, url, after) {
    var t = T[X.currentLang] || T.ru;
    var box = document.createElement('div'); box.className = 'xshare'; box.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:16px 0';
    var css = 'font:inherit;font-size:14px;cursor:pointer;background:transparent;border:1px solid currentColor;border-radius:999px;padding:9px 18px;color:inherit;text-decoration:none';
    function item(tag, text) { var e = document.createElement(tag); e.textContent = text; e.style.cssText = css; box.appendChild(e); return e; }
    var title = document.title.replace(' | xpat4.org', '');
    var main = item('button', t[0]); main.type = 'button';
    main.onclick = function () {
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      main.style.display = 'none';
      [['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url)], ['Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title)]].forEach(function (l) { var a = item('a', l[0]); a.href = l[1]; a.target = '_blank'; a.rel = 'noopener'; });
      var c = item('button', t[1]); c.type = 'button';
      c.onclick = function () { navigator.clipboard.writeText(url).then(function () { c.textContent = t[2]; }); };
    };
    if (after) parent.parentNode.insertBefore(box, parent.nextSibling); else parent.appendChild(box);
  };
  function place() { var s = document.querySelector('.short'); if (s) X.shareButton(s, location.origin + location.pathname, true); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
})();
