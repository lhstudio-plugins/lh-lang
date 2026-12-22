// LH: screens, lessons and the audio-first exercise flow.
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const HE = ['he-IL', 'he', 'iw-IL', 'iw'];
  const C = {};
  const CAT = {};
  LH.CATS.forEach(c => { CAT[c.id] = c; });
  // lvl: 1 = beginner (letters + easy), 2 = intermediate (pictures, short sentences), 3 = advanced (sentences)
  // a 5th field 'pic' marks a big-expansion word (wz_) whose picture clearly shows it (only those get the picture question)
  LH.CONCEPTS.forEach(r => { C[r[0]] = { id: r[0], he: r[1], e: r[2], cat: r[3], lvl: (CAT[r[3]] && CAT[r[3]].lvl) || 1, pic: r[4] === 'pic' }; });
  // with a language code: only topics that language already has words for (the w2_w_* topics arrive language by language)
  const catsOf = (lvl, code) => LH.CATS.filter(c => (c.lvl || 1) === lvl && (!code || LH.CONCEPTS.some(r => r[3] === c.id && L(code).items[r[0]])));
  // transliterations like "ח'ִיר" put the vowel mark after the apostrophe; phone fonts then draw an empty box.
  // Move the marks onto the letter ("חִ'יר"), in every text of every language, once at start.
  const fixMarks = s => s.replace(/(['׳’`])([֑-ׇ]+)/g, '$2$1');
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    for (const k in o) {
      if (typeof o[k] === 'string') { if (/['׳’`][֑-ׇ]/.test(o[k])) o[k] = fixMarks(o[k]); }
      else walk(o[k]);
    }
  })(LH.langs);
  const prefs = () => LH.S.prefs;
  // the learner's own order (saved), then any language not in it yet
  const codes = () => { const mine = (LH.S && LH.S.langOrder) || []; return mine.concat(LH.LANG_ORDER.filter(c => mine.indexOf(c) < 0)).filter(c => LH.langs[c]); };
  const L = code => LH.langs[code];
  // ---------- time in the app today: counted while the app is on screen and was touched in the last 2 minutes
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  let lastTouch = Date.now();
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, () => { lastTouch = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => {
    if (document.hidden || Date.now() - lastTouch > 120000) return;
    const t = LH.S.timeLog = LH.S.timeLog || {}, k = todayKey();
    t[k] = (t[k] || 0) + 10;
    for (const x in t) if (x !== k && Object.keys(t).length > 60) delete t[x];
    const u = usage(); u.tot += 10; const lc = curLangUse(); if (lc) u.lang[lc] = (u.lang[lc] || 0) + 10;
    LH.save();
    const el = document.getElementById('todayMin'); if (el) el.outerHTML = timeCard();
  }, 10000);
  const todaySecs = () => ((LH.S.timeLog || {})[todayKey()] || 0);
  // ---------- anonymous usage report for the app owner (no name, no email: a random id per device).
  // Sent to the owner's private database; only the owner's admin page (with its secret key) can read it. Off switch in Settings.
  const STATS_URL = 'https://lh-lang-default-rtdb.europe-west1.firebasedatabase.app'; // owner's Firebase project lh-lang (free Spark plan)
  function usage() {
    const u = LH.S.usage = LH.S.usage || {};
    if (!u.id) { u.id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); u.first = Date.now(); }
    u.tot = u.tot || 0; u.lang = u.lang || {}; u.scr = u.scr || {};
    return u;
  }
  const GAME_SCREENS = /^(pairsScreen|picSayScreen|storyScreen|heardScreen|speedScreen|battleScreen|taleQuiz|screenSpeedSetup|screenBattleSetup)$/;
  function curLangUse() {
    const top = stack[stack.length - 1], name = top && top[0].name || '';
    if (GAME_SCREENS.test(name) || name === 'screenGames') return gameLang();
    const a = top && top[1] && top[1][0];
    if (typeof a === 'string' && LH.langs[a]) return a;
    if (a && a.code && LH.langs[a.code]) return a.code;
    return LH.S.lastLang || null;
  }
  function useScreen(fn) {
    const n = fn && fn.name; if (!n) return;
    const u = usage(); u.scr[n] = (u.scr[n] || 0) + 1;
  }
  let lastSent = 0;
  function sendUsage(force) {
    if (!STATS_URL || prefs().noStats || (!force && Date.now() - lastSent < 180000)) return;
    lastSent = Date.now();
    const u = usage(), ua = navigator.userAgent;
    const body = { tot: u.tot, first: u.first, last: Date.now(), lang: u.lang, scr: u.scr, days: LH.S.timeLog || {},
      plat: LH.isAndroid ? 'android' : /iPhone|iPad/.test(ua) ? 'iphone' : 'pc', goal: prefs().minutes || 0,
      lvl: LH.S.level || {}, streak: LH.streak(), langs: codes().slice(0, 3) };
    try { fetch(STATS_URL + '/u/' + u.id + '.json', { method: 'PUT', body: JSON.stringify(body), keepalive: true }).catch(() => {}); } catch (e) {}
  }
  setInterval(() => sendUsage(), 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sendUsage(true); });
  function timeCard() {
    const goal = prefs().minutes || 10, min = Math.floor(todaySecs() / 60), pct = Math.min(100, Math.round(100 * min / goal)), done = min >= goal;
    const fmt = m => m === 1 ? 'דקה אחת' : m + ' דקות';
    const line = done ? (min > goal ? `עברת את היעד! ${P('🎉')}` : `הגעת ליעד! ${P('🎉')}`) : min ? `עוד ${fmt(goal - min)} ליעד` : `היעד: ${fmt(goal)} ביום`;
    return `<div id="todayMin" class="cat game sq wide" style="background:linear-gradient(150deg,#20c997,#0ea5a0)">
      <div class="e">${P(done ? '🏆' : '⏱️')}</div><div class="t">היום: ${min} מתוך ${goal} דק'</div>
      <div class="d">${line}</div>
      ${bar(pct, '#fff')}</div>`;
  }
  const voiceOf = code => [L(code).tts].concat(L(code).ttsAlt || []);
  // how the app talks to the learner: masculine or feminine Hebrew (settings → "פנייה אליי")
  const G = (m, f) => (LH.S.prefs.me === 'f' ? f : m);
  // no 'מעולה' for a man: it is spelled the same for both and the voices read it as feminine (me'ula)
  const PRAISE_M = ['מצוין!', 'יפה מאוד!', 'כל הכבוד!', 'בדיוק ככה!', 'מושלם!', 'אלוף!', 'נהדר, ככה אומרים!'];
  const PRAISE_F = ['מצוין!', 'יפה מאוד!', 'כל הכבוד!', 'בדיוק ככה!', 'מעולה!', 'אלופה!', 'נהדר, ככה אומרים!'];
  const PRAISE = new Proxy([], { get: (t, k) => (LH.S.prefs.me === 'f' ? PRAISE_F : PRAISE_M)[k] });
  const praiseHe = () => pick(LH.S.prefs.me === 'f' ? PRAISE_F : PRAISE_M);
  const ICON = { en: 'EN', es: 'ES', ar: 'ع', tr: 'TR', fr: 'FR', pt: 'PT', ma: 'MA', ru: 'RU', it: 'IT', de: 'DE', el: 'EL' };

  // ---------- small helpers
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plainHe = s => String(s).replace(/\s*\([^)]*\)/g, '');
  const tx = (code, s) => `<span class="${L(code).dir === 'rtl' ? 'rtl' : 'ltr'}">${esc(s)}</span>`;
  // Hebrew text with Latin or Arabic words inside: isolate each foreign run so the line keeps its order
  // ("לא What you recommend? בלי do." must not come out jumbled)
  const heMix = s => esc(s)
    .replace(/[A-Za-zÀ-ÖØ-öø-ÿĞğİıŞşÇçÖöÜüЀ-ӿ'’][A-Za-zÀ-ÖØ-öø-ÿĞğİıŞşÇçÖöÜüЀ-ӿ0-9'’¡¿,.\-\s]*[A-Za-zÀ-ÖØ-öø-ÿĞğİıŞşÇçÖöÜüЀ-ӿ0-9!?.]|[A-Za-zÀ-ÿЀ-ӿ]/g, m => `<bdi dir="ltr">${m}</bdi>`)
    .replace(/[؀-ۿ][؀-ۿً-ٟ\s]*[؀-ۿ]|[؀-ۿ]/g, m => `<bdi dir="rtl">${m}</bdi>`);
  const P = (s, cls) => LH.pic(s, cls); // emoji -> bundled illustration
  const FLAG = { en: '🇺🇸', es: '🇪🇸', ar: '', tr: '🇹🇷', fr: '🇫🇷', pt: '🇧🇷', ma: '🇲🇦', ru: '🇷🇺', it: '🇮🇹', de: '🇩🇪', el: '🇬🇷' };
  const GRADE_TX = { great: 'מצוין', good: 'טוב', weak: 'טעון שיפור' };

  function item(code, id) { return Object.assign({}, C[id], L(code).items[id] || {}); }
  // concept ids by kind ('p' phrase, 'w' word, 'm' short sentence, 's' sentence), category, level (default: beginner)
  // with a language code: only concepts that language already has (the 2026-10-21 expansion is not in every language yet)
  function conceptIds(kind, cat, lvl, code) {
    lvl = cat ? null : (lvl || 1);
    const its = code ? L(code).items : null;
    return LH.CONCEPTS.filter(r => (!kind || r[0][0] === kind) && (!cat || r[3] === cat) && (lvl == null || C[r[0]].lvl === lvl) && (!its || (its[r[0]] && its[r[0]].t))).map(r => r[0]);
  }
  // a level is usable in a language once its data file is there
  // (the 2026-10-31 big expansion, ids wz_/mz_/sz_, does not count: a language without it keeps its level open)
  function levelReady(code, lvl) { return lvl === 1 || LH.CONCEPTS.every(r => C[r[0]].lvl !== lvl || /^(wz|mz|sz|wv|mv|sv|ws|wn|sn|wk)_|^p_n_/.test(r[0]) || /_f$/.test(r[0]) || (L(code).items[r[0]] && L(code).items[r[0]].t)); }
  const LEVELS = { 1: { he: 'מתחיל', d: 'שומעים ורואים את המילה, ובוחרים מה היא אומרת. בלי "איך אומרים?"', e: '🌱' }, 2: { he: 'בינוני', d: 'מתרגלים את מה שלמדת: איך אומרים? עונים בקול או בוחרים. ועוד מילים עם תמונה', e: '🖼️' }, 3: { he: 'מתקדם', d: 'הכל: משפטים מלאים, בניית משפטים, כתיבה ודו-שיח', e: '🎓' } };
  const levelOf = code => (LH.S.level && LH.S.level[code]) || 0;
  // beginner = learning only (see, hear, say after the voice), no tests; intermediate = practise what was learned
  // ("how do you say...?", say it or tap it); advanced = everything (sentences, building, writing, dialogue)
  const learnMode = code => (levelOf(code) || 1) === 1;
  const LEARN_N = 8;
  const PIC_UNCLEAR = new Set(['w2_fridge', 'w2_oven', 'w2_napkin', 'w2_carpet', 'w2_closet', 'w2_towel', 'w2_floor', 'w2_blanket', 'w2_pillow',
    'w2_cashier', 'w2_receipt', 'w2_size', 'w2_lose', 'w2_forget', 'w2_border', 'w2_seller', 'w2_engineer', 'w2_clean_a', 'w2_dirty', 'w2_full',
    'w2_light', 'w2_dry', 'w2_short', 'w2_pain', 'w2_weak', 'w2_poor', 'w2_change', 'w2_sale', 'w2_proud', 'w2_calm', 'w2_lonely', 'w2_worried',
    'w2_bored', 'w2_think', 'w2_remember', 'w2_begin', 'w2_finish', 'w2_send', 'w2_travel_v', 'w2_flour', 'w2_oil', 'w2_jam', 'w2_cold_flu',
    'w2_pain', 'w2_healthy', 'w2_tourist', 'w2_vacation', 'w2_island', 'w2_long', 'w2_heavy', 'w2_wet', 'w2_old_age', 'w2_rich', 'w2_strong',
    'w2_team', 'w2_game', 'w2_wall', 'w2_roof', 'w2_garden', 'w2_mechanic', 'w2_dance', 'w2_run', 'w2_cup']);

  // Arabic script has no vowels, so the voice guesses them (it said "bashufik" for בַּשוּפַכּ). The Hebrew
  // transliteration has them: word by word, its last vowel marks the Arabic ending (-ak / -ik / -o)
  const AR_TR = {};
  function arTrOf(code, text) {
    if (!AR_TR[code]) {
      const m = AR_TR[code] = {}, put = (t, tr) => { if (t && tr) m[t] = tr; };
      const its = L(code).items || {};
      Object.keys(its).forEach(id => { const x = its[id]; put(x.t, x.tr); if (x.card && x.card.reply) put(x.card.reply.t, x.card.reply.tr); });
      (L(code).letters || []).forEach(l => l.ex && put(l.ex.t, l.ex.tr));
    }
    return AR_TR[code][text];
  }
  function arVowels(code, text) {
    const tr = arTrOf(code, text);
    if (!tr) return text;
    const aw = text.split(/\s+/), hw = tr.replace(/[!?.,]/g, '').split(/\s+/);
    if (aw.length !== hw.length) return text;
    return aw.map((w, i) => {
      const h = hw[i], core = w.replace(/[\u061F?!.,\u060C]+$/, ''), tail = w.slice(core.length);
      // -ak / -ik: the vowel goes on the letter before the final kaf
      if (/[^\u0627\u0648\u064A]\u0643$/.test(core) && /[\u05DB\u05DA]\u05BC?\u05B0?$/.test(h)) {
        const v = (h.match(/([\u05B4-\u05B8])[^\u05B4-\u05B8]*$/) || [])[1];
        if (v) return core.slice(0, -1) + (/[\u05B4-\u05B6]/.test(v) ? '\u0650' : '\u064E') + '\u0643' + tail;
      }
      // -o: his / him, written heh, said "o"
      if (/[^\u0627\u0648\u064A]\u0647$/.test(core) && /\u05D5[\u05B9\u05BC]$/.test(h)) return core.slice(0, -1) + '\u0648' + tail;
      return w;
    }).join(' ');
  }
  let warned = {};  function sayT(code, text, rate) {
    lastCode = code;
    if (code === 'ar' || code === 'ma') text = arVowels(code, text);
    return LH.say(text, voiceOf(code), (rate || 1) * prefs().rate, code).then(st => {
      if (st === 'missing' && !warned[code]) { warned[code] = 1; toast(`אין קול ל${L(code).name} במכשיר. אפשר להוסיף בהגדרות ← בדיקת קולות`); }
      return st;
    });
  }
  // the Hebrew voice cannot read Arabic script inside a Hebrew sentence (the transliteration follows it anyway)
  const heClean = s => String(s || '').replace(/[؀-ۿݐ-ݿ]+/g, ' ').replace(/\s+/g, ' ').trim();
  // without vowel marks the Hebrew voice reads "לך" as "לָךְ" (to a woman): spell the learner's form out
  const ADDR = {
    'לך': ['לְךָ', 'לָךְ'], 'אליך': ['אֵלֶיךָ', 'אֵלַיִךְ'], 'שלך': ['שֶׁלְּךָ', 'שֶׁלָּךְ'], 'אותך': ['אוֹתְךָ', 'אוֹתָךְ'],
    'בשבילך': ['בִּשְׁבִילְךָ', 'בִּשְׁבִילֵךְ'], 'עליך': ['עָלֶיךָ', 'עָלַיִךְ'], 'ממך': ['מִמְּךָ', 'מִמֵּךְ'], 'איתך': ['אִתְּךָ', 'אִתָּךְ']
  };
  const heSpeak = s => heClean(s).replace(/(^|[^א-ת])(ו?)(לך|אליך|שלך|אותך|בשבילך|עליך|ממך|איתך)(?=[^א-ת]|$)/g,
    (m, pre, vav, w) => pre + vav + ADDR[w][LH.S.prefs.me === 'f' ? 1 : 0]);
  // a Hebrew explanation often quotes words of the language ("ear נשמע איר", "ph נשמע f"): the Hebrew voice spelled
  // them in Hebrew ("f" came out "איפף"), so those words are read by the voice of the language being learned
  let lastCode = 'en';
  const FOREIGN = /[A-Za-zÀ-ɏЀ-ӿͰ-Ͽἀ-῾](?:[A-Za-zÀ-ɏЀ-ӿͰ-Ͽἀ-῾'’.\-]|\s(?=[A-Za-zÀ-ɏЀ-ӿͰ-Ͽἀ-῾]))*/g;
  function heParts(text, code) {
    code = code || lastCode;
    if (!L(code) || code === 'ar' || code === 'ma') code = 'en';
    const s = String(text || ''), out = [], he = t => { t = heSpeak(t); if (/[א-ת0-9]/.test(t)) out.push({ text: t, langs: HE, rate: prefs().heRate || 1, vkey: 'he', pause: 40 }); };
    let at = 0, m;
    FOREIGN.lastIndex = 0;
    while ((m = FOREIGN.exec(s))) {
      he(s.slice(at, m.index));
      out.push({ text: m[0].replace(/[.\-]+$/, ''), langs: voiceOf(code), rate: prefs().rate || 1, vkey: code, pause: 40 });
      at = m.index + m[0].length;
    }
    he(s.slice(at));
    return out;
  }
  function sayHe(text, force, code) {
    if (!(force || prefs().heVoice)) return Promise.resolve('off');
    const parts = heParts(text, code);
    if (parts.length === 1 && parts[0].vkey === 'he') return LH.say(parts[0].text, HE, prefs().heRate || 1, 'he');
    return LH.sayAll(parts).then(() => 'ok');
  }
  function sayItem(code, it, rate) { return sayT(code, it.say || it.t, rate); }

  let toastT;
  function toast(m) {
    const t = document.getElementById('toast');
    t.textContent = m; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
  }

  // feedback tones
  let actx;
  function tone(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = ok ? [660, 880] : [300, 220];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = f; o.type = 'sine';
        const t0 = actx.currentTime + i * 0.11;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.22);
      });
    } catch (e) {}
  }

  // ---------- navigation
  const stack = [];
  let onLeave = null;
  function leave() { LH.hush(); closeModal(); if (onLeave) { const f = onLeave; onLeave = null; f(); } }
  function go(fn, ...args) { leave(); useScreen(fn); stack.push([fn, args]); fn(...args); window.scrollTo(0, 0); }
  function swap(fn, ...args) { leave(); stack[stack.length - 1] = [fn, args]; fn(...args); window.scrollTo(0, 0); }
  function home(fn) { leave(); stack.length = 0; go(fn || screenHome); }
  LH.back = function () {
    if (document.querySelector('.modal')) { closeModal(); return 'ok'; }
    if (stack.length > 1) { leave(); stack.pop(); const t = stack[stack.length - 1]; t[0](...t[1]); return 'ok'; }
    return 'exit';
  };

  // render html and bind [data-on] handlers: handlers[name](arg, el, event)
  function render(html, handlers, root) {
    root = root || $app;
    if (root === $app) document.body.classList.toggle('space', /^\s*<div class="scr nonav space"/.test(html)); // lessons have the space look (app.css)
    root.innerHTML = html;
    bind(root, handlers);
  }
  function bind(root, handlers) {
    root.querySelectorAll('[data-on]').forEach(el => {
      el.addEventListener('click', ev => {
        const f = handlers[el.dataset.on];
        if (!f) return;
        if (el.dataset.stop) ev.stopPropagation();
        f(el.dataset.arg, el, ev);
      });
    });
  }
  function modal(html, handlers) {
    closeModal();
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="sheet">${html}</div>`;
    m.addEventListener('click', ev => { if (ev.target === m) closeModal(); });
    document.body.appendChild(m);
    bind(m, Object.assign({ close: closeModal }, handlers));
  }
  function closeModal() { document.querySelectorAll('.modal').forEach(m => m.remove()); }

  const CONV_ON = false;
  function nav(on) {
    const due = codes().reduce((n, c) => n + dueKeys(c).length, 0);
    const b = (id, ic, label) => `<button data-on="nav" data-arg="${id}" class="${on === id ? 'on' : ''}${id === 'home' ? ' homebtn' : ''}"><b>${P(ic)}</b>${label}${id === 'review' && due ? `<span class="badge">${due}</span>` : ''}</button>`;
    // home in the middle, bigger. "נהל שיחה" (screenConv) is hidden at the user's request 2026-12-16, code kept:
    // set CONV_ON = true to bring the button back
    return `<div class="nav">${b('review', '🔁', 'חזרה')}${b('dict', '📚', 'מילון')}${b('home', '🏠', 'בית')}${b('games', '🎮', 'משחקונים')}${b('talk', '🎧', 'מצב שיחה')}${CONV_ON ? b('conv', '🌐', 'נהל שיחה') : ''}</div>`;
  }
  const NAV = { nav: id => home({ home: screenHome, dict: screenDict, review: screenReview, games: screenGames, talk: screenTalk, conv: screenConv, set: screenSettings }[id]), gear: () => home(screenSettings) };

  // ---------- progress
  const letterKey = (code, i) => `${code}:L:${i}`;
  const itemKey = (code, id) => `${code}:${id}`;
  function lettersDone(code) { return L(code).letters.filter((l, i) => LH.learned(letterKey(code, i))).length; }
  function easyDone(code, ids) { return (ids || conceptIds(null, null, 1, code)).filter(id => LH.learned(itemKey(code, id))).length; }
  function dueKeys(code) { return Object.keys(LH.S.srs).filter(k => k.indexOf(code + ':') === 0 && LH.isDue(k)); }
  // progress in the learner's level (beginner counts the letters too)
  function langPct(code) {
    const lv = levelOf(code) || 1, ids = conceptIds(null, null, lv, code);
    const tot = (lv === 1 ? L(code).letters.length : 0) + ids.length;
    return Math.round(100 * ((lv === 1 ? lettersDone(code) : 0) + easyDone(code, ids)) / tot);
  }
  function bar(pct, color) { return `<div class="bar"><i style="width:${pct}%;background:${color}"></i></div>`; }

  // ---------- HOME
  function screenHome() {
    const h = new Date().getHours();
    const hello = h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב';
    const learned = Object.keys(LH.S.srs).filter(k => LH.learned(k)).length;
    let langs = codes().map(c => {
      const l = L(c), p = langPct(c), lt = lettersDone(c), ez = easyDone(c);
      const lv = levelOf(c);
      const where = !lv ? 'עוד לא התחלת' : LEVELS[lv].he;
      return `<button class="lang" data-on="lang" data-arg="${c}" style="--c:${l.color}">
        <div class="ic${FLAG[c] ? ' hasflag' : ''}">${ICON[c] || c.toUpperCase()}${FLAG[c] ? `<span class="flag">${P(FLAG[c])}</span>` : ''}</div>
        <div class="grow"><div class="nm">${esc(l.name)} <span class="mut" style="font-size:14px;font-weight:400">${tx(c, l.native)}</span></div>
        <div class="nt">${esc(where)}</div>${bar(p, l.color)}</div>
        <div class="pct" style="color:${l.color}">${p}%</div></button>`;
    }).join('');
    if (!langs) langs = `<div class="note">לא נמצאו קבצי שפות.</div>`;
    render(`<div class="scr">
      <div class="top"><div class="pill">🔥 ${LH.streak()} ימים</div><div style="font-weight:800;font-size:22px">LH</div><div style="display:flex;gap:6px;align-items:center"><button class="ib" data-on="gear" title="הגדרות">${P('⚙️')}</button></div></div>
      <div class="hero"><div class="grow"><div class="hello">${hello} ${P('👋')}</div>
        <div class="big">איזו שפה לומדים היום?</div></div>
        <div class="heropics">${P('🌍', 'p1')}${P('💬', 'p2')}${P('🎧', 'p3')}</div></div>
      ${resumeCard()}
      <div class="cats" style="margin-bottom:14px">${dailyCard()}</div>
      <div id="langs">${langs}</div>
      <div class="sec">${P('📖')} עוד דרכים ללמוד</div>
      <div class="cats">
        ${timeCard()}
        <button class="cat game wide" data-on="medals" style="background:linear-gradient(160deg,#ffc94d40,var(--card) 65%)"><div class="e">${P('📊')}</div><div class="t">ההתקדמות שלי</div><div class="d">גרף שבועי · ${Object.keys(LH.S.medals || {}).length}/${MEDALS.length} מדליות</div></button>
      </div>
    </div>${nav('home')}`, Object.assign({
      lang: c => go(screenLang, c), resume: resumeLesson,
      daily: () => startDaily(), dailyLang: () => pickLang('באיזו שפה השיעור היומי?', c => { LH.S.lastLang = c; LH.save(); swap(screenHome); }),
      medals: () => go(screenMedals)
    }, NAV));
    langDrag(document.getElementById('langs'));
    if (!prefs().minutes) onboarding();
    else remindToday();
  }

  // home screen: press and hold a language card, then drag it anywhere. The order is saved (LH.S.langOrder).
  function langDrag(box) {
    if (!box) return;
    let card = null, timer = null, startX = 0, startY = 0, x = 0, y = 0, dragging = false, scroller = null;
    const cards = () => [...box.querySelectorAll('.lang')];
    const cancel = () => { clearTimeout(timer); timer = null; };
    // two cards in a row: the dragged card takes the place of the card under the finger
    const place = () => {
      const all = cards(), i = all.indexOf(card);
      const k = all.findIndex(c => { if (c === card) return false; const r = c.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
      if (k >= 0) box.insertBefore(card, k > i ? all[k].nextElementSibling : all[k]);
    };
    const move = ev => {
      if (!card) return;
      x = ev.clientX; y = ev.clientY;
      if (!dragging) { if (Math.hypot(x - startX, y - startY) > 8) { cancel(); off(); card = null; } return; }
      ev.preventDefault();
      place();
    };
    const end = () => {
      cancel(); off(); clearInterval(scroller);
      if (dragging) {
        card.classList.remove('drag'); box.classList.remove('langs-dragging');
        LH.S.langOrder = cards().map(c => c.dataset.arg); LH.save();
        // the release must not open the language
        const stop = e => { e.stopPropagation(); e.preventDefault(); };
        box.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => box.removeEventListener('click', stop, { capture: true }), 400);
      }
      card = null; dragging = false;
    };
    const on = () => { window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); };
    const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); };
    box.addEventListener('pointerdown', ev => {
      const c = ev.target.closest('.lang'); if (!c || card) return;
      card = c; startX = x = ev.clientX; startY = y = ev.clientY; on();
      timer = setTimeout(() => {
        dragging = true; card.classList.add('drag'); box.classList.add('langs-dragging');
        if (navigator.vibrate) navigator.vibrate(30);
        // finger near the top or bottom edge: the page scrolls, so a language can go all the way up or down
        scroller = setInterval(() => {
          const d = y < 110 ? -9 : y > window.innerHeight - 150 ? 9 : 0;
          if (d) { window.scrollBy(0, d); place(); }
        }, 16);
      }, 450);
    });
    // while dragging, the page must not scroll
    box.addEventListener('touchmove', e => { if (dragging) e.preventDefault(); }, { passive: false });
    box.addEventListener('contextmenu', e => e.preventDefault());
  }

  // in-app reminder: once a day, when the app opens and the daily lesson is not done yet
  function remindToday() {
    const d = LH.S.daily, today = dayStr();
    if (LH.S.remShown === today || (d && d.date === today && d.done) || !codes().length) return;
    LH.S.remShown = today; LH.save();
    const code = dailyLang(), l = L(code), miss = LH.missList(code).length, s = LH.streak();
    const h = new Date().getHours(), hello = h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב';
    const line = s >= 2 ? `יש לך רצף של ${s} ימים ${P('🔥')} בוא נשמור עליו!` : miss ? `יש ${miss} מילים שכדאי לחזור עליהן היום.` : 'השיעור היומי מוכן ומחכה לך.';
    modal(`<div class="onb">${P('📅', 'onbpic')}<div class="ttl" style="margin:8px 0 6px">${hello}! השיעור היומי מחכה לך</div>
      <div class="mut" style="text-align:center;margin-bottom:16px">${line}<br>${esc(l.name)} · ${prefs().minutes || 10} דקות</div>
      <button class="btn b1" style="background:${l.color};margin-bottom:10px" data-on="go">▶ להתחיל עכשיו</button>
      <button class="btn b2" data-on="close">אחר כך</button></div>`,
      { go: () => { closeModal(); startDaily(); } });
    sayHe(`${hello}! השיעור היומי מחכה ל${G('ך', 'ך')}`, false);
  }

  // "continue where you stopped": the lesson in progress is saved after every step
  function resumeCard(code) {
    const a = LH.S.active;
    if (!a || !L(a.code) || (code && a.code !== code) || !a.steps || a.i >= a.steps.length) return '';
    const l = L(a.code);
    return `<button class="resume" data-on="resume" style="border-color:${l.color}">${P('▶️', 'rp')}<div class="grow">
      <div class="t">המשך מאיפה שעצרת</div>
      ${bar(Math.round(100 * a.i / a.steps.length), l.color)}</div></button>`;
  }
  function resumeLesson() {
    const a = LH.S.active;
    if (!a || !L(a.code)) return;
    go(stepScreen, Object.assign({ retried: {}, res: {}, learnOnly: (a.steps || []).every(s => s.t === 'learn' || s.t === 'lintro') }, a));
  }

  // ---------- LANGUAGE (levels)
  // the learner's level in this language decides what is open; other levels stay closed until changed
  function askLevel(code, cb) {
    const l = L(code), cur = levelOf(code);
    modal(`<div class="onb">${P('🎯', 'onbpic')}<div class="ttl" style="margin:8px 0 6px">מה הרמה שלך ב${esc(l.name)}?</div>
      <div class="mut" style="text-align:center;margin-bottom:14px">${G('נפתח לך', 'נפתח לך')} את השיעורים של הרמה הזו. אפשר לשנות בכל רגע.</div>
      <div class="list">${[1, 2, 3].map(n => `<button class="it ${cur === n ? 'sel' : ''}" data-on="lv" data-arg="${n}"><span class="e">${P(LEVELS[n].e)}</span><span class="g"><span class="a" style="display:block">${LEVELS[n].he}</span><span class="b">${LEVELS[n].d}${levelReady(code, n) ? '' : ' · (בהכנה)'}</span></span></button>`).join('')}</div></div>`,
      { lv: n => { LH.S.level = LH.S.level || {}; LH.S.level[code] = +n; LH.save(); closeModal(); sayHe(`${G('מצוין', 'מעולה')}. רמה ${LEVELS[+n].he}`, true); cb(); } });
  }
  function screenLang(code) {
    const l = L(code);
    if (LH.S.lastLang !== code) { LH.S.lastLang = code; LH.save(); }
    const lv = levelOf(code);
    const lt = lettersDone(code), ez = easyDone(code), tot = conceptIds(null, null, 1, code).length;
    const lvl = (ic, bg, t, d, st, on, lock) =>
      `<button class="lvl ${lock ? 'lock' : ''}" ${on ? `data-on="${on}"` : ''}><div class="n" style="background:${bg}">${P(ic)}</div><div class="grow"><div class="t">${t}</div><div class="d">${d}</div></div><div class="st">${st === '🔒' ? P(st) : st}</div></button>`;
    const miss = LH.missList(code);
    const n2 = conceptIds(null, null, 2, code).length, d2 = easyDone(code, conceptIds(null, null, 2, code));
    const n3 = conceptIds(null, null, 3, code).length, d3 = easyDone(code, conceptIds(null, null, 3, code));
    // a level opens its own lessons and everything below it (intermediate practises the beginner words)
    const open = n => n <= (lv || 1);
    const lockNote = n => `ברמה ${LEVELS[n].he} · ${G('לחץ', 'לחצי')} על "שנה רמה"`;
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${esc(l.name)} · ${tx(code, l.native)}</div><button class="ib" data-on="hear">${P('🔊')}</button></div>
      ${resumeCard(code)}
      <button class="resume plain" data-on="chlv">${P(LEVELS[lv || 1].e, 'rp')}<div class="grow"><div class="t">הרמה שלי: ${lv ? LEVELS[lv].he : 'עוד לא נבחרה'}</div><div class="d">${lv ? LEVELS[lv].d : 'בחר רמה כדי להתחיל'}</div></div><span class="pill">שנה רמה</span></button>
      ${miss.length ? `<button class="resume plain" data-on="miss" style="border-color:var(--bad)">${P('📌', 'rp')}<div class="grow"><div class="t">מילים שטעית בהן: ${miss.length}</div>
        <div class="d">${miss.slice(0, 4).map(id => esc(missLabel(code, id))).join(' · ')}${miss.length > 4 ? ' ...' : ''}</div></div><span class="pill">תרגל ←</span></button>` : ''}
      <div class="sec">${P('🌱')} מתחיל</div>
      ${lvl('🔤', l.color + '33', 'אותיות', `${l.letters.length} אותיות · צליל · דוגמה`, `${lt}/${l.letters.length}`, 'letters')}
      ${lvl('📝', '#4f8cff33', 'מילים וביטויים', learnMode(code) ? 'שומעים, מבינים, ובוחרים מה המילה אומרת' : 'תרגול: איך אומרים? ' + G('תגיד', 'תגידי') + ' או ' + G('תבחר', 'תבחרי'), `${ez}/${tot}`, 'easy')}
      <div class="sec">${P('🖼️')} בינוני</div>
      ${lvl('🖼️', '#ff8a3d33', 'תמונה, מילה ומשפט קצר', open(2) ? (levelReady(code, 2) ? 'רואים תמונה, בוחרים או אומרים את המילה' : 'התוכן בהכנה') : lockNote(2), open(2) ? `${d2}/${n2}` : '🔒', open(2) ? 'mid' : 'locked2', !open(2))}
      <div class="sec">${P('🎓')} מתקדם</div>
      ${lvl('💬', '#ffc94d33', 'משפטים מלאים', open(3) ? (levelReady(code, 3) ? 'מבינים משפט, בונים אותו ממילים, ואומרים' : 'התוכן בהכנה') : lockNote(3), open(3) ? `${d3}/${n3}` : '🔒', open(3) ? 'adv' : 'locked3', !open(3))}
      <div class="sec">${P('🎙️')} לכל הרמות</div>
      ${lvl('🎯', '#3ddc8433', 'דייק אותי', `${G('אומר', 'אומרת')} כל מילה, ושומע בדיוק איך אומרים ב${esc(l.name)}`, P('🎤'), 'coach')}
      ${lvl('🎙️', '#ff5d7333', 'דו-שיח מודרך', 'שומעים משפט ועונים בקול', `${dlgDone(code)}/${LH.DIALOGS.length}`, 'dlg')}
      ${code === 'en' ? lvl('✍️', '#4f8cff33', 'כתיבה באנגלית', 'שומעים מילה, כותבים במקלדת, ולומדים למה כותבים ככה', `${spellDone()}`, 'spell') : ''}
      <button class="btn b1" style="background:${l.color};margin-top:6px" data-on="cont">▶ המשך ללמוד</button>
    </div>${nav('home')}`, Object.assign({
      back: LH.back, letters: () => go(screenLetters, code), easy: () => go(screenEasy, code, 1), dlg: () => go(screenDialogs, code), coach: () => go(screenCoach, code),
      spell: () => startSpell(),
      mid: () => levelReady(code, 2) ? go(screenEasy, code, 2) : toast('התוכן של רמה בינונית עוד בהכנה'),
      adv: () => levelReady(code, 3) ? go(screenEasy, code, 3) : toast('התוכן של רמה מתקדמת עוד בהכנה'),
      locked1: () => toast('השיעורים האלה ברמת מתחיל. אפשר לעבור רמה ב"שנה רמה"'),
      locked2: () => toast('השיעורים האלה ברמה בינונית. אפשר לעבור רמה ב"שנה רמה"'),
      locked3: () => toast('השיעורים האלה ברמה מתקדמת. אפשר לעבור רמה ב"שנה רמה"'),
      chlv: () => askLevel(code, () => swap(screenLang, code)),
      hear: () => sayT(code, item(code, 'p_hello').t),
      resume: resumeLesson, miss: () => startMiss(code),
      cont: () => {
        const n = levelOf(code) || 1;
        if (n === 1 && (lt < Math.min(6, l.letters.length) || (lt < l.letters.length && ez > 40))) return startLetters(code);
        if (!levelReady(code, n)) return toast('התוכן של הרמה הזו עוד בהכנה');
        // intermediate / advanced: first practise words that were only seen in the beginner lessons
        const seenOnly = id => { const r = LH.S.srs[itemKey(code, id)]; return r && r.b >= 1 && (r.ok || 0) < 2; };
        const prac = n >= 2 && catsOf(1).find(c => conceptIds(null, c.id, null, code).some(seenOnly));
        if (prac) return startEasy(code, prac.id);
        const next = catsOf(n).find(c => conceptIds(null, c.id, null, code).some(id => !LH.learned(itemKey(code, id))));
        startEasy(code, next ? next.id : catsOf(n)[0].id);
      }
    }, NAV));
    // first visit to this language: ask the level
    if (!lv) askLevel(code, () => swap(screenLang, code));
  }

  // ---------- LETTERS
  function screenLetters(code) {
    const l = L(code);
    const cells = l.letters.map((x, i) => `<button class="lg ${LH.learned(letterKey(code, i)) ? 'done' : ''}" data-on="one" data-arg="${i}">
      <span class="lsp" data-on="hear" data-arg="${i}" data-stop="1">${P('🔊')}</span>
      <b class="${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${esc(x.ch)}</b><span>${esc(x.name)}</span></button>`).join('');
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">אותיות · ${esc(l.name)}</div><div class="pill">${lettersDone(code)}/${l.letters.length}</div></div>
      <div class="note">${P('👂')} לחיצה על 🔊 משמיעה את האות. לחיצה על האות פותחת אותה: שם, צליל ומילה לדוגמה.</div>
      <button class="btn b1" style="background:${l.color};margin-bottom:14px" data-on="learn">▶ תרגול אותיות (6 בכל פעם)</button>
      <div class="lgrid">${cells}</div>
    </div>${nav('home')}`, Object.assign({
      back: LH.back, learn: () => startLetters(code), one: i => letterSheet(code, +i),
      hear: (i, el) => { LH.hush(); const x = l.letters[+i]; const b = el.closest('.lg'); b.classList.add('talk'); sayLetter(code, x).then(() => b.classList.remove('talk')); }
    }, NAV));
  }
  // a letter speaks: its name, then the example word, so the learner hears the sound inside a word
  function sayLetter(code, x, withEx) {
    const live = LH.live();
    return sayT(code, x.say).then(() => live() && withEx !== false && x.ex && LH.wait(350).then(() => live() && sayT(code, x.ex.t)));
  }

  function letterHtml(code, x) {
    const l = L(code), d = l.dir === 'rtl' ? 'rtl' : 'ltr';
    const forms = x.forms ? `<div class="forms ${d}">${['בהתחלה', 'באמצע', 'בסוף'].map((n, i) => `<button data-on="say"><b>${esc(x.forms[i])}</b><span>${n} ${P('🔊')}</span></button>`).join('')}</div>` : '';
    return `<div class="reveal" style="margin-top:0">
      <button class="glyph ${d}" data-on="say" style="color:${l.color}">${esc(x.ch)}<span class="gsp">${P('🔊')}</span></button>
      <div class="tr">${esc(x.name)}</div>
      <div class="he">${esc(x.sound)}</div>${forms}
      ${x.note ? `<div class="he" style="margin-top:10px">${P('💡')} ${esc(x.note)}</div>` : ''}
    </div>
    <button class="list it exw" style="display:flex;margin-top:12px" data-on="ex"><span class="e">${P(x.ex.e || '🔤', 'exp')}</span><span class="g"><span class="a" style="display:block">${tx(code, x.ex.t)}</span><span class="b">${esc(x.ex.tr)} — ${esc(x.ex.he)}</span></span><span class="sp">${P('🔊')}</span></button>`;
  }
  function letterSheet(code, i) {
    const x = L(code).letters[i];
    modal(`${letterHtml(code, x)}<div class="row2"><button data-on="say">🔊 השמע את האות</button><button data-on="slow">🐢 לאט</button><button data-on="close">סגור</button></div>`,
      { say: () => { LH.hush(); sayLetter(code, x, false); }, slow: () => { LH.hush(); sayT(code, x.say, 0.6); }, ex: () => { LH.hush(); sayT(code, x.ex.t); } });
    sayLetter(code, x);
  }

  function startLetters(code) {
    const l = L(code);
    let idx = l.letters.map((x, i) => i).filter(i => !LH.learned(letterKey(code, i))).slice(0, 6);
    let fresh = true;
    if (!idx.length) { idx = shuffle(l.letters.map((x, i) => i)).slice(0, 6); fresh = false; }
    const steps = [];
    if (fresh) idx.forEach(i => steps.push({ t: 'lintro', i }));
    const qs = [];
    idx.forEach(i => { qs.push({ t: 'lhear', i }); qs.push({ t: 'lsound', i }); });
    runLesson({ code, title: 'אותיות', steps: steps.concat(spread(qs)), again: { k: 'letters' } });
  }

  // ---------- TOPICS of a level (1 = beginner words and phrases, 2 = intermediate, 3 = advanced)
  function screenEasy(code, lv) {
    lv = lv || 1;
    const l = L(code);
    const unit = c => c.kind === 'w' ? 'מילים' : c.kind === 's' ? 'משפטים' : c.kind === 'm' || c.lvl === 2 ? 'משפטים' : 'ביטויים';
    const card = c => {
      const ids = conceptIds(null, c.id, null, code), d = easyDone(code, ids);
      const peek = ids.slice(0, 4).map(id => C[id].e).join('');
      return `<button class="cat" data-on="cat" data-arg="${c.id}" style="background:linear-gradient(160deg,${l.color}26,var(--card) 60%)">
        <div class="e">${P(c.icon)}</div><div class="peek">${P(peek)}</div>
        <div class="t">${esc(c.he)}</div><div class="d">${d}/${ids.length} ${unit(c)}${d === ids.length ? ' ' + P('✅') : ''}</div>${bar(Math.round(100 * d / ids.length), l.color)}</button>`;
    };
    const cats = catsOf(lv, code), all = conceptIds(null, null, lv, code);
    const title = { 1: 'מתחיל', 2: 'בינוני', 3: 'מתקדם' }[lv];
    const secs = lv === 1 ? [['💬 ביטויים של יום-יום', cats.filter(c => c.kind === 'p')], ['📝 מילים לפי נושא', cats.filter(c => c.kind === 'w')]]
      : lv === 2 ? [['🖼️ מילים עם תמונה', cats.filter(c => c.kind === 'w')], ['💬 משפטים קצרים', cats.filter(c => c.kind !== 'w')]]
      : [['🎓 משפטים מלאים', cats]];
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${title} · ${esc(l.name)}</div><div class="pill">${easyDone(code, all)}/${all.length}</div></div>
      ${lv === 1 ? `<div class="note">${learnMode(code) ? P('👂') + ' ברמת מתחיל ' + G('שומע', 'שומעת') + ' ' + G('ורואה', 'ורואה') + ' את המילה, ' + G('ובוחר', 'ובוחרת') + ' מבין 4 מה היא אומרת. "איך אומרים?" יבוא ברמה הבינונית.' : P('🎯') + ' תרגול של מה שלמדת: "איך אומרים?", ' + G('ואתה עונה', 'ואת עונה') + ' בקול או ' + G('בוחר', 'בוחרת') + ' את המילה הכתובה.'}</div>` : ''}
      ${lv === 3 ? `<div class="note">${P('🧩')} ברמה הזו בונים משפטים: רואים את המשפט בעברית ומסדרים את המילים ב${esc(l.name)}, ואפשר גם להגיד אותו בקול.</div>` : ''}
      ${lv === 2 ? `<div class="note">${P('🖼️')} ברמה הזו רואים תמונה ובוחרים, או אומרים בקול, את המילה ב${esc(l.name)}.</div>` : ''}
      ${secs.map(s => `<div class="sec">${s[0]}</div><div class="cats">${s[1].map(card).join('')}</div>`).join('')}
    </div>${nav('home')}`, Object.assign({ back: LH.back, cat: id => startEasy(code, id) }, NAV));
  }

  function startEasy(code, cat) {
    const lv = (CAT[cat] && CAT[cat].lvl) || 1;
    const ids = conceptIds(null, cat, null, code);
    const lm = learnMode(code);
    // a random mix every time: new items in random order, plus a few already learned ones to review
    // (the weakest first), so the lesson never opens with the same questions
    const n = lv === 3 ? 6 : 7;
    const fresh = shuffle(ids.filter(id => !LH.learned(itemKey(code, id))));
    const weak = id => { const r = LH.S.srs[itemKey(code, id)] || {}; return (r.b || 0) - (r.bad || 0) * 0.5 + Math.random(); };
    const known = ids.filter(id => LH.learned(itemKey(code, id))).sort((a, b) => weak(a) - weak(b));
    // beginner topics at intermediate/advanced: practise what was learned (new words only once a topic has fewer than 4 learned)
    const newIds = lv === 1 && !lm && known.length >= 4 ? [] : fresh.slice(0, known.length ? n - 2 : n);
    const pickIds = shuffle(newIds.concat(known.slice(0, n - newIds.length)));
    const steps = [];
    shuffle(newIds).forEach(id => steps.push({ t: 'intro', id }));
    const qs = [];
    pickIds.forEach(id => {
      const it = item(code, id);
      if (lv === 3) { qs.push({ t: 'build', id }); qs.push({ t: Math.random() < 0.5 ? 'listen' : 'read', id }); return; }
      // picture-only question just for words whose picture is unmistakable (a fridge has no picture of its own)
      if (lv === 2) { qs.push({ t: id[0] === 'w' && !PIC_UNCLEAR.has(id) && (!/^w[zk]_/.test(id) || C[id].pic) ? 'img' : 'pick', id }); qs.push({ t: Math.random() < 0.5 ? 'listen' : 'read', id }); return; }
      // beginner: only "here is the word (heard / written), which of the 4 is it?" - never "how do you say X?"
      if (lm) { qs.push({ t: 'listen', id }, { t: 'read', id }); return; }
      qs.push({ t: 'pick', id });
      // English words: sometimes the second question is writing the word
      if (code === 'en' && id[0] === 'w' && levelOf(code) >= 3 && Math.random() < 0.4) { qs.push({ t: 'spell', id }); return; }
      qs.push({ t: it.sit && Math.random() < 0.7 ? 'sit' : (Math.random() < 0.5 ? 'read' : 'listen'), id });
    });
    runLesson({ code, title: CAT[cat].he, steps: steps.concat(spread(qs)), again: { k: 'easy', cat } });
  }

  // English writing practice: 10 words, words you already know first (not yet written correctly), then new ones
  function spellDone() { return Object.keys(LH.S.spell || {}).length; }
  function startSpell() {
    const code = 'en', lv = levelOf(code) || 1;
    const words = conceptIds('w', null, 1).concat(lv >= 2 ? conceptIds('w', null, 2) : []).filter(id => item(code, id).t && spellTarget(item(code, id)).length <= 14);
    const done = LH.S.spell || {};
    const known = shuffle(words.filter(id => LH.learned(itemKey(code, id)) && !done[id]));
    const rest = shuffle(words.filter(id => known.indexOf(id) < 0 && !done[id]));
    const again = shuffle(words.filter(id => done[id]));
    const ids = known.concat(rest, again).slice(0, 10);
    runLesson({ code, title: 'כתיבה באנגלית', steps: ids.map(id => ({ t: 'spell', id })), again: { k: 'spell' } });
  }

  // practise only the items answered wrong (from the end screen, or the language screen's list)
  function startMiss(code, keys) {
    keys = (keys || LH.missList(code)).slice(0, 8);
    if (!keys.length) { toast('אין מילים לתרגול. כל הכבוד!'); return; }
    const qs = [];
    keys.forEach(k => {
      if (k.indexOf('L:') === 0) { const i = +k.slice(2); qs.push({ t: 'lhear', i }, { t: 'lsound', i }); return; }
      if (!C[k]) return;
      qs.push({ t: 'listen', id: k }, { t: learnMode(code) ? 'read' : 'pick', id: k });
    });
    runLesson({ code, title: 'תרגול הטעויות', steps: spread(qs), again: { k: 'miss' } });
  }
  function missLabel(code, k) {
    if (k.indexOf('L:') === 0) { const x = L(code).letters[+k.slice(2)]; return x ? x.ch : k; }
    return C[k] ? item(code, k).t : k;
  }
  function againLesson(code, a) {
    if (!a || a.k === 'letters') return startLetters(code);
    if (a.k === 'easy') return startEasy(code, a.cat);
    if (a.k === 'review') return startReview(code);
    if (a.k === 'daily') return startDaily(code, true);
    if (a.k === 'spell') return startSpell();
    return startMiss(code);
  }

  // shuffle so the same item does not come twice in a row
  function spread(qs) {
    let best = shuffle(qs);
    for (let tries = 0; tries < 30; tries++) {
      const ok = best.every((q, i) => i === 0 || (q.id || q.i) !== (best[i - 1].id || best[i - 1].i));
      if (ok) break;
      best = shuffle(qs);
    }
    return best;
  }

  // ---------- LESSON ENGINE
  function runLesson(o) {
    // res: per item ("w_apple" or "L:3") how many right/wrong answers in this lesson, for the grade and the lists
    const Q = { code: o.code, title: o.title, steps: o.steps, i: 0, right: 0, wrong: 0, again: o.again, retried: {}, res: {},
      learnOnly: o.steps.every(s => s.t === 'learn' || s.t === 'lintro') };
    go(stepScreen, Q);
  }

  function distract(code, id, n) {
    const me = item(code, id), kind = id[0];
    const ok = x => x !== id && C[x] && plainHe(C[x].he) !== plainHe(me.he) && item(code, x).t && item(code, x).t !== me.t;
    let pool = shuffle(conceptIds(kind, me.cat, null, code).filter(ok));
    if (pool.length < n) pool = pool.concat(shuffle(conceptIds(kind).filter(x => ok(x) && pool.indexOf(x) < 0)));
    return pool.slice(0, n);
  }
  function letterDistract(code, i, n, field) {
    const ls = L(code).letters, me = ls[i];
    return shuffle(ls.map((x, j) => j).filter(j => j !== i && ls[j][field] !== me[field])).slice(0, n);
  }

  function stepScreen(Q) {
    const code = Q.code, l = L(code), s = Q.steps[Q.i];
    if (!s) return endScreen(Q);
    // remember the lesson so the app can continue it next time
    // hi = the furthest question reached; below it the learner went back to look again (rev: answers there do not count)
    Q.hi = Math.max(Q.hi || 0, Q.i);
    Q.rev = Q.i < Q.hi;
    LH.S.active = { code, title: Q.title, steps: Q.steps, i: Q.i, hi: Q.hi, right: Q.right, wrong: Q.wrong, res: Q.res, retried: Q.retried, again: Q.again };
    LH.save();
    const pct = Math.round(100 * Q.hi / Q.steps.length);
    const head = `<div class="top"><button class="ib" data-on="quit">✕</button><button class="ib" data-on="prev" title="לשאלה הקודמת"${Q.i > 0 ? '' : ' disabled style="opacity:.3"'}>→</button><div class="prog"><i style="width:${pct}%;background:${l.color}"></i></div><div class="pill">${Q.i + 1}/${Q.steps.length}</div><button class="ib" data-on="fwd" title="לשאלה הבאה"${Q.rev ? '' : ' disabled style="opacity:.3"'}>←</button></div>
      <div class="q">${esc(l.name)} · ${esc(Q.title)}${Q.rev ? ` · <span style="color:var(--gold)">חזרה לשאלה קודמת, לא נספר בציון</span>` : ''}</div>`;
    const H = { quit: () => LH.back(),
      prev: () => { if (Q.i > 0) { LH.hush(); Q.i--; swap(stepScreen, Q); } },
      fwd: () => { if (Q.i < Q.hi) nextStep(Q); } };
    let body = '', opts = [], correct, auto, after;

    const orb = (label) => `<div class="say"><button class="orb" id="orb" data-on="replay" style="background:radial-gradient(circle,${l.color}ee 0%,${l.color} 50%,${l.color}88 100%);box-shadow:0 0 0 12px ${l.color}22,0 0 0 26px ${l.color}11">🔊</button>
      <div class="hid">${label}</div><div class="row2"><button data-on="replay">🔁 שוב</button><button data-on="slow">🐢 לאט</button></div></div>`;
    const talk = p => { const o = document.getElementById('orb'); if (o) o.classList.add('talk'); return p.then(() => { const o2 = document.getElementById('orb'); if (o2) o2.classList.remove('talk'); }); };

    if (s.t === 'lintro') {
      const x = l.letters[s.i];
      render(`<div class="scr nonav space">${head}${letterHtml(code, x)}
        <div class="row2"><button data-on="say">🔊 השמע שוב</button></div></div>
        <div class="dock"><button class="btn b1" style="background:${l.color}" data-on="next">הבא ←</button></div>`,
        Object.assign(H, { say: () => { LH.hush(); sayT(code, x.say); }, ex: () => { LH.hush(); sayT(code, x.ex.t); },
          next: () => {
            // beginner level (learning only): seeing the letter is the lesson, so it counts as learned
            if (Q.learnOnly) { const k = 'L:' + s.i, r = Q.res[k] = Q.res[k] || { ok: 0, bad: 0 }; if (!r.ok) { r.ok = 1; Q.right++; LH.mark(letterKey(code, s.i), true); } }
            nextStep(Q);
          } }));
      const live = LH.live();
      LH.wait(250).then(() => live() && sayT(code, x.say)).then(() => live() && LH.wait(300)).then(() => live() && sayT(code, x.ex.t));
      return;
    }

    if (s.t === 'lhear' || s.t === 'lsound') {
      const x = l.letters[s.i];
      const others = letterDistract(code, s.i, 3, s.t === 'lhear' ? 'ch' : 'sound');
      const all = shuffle([s.i].concat(others));
      correct = String(s.i);
      if (s.t === 'lhear') {
        body = orb('איזו אות שמעת?') + `<div class="qw">איזו אות שמעת?</div><div class="opts glyphs">${all.map(j => `<button class="opt" data-on="ans" data-arg="${j}"><span class="${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${esc(l.letters[j].ch)}</span></button>`).join('')}</div>`;
        auto = () => talk(sayT(code, x.say));
        H.replay = auto; H.slow = () => talk(sayT(code, x.say, 0.6));
      } else {
        body = `<div class="reveal" style="margin-top:0"><div class="glyph ${l.dir === 'rtl' ? 'rtl' : 'ltr'}" style="color:var(--word,${l.color})">${esc(x.ch)}</div></div><div class="qw">איך האות הזו נשמעת?</div>
          <div class="opts one">${all.map(j => `<button class="opt" data-on="ans" data-arg="${j}">${esc(l.letters[j].sound)}</button>`).join('')}</div>`;
      }
      after = ok => `<div class="reveal"><div class="tr">${esc(x.ch)} · ${esc(x.name)}</div><div class="he">${esc(x.sound)}</div></div>`;
      H.ans = (arg, el) => answer(Q, arg === correct, el, letterKey(code, s.i), after, () => sayT(code, x.say));
      render(`<div class="scr nonav space">${head}${body}<div id="after"></div></div><div id="dock"></div>`, H);
      if (auto) { const live = LH.live(); LH.wait(250).then(() => live() && auto()); }
      return;
    }

    const it = item(code, s.id);
    const key = itemKey(code, s.id);
    // beginner level: learning only, no test. See the picture and the word, hear it, say it after the voice, next.
    if (s.t === 'learn') {
      render(`<div class="scr nonav space">${head}
        <div class="note" style="margin-bottom:0">${P('👂')} ${G('תקשיב', 'תקשיבי')}, ${G('תסתכל', 'תסתכלי')} איך זה כתוב, ו${G('תגיד', 'תגידי')} אחריו בקול</div>
        ${revealHtml(code, it, false)}</div>
        <div class="dock"><button class="btn b1" style="background:${l.color}" data-on="next">הבא ←</button></div>`,
        Object.assign(H, cardHandlers(code, it), {
          next: () => {
            const r = Q.res[s.id] = Q.res[s.id] || { ok: 0, bad: 0 };
            if (!r.ok) { r.ok = 1; Q.right++; LH.mark(key, true); }
            nextStep(Q);
          }
        }));
      const live = LH.live();
      LH.wait(250).then(() => live() && readCard(code, it, false, live));
      return;
    }
    const others = distract(code, s.id, 3);
    const all = shuffle([s.id].concat(others));
    correct = s.id;
    const heOpt = id => `<button class="opt" data-on="ans" data-arg="${id}">${s.t === 'read' ? '' : `<span class="op">${P(C[id].e)}</span>`}${esc(C[id].he)}<span class="spk" data-on="spkhe" data-arg="${id}" data-stop="1">🔊</span></button>`;
    // target-language options: the transliteration and the speaker stay hidden until the answer
    // (otherwise "אֶל אָאוּטוֹבּוּס" next to "אוטובוס" gives the answer away)
    const tgOpt = id => { const x = item(code, id); return `<button class="opt" data-on="ans" data-arg="${id}">${tx(code, x.t)}${prefs().translit ? `<small class="trh">${esc(x.tr)}</small>` : ''}<span class="spk late" data-on="spktg" data-arg="${id}" data-stop="1">🔊</span></button>`; };
    H.spkhe = id => sayHe(C[id].he, true);
    H.spktg = id => sayItem(code, item(code, id));
    const micBtn = LH.canListen && LH.canListen() ? `<button class="saybtn" id="saybtn" data-on="sayit">${P('🎤')} ${G('או תגיד', 'או תגידי')} את זה בקול</button><div class="heard" id="heardL"></div>` : '';

    if (s.t === 'intro' || s.t === 'listen') {
      // the word is written under the speaker too, so the learner can try to read it (the transliteration stays hidden)
      // a sentence: every word in its own box, tap = hear just that word slowly (only the word itself:
      // no transliteration, no meaning, so the answer is still the learner's to find)
      const qwords = String(it.t).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
      const shown = qwords.length > 1
        ? `<div class="qws ${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${qwords.map(w => `<button class="cw" data-on="qword" data-arg="${esc(w.replace(/^[¡¿"'«(]+|[!?.,،؟;:"'»)]+$/g, ''))}"><b style="color:var(--word,${l.color})">${esc(w)}</b><small>🔊</small></button>`).join('')}</div>
          <div class="mut" style="text-align:center;font-size:13px;margin-bottom:6px">${G('לחץ', 'לחצי')} על מילה כדי לשמוע אותה לבד</div>`
        : `<div class="tg lread" style="color:var(--word,${l.color})">${tx(code, it.t)}</div>`;
      body = orb(s.t === 'intro' ? '✨ חדש! שומעים וקוראים' : 'שומעים וקוראים') + `${shown}<div class="qw">מה שמעת?</div><div class="opts">${all.map(heOpt).join('')}</div>`;
      auto = () => talk(sayItem(code, it));
      H.replay = auto; H.slow = () => talk(sayItem(code, it, 0.6));
      H.qword = w => { LH.hush(); sayT(code, w, 0.6); };
    } else if (s.t === 'pick') {
      body = `<div class="prompt big"><div class="e">${P(it.e, 'pp')}</div><div class="tx">איך אומרים: ${esc(plainHe(it.he).replace(/[?؟!]+$/, ''))}?</div><button class="sp" data-on="hehear">🔊</button></div>
        <div class="qw">${G('בחר', 'בחרי')} את התשובה</div><div class="opts one">${all.map(tgOpt).join('')}</div>${micBtn}`;
      auto = () => sayHe('איך אומרים, ' + plainHe(it.he));
      H.hehear = () => sayHe('איך אומרים, ' + plainHe(it.he), true);
    } else if (s.t === 'img') {
      // intermediate: only the picture, the learner picks (or says) the word
      body = `<div class="imgq" style="background:radial-gradient(circle,${l.color}33,transparent 70%)">${P(it.e, 'imgp')}</div>
        <div class="qw">${G('מה אתה רואה', 'מה את רואה')} בתמונה?</div><div class="opts">${all.map(tgOpt).join('')}</div>${micBtn}`;
    } else if (s.t === 'build') {
      // advanced: the Hebrew sentence -> put the word tiles in the right order (two extra tiles mislead)
      const split = x => (x.tiles || String(x.t).replace(/[!?¡¿.,،؟;:"«»]/g, ' ').split(/\s+/)).filter(Boolean);
      const tiles = split(it);
      const extra = shuffle(conceptIds('s', it.cat).filter(x => x !== s.id && item(code, x).t)).slice(0, 4)
        .map(x => pick(split(item(code, x)).filter(w => tiles.indexOf(w) < 0))).filter(Boolean).slice(0, 2);
      const bank = shuffle(tiles.concat(extra));
      const dir = l.dir === 'rtl' ? 'rtl' : 'ltr';
      body = `<div class="prompt big"><div class="e">${P(it.e, 'pp')}</div><div class="tx">${esc(it.he)}</div><button class="sp" data-on="hehear">🔊</button></div>
        <div class="qw">${G('סדר', 'סדרי')} את המילים ב${esc(l.name)}</div>
        <div class="bans ${dir}" id="bans"></div>
        <div class="bbank ${dir}" id="bbank">${bank.map((w, i) => `<button class="tile" data-i="${i}">${esc(w)}</button>`).join('')}</div>
        <button class="btn b1" id="bcheck" style="background:${l.color};margin-top:14px" disabled>בדוק</button>
        ${micBtn}<div class="opts" style="display:none"><button class="opt" data-arg="${s.id}"></button></div>`;
      // the speaker reads the sentence in the language being learned (the Hebrew stays written above)
      auto = () => sayItem(code, it);
      H.hehear = () => { LH.hush(); sayItem(code, it); };
      Q._build = { tiles, bank };
    } else if (s.t === 'spell') {
      // English: hear the word, then fill the letter boxes in any order from a bank of letters (with decoys)
      const target = spellTarget(it);
      body = `<div class="prompt big"><div class="e">${P(it.e, 'pp')}</div><div class="tx">${G('כתוב', 'כתבי')} באנגלית: ${esc(plainHe(it.he))}</div><button class="sp" data-on="replay">🔊</button></div>
        <div class="spellbox">
          <input id="spkey" class="spin" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="type here...">
          <div class="slots ltr ${target.length > 9 ? 'long' : ''} ${target.length > 14 ? 'vlong' : ''}" id="slots"></div>
          ${target.includes(' ') ? `<div class="mut" style="text-align:center;font-size:13px;margin-top:6px">${P('💡')} ${target.split(' ').length} מילים, עם רווח ביניהן</div>` : ''}
          <div class="mut" style="text-align:center;font-size:12.5px;margin-top:8px">${G('אפשר לבחור', 'אפשר לבחור')} משבצת (גם באמצע או בסוף) ולמלא אותה</div>
        </div>
        <div class="spleg" style="margin-top:8px"><span class="sok">ירוק = נכון</span> <span class="ssub">אדום = טעות</span> <span class="shint">צהוב = רמז</span></div>
        <div class="sec" style="margin:10px 4px 6px">${P('🔤')} אותיות (יש ביניהן גם אותיות שלא שייכות)</div>
        <div class="lbank ltr" id="lbank"></div>
        <div class="row2" style="margin-top:14px"><button data-on="hint" class="hintbtn">💡 רמז: עוד אות</button><button data-on="replay">🔊 שוב</button><button data-on="slow">🐢 לאט</button><button data-on="letters">🔤 איות</button></div>
        <button class="btn b1" id="spchk" style="background:${l.color};margin-top:10px">בדוק</button>
        <button class="btn b2" id="spgive" style="margin-top:8px">🙈 לא יודע, תראה לי</button>
        <div class="opts" style="display:none"><button class="opt" data-arg="${s.id}"></button></div>`;
      auto = () => sayItem(code, it);
      H.replay = () => { LH.hush(); sayItem(code, it); };
      H.slow = () => { LH.hush(); sayItem(code, it, 0.6); };
      H.letters = () => { LH.hush(); sayT(code, target.replace(/ /g, '').split('').join('. ') + '.', 0.8); };
      H.hint = () => { if (Q._sp) Q._sp.hint(); };
    } else if (s.t === 'read') {
      body = `<div class="reveal" style="margin-top:0"><div class="lb">📖 קוראים בלי לשמוע</div><div class="tg" style="color:var(--word,${l.color})">${tx(code, it.t)}</div></div>
        <div class="qw">מה כתוב כאן?</div><div class="opts">${all.map(heOpt).join('')}</div>`;
    } else if (s.t === 'sit') {
      body = `<div class="prompt"><div class="e">${P('🎬', 'pp')}</div><div class="tx" style="font-size:18px">${esc(it.sit)}</div><button class="sp" data-on="hehear">🔊</button></div>
        <div class="qw">מה הכי מתאים?</div><div class="opts one">${all.map(tgOpt).join('')}</div>${micBtn}`;
      auto = () => sayHe(it.sit);
      H.hehear = () => sayHe(it.sit, true);
    }
    after = ok => revealHtml(code, it, s.t === 'intro');
    const then = live => (s.t === 'intro' ? readCard(code, it, false, live) : sayItem(code, it));
    H.ans = (arg, el) => answer(Q, arg === correct, el, s.t === 'intro' ? null : key, after, then, it, { chosen: arg });
    // the answer said out loud: the recognizer checks it against the right phrase
    H.sayit = (a, btn) => {
      if (btn.dataset.busy) return;
      btn.dataset.busy = '1'; LH.hush();
      btn.classList.add('on'); btn.innerHTML = `${P('🎤')} ${G('מקשיב', 'מקשיבה')}... ${G('דבר', 'דברי')} עכשיו`;
      const hl = document.getElementById('heardL');
      LH.listen(asrLang(code), part => { if (hl) hl.textContent = part; }).then(r => {
        btn.classList.remove('on'); delete btn.dataset.busy;
        btn.innerHTML = `${P('🎤')} ${G('נסה', 'נסי')} שוב בקול`;
        if (r.st !== 'ok') { if (hl) hl.textContent = r.st === 'nomatch' ? 'לא שמעתי, אפשר לנסות שוב' : 'הזיהוי הקולי לא זמין, אפשר לבחור תשובה'; return; }
        const m = LH.matchSpeech(r.alts, [it.t], code, r.conf);
        if (hl) hl.textContent = '🎤 "' + m.heard + '"';
        const el = document.querySelector(`.opts .opt[data-arg="${s.id}"]`);
        if (!el) return;
        if (m.ok) answer(Q, true, el, key, after, then, it, { said: m });
        else if (!document.querySelector('.opts').dataset.done) answer(Q, false, el, key, after, then, it, { said: m });
      });
    };
    render(`<div class="scr nonav space">${head}${s.mini ? `<div class="minibar">${P('🔁')} תרגול קצר: מילים קשורות</div>` : ''}${body}<div id="after"></div></div><div id="dock"></div>`, H);
    if (s.t === 'build') bindBuild(Q, code, it, key, after, then);
    if (s.t === 'spell') bindSpell(Q, code, it, key, after, then);
    // "ready" = the moment the question has been asked: answering much faster than that is a guess
    Q.readyAt = Date.now() + 400;
    if (auto) { const live = LH.live(); LH.wait(250).then(() => live() && auto()).then(() => { Q.readyAt = Date.now(); }); }
  }

  // sentence building: tap a tile to move it into the answer, tap it again to send it back
  function bindBuild(Q, code, it, key, after, then) {
    const ans = document.getElementById('bans'), bankEl = document.getElementById('bbank'), chk = document.getElementById('bcheck');
    const B = Q._build, chosen = [];
    const norm = w => String(w).toLocaleLowerCase().replace(/[!?¡¿.,،؟;:"«»]/g, '');
    const done = () => !!document.querySelector('.opts').dataset.done;
    const draw = () => {
      ans.innerHTML = chosen.map((i, k) => `<button class="tile in" data-k="${k}">${esc(B.bank[i])}</button>`).join('') || `<span class="mut">${G('לחץ', 'לחצי')} על המילים לפי הסדר</span>`;
      bankEl.querySelectorAll('.tile').forEach(t => t.classList.toggle('used', chosen.indexOf(+t.dataset.i) >= 0));
      chk.disabled = !chosen.length;
      ans.querySelectorAll('.tile').forEach(t => t.onclick = () => { if (done()) return; chosen.splice(+t.dataset.k, 1); draw(); });
    };
    bankEl.querySelectorAll('.tile').forEach(t => t.onclick = () => {
      const i = +t.dataset.i;
      if (done() || chosen.indexOf(i) >= 0) return;
      chosen.push(i); draw();
      LH.hush(); sayT(code, B.bank[i]);
    });
    chk.onclick = () => {
      if (done()) return;
      const got = chosen.map(i => norm(B.bank[i])).join(' '), want = B.tiles.map(norm).join(' ');
      answer(Q, got === want, document.querySelector('.opts .opt'), key, after, then, it, { build: chosen.map(i => B.bank[i]).join(' ') });
      chk.style.display = 'none';
    };
    draw();
  }

  // ---------- English spelling: target, comparison and Hebrew explanations
  const spellNorm = s => String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  // "to eat" may also be typed as "eat"; phrases are typed without punctuation
  const spellTarget = it => spellNorm(it.t);
  const SPELL_RULES = [
    [/tion\b/, 'tion בסוף מילה נשמע "שְׁן" (station). כותבים t-i-o-n.'],
    [/igh/, 'igh נשמע "אַיי" (night, light). ה-g וה-h שקטות.'],
    [/gh/, 'gh בדרך כלל שקט (daughter) או נשמע f (laugh).'],
    [/ph/, 'ph נשמע כמו f (phone, elephant).'],
    [/th/, 'th הוא הצליל ת\' או ד\' (think, this). בעברית אין לו אות, באנגלית כותבים t + h.'],
    [/\bkn/, 'k שקטה לפני n בתחילת מילה (knife, know): כותבים אותה ולא שומעים.'],
    [/\bwr/, 'w שקטה לפני r (write): כותבים ולא שומעים.'],
    [/wh/, 'wh נשמע וו (what, where). ה-h כמעט לא נשמעת.'],
    [/ck/, 'ck = צליל ק אחרי תנועה קצרה (back, clock).'],
    [/sh/, 'sh = ש (shoe, fish).'],
    [/ch/, 'ch = צ\' (chair, cheese).'],
    [/qu/, 'q תמיד באה עם u: qu נשמע "קוו" (queen).'],
    [/ee/, 'ee = אִי ארוכה (tree, green).'],
    [/ea/, 'ea נשמע לרוב אִי (eat, tea), ולפעמים אֶ (bread).'],
    [/oo/, 'oo = אוּ (food, school), ולפעמים אוּ קצרה (book).'],
    [/ou|ow/, 'ou / ow נשמעים לרוב "אַאוּ" (house, now).'],
    [/ai|ay/, 'ai / ay = "אֵיי" (rain, day).'],
    [/oa/, 'oa = אוֹ ארוכה (boat, coat).'],
    [/[aeiou][bcdfgklmnprstvz]e\b/, 'e שקטה בסוף מאריכה את התנועה שלפניה: make, time, home. כותבים אותה ולא שומעים.'],
    [/([bcdfgklmnprstz])\1/, 'אות כפולה (ll, ss, tt, pp...): כותבים פעמיים, שומעים פעם אחת.'],
    [/c[eiy]/, 'c לפני e, i, y נשמעת ס (city, ice). בשאר המקרים - ק.'],
    [/y\b/, 'y בסוף מילה נשמעת אִי (happy) או אַיי (my).'],
    [/(er|or|ar)\b/, 'er / or / ar בסוף נשמעים כמעט אותו דבר, אז צריך לזכור איך כותבים.'],
    [/x/, 'x = "קס" (six, taxi).'],
    [/w/, 'w = וו (water, window). אין לה אות בעברית.'],
  ];
  const VOW = 'aeiou';
  // align what was typed with the right spelling (edit distance), then explain the first mistakes
  function spellExplain(got, want) {
    const a = got, b = want, m = a.length, n = b.length, D = [];
    for (let i = 0; i <= m; i++) { D[i] = [i]; for (let j = 1; j <= n; j++) D[i][j] = i === 0 ? j : Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); }
    const ops = []; let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { ops.unshift({ t: a[i - 1] === b[j - 1] ? 'ok' : 'sub', g: a[i - 1], w: b[j - 1], j: j - 1 }); i--; j--; }
      else if (j > 0 && D[i][j] === D[i][j - 1] + 1) { ops.unshift({ t: 'miss', w: b[j - 1], j: j - 1 }); j--; }
      else { ops.unshift({ t: 'extra', g: a[i - 1], j: j }); i--; }
    }
    const cls = { ok: 'sok', sub: 'ssub', miss: 'smiss', extra: 'sext' };
    const show = ops.map(o => `<span class="${cls[o.t]}">${(o.t === 'extra' ? o.g : o.w) === ' ' ? '&nbsp;' : esc(o.t === 'extra' ? o.g : o.w)}</span>`).join('');
    const errs = ops.filter(o => o.t !== 'ok');
    const lines = [], said = [];
    errs.slice(0, 3).forEach(o => {
      if (o.t === 'sub') {
        const vow = VOW.includes(o.g) && VOW.includes(o.w);
        lines.push(`כתבת <b class="ltr">${esc(o.g)}</b> במקום <b class="ltr">${esc(o.w)}</b>${vow ? ' (באנגלית התנועות לא תמיד נשמעות כמו שכותבים)' : ''}`);
        said.push(`כתבת ${o.g} במקום ${o.w}`);
      } else if (o.t === 'miss') { lines.push(`חסרה ${o.w === ' ' ? 'רווח' : 'האות <b class="ltr">' + esc(o.w) + '</b>'}`); said.push(o.w === ' ' ? 'חסר רווח' : `חסרה האות ${o.w}`); }
      else { lines.push(`האות <b class="ltr">${esc(o.g)}</b> מיותרת`); said.push(`האות ${o.g} מיותרת`); }
    });
    // spelling rules whose letters are where the mistakes are
    const errPos = new Set(errs.map(o => o.j));
    const rules = [];
    SPELL_RULES.forEach(([re, he]) => {
      const g = new RegExp(re.source, 'g'); let mt;
      while ((mt = g.exec(want))) {
        for (let k = mt.index; k <= mt.index + mt[0].length; k++) if (errPos.has(k)) { if (!rules.includes(he)) rules.push(he); break; }
        if (!mt[0].length) g.lastIndex++;
      }
    });
    const html = `<div class="spellshow ltr">${show}</div>
      <div class="spleg"><span class="sok">נכון</span> <span class="ssub">טעות</span> <span class="smiss">חסר</span> <span class="sext">מיותר</span></div>
      ${lines.map(x => `<div class="spl">✍️ ${x}</div>`).join('')}
      ${rules.slice(0, 2).map(r => `<div class="spl rule">${P('💡')} ${heMix(r)}</div>`).join('')}`;
    return { html, say: said.slice(0, 2).join('. ') + (rules.length ? '. ' + rules[0].replace(/\(.*?\)/g, '') : '') + '. ככה כותבים' };
  }
  // spelling with letter boxes: pick any box, then a letter from the bank (the word's letters + decoys) or the keyboard.
  // A right letter turns green and stays; a wrong one turns red and can be replaced. All boxes right = done.
  const CONFUSE = { a: 'eo', e: 'ai', i: 'ey', o: 'au', u: 'oa', c: 'ks', k: 'c', s: 'zc', z: 's', b: 'pv', p: 'b', d: 't', t: 'd', f: 'v', v: 'fw', w: 'vu', g: 'jk', j: 'g', y: 'i', l: 'r', r: 'l', m: 'n', n: 'm', q: 'k', x: 'k', h: 'g' };
  function bindSpell(Q, code, it, key, after, then) {
    const target = spellTarget(it);
    const st = Array.from(target, c => ({ c: c === ' ' ? ' ' : '', s: c === ' ' ? 'sp' : '' }));
    const letters = Array.from(target.replace(/ /g, ''));
    const nDecoy = Math.min(6, Math.max(3, Math.round(letters.length / 2)));
    // decoys: letters that are easy to confuse with the word's letters first, then random ones
    const pool = shuffle(letters.map(c => CONFUSE[c] || '').join('').split('').filter(Boolean)).concat(shuffle('abcdefghijklmnoprstuvwy'.split('')));
    const decoys = [];
    for (const c of pool) { if (decoys.length >= nDecoy) break; if (!letters.includes(c)) decoys.push(c); }
    const bank = shuffle(letters.concat(decoys)).map(ch => ({ ch, used: false }));
    const open = () => st.map((x, i) => i).filter(i => st[i].s !== 'ok' && st[i].s !== 'hint' && st[i].s !== 'sp');
    let sel = open()[0], wrongs = 0, hints = 0, done = false;
    const slotsEl = document.getElementById('slots'), bankEl = document.getElementById('lbank'), keyEl = document.getElementById('spkey');
    const draw = () => {
      slotsEl.innerHTML = st.map((x, i) => x.s === 'sp' ? '<span class="slot spc">רווח</span>'
        : `<button class="slot s-${x.s || 'empty'} ${i === sel && !done ? 'sel' : ''}" data-i="${i}">${esc(x.c)}</button>`).join('');
      bankEl.innerHTML = bank.map((b, i) => `<button class="lk ${b.used ? 'used' : ''}" data-b="${i}">${esc(b.ch)}</button>`).join('');
      slotsEl.querySelectorAll('.slot[data-i]').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        if (done || st[i].s === 'ok' || st[i].s === 'hint') return;
        // tapping a red letter sends it back down to the letters
        if (st[i].s === 'bad') { release(i); st[i] = { c: '', s: '' }; }
        sel = i; draw();
      });
      bankEl.querySelectorAll('.lk').forEach(b => b.onclick = () => { const k = +b.dataset.b; if (!bank[k].used) place(bank[k].ch, k); });
    };
    // a letter placed in a box is taken from the bank; k = the bank button that was tapped (or any free one with that letter)
    const use = (ch, k) => { const b = k != null && !bank[k].used ? bank[k] : bank.find(x => !x.used && x.ch === ch); if (!b) return null; b.used = true; return bank.indexOf(b); };
    const release = i => { if (st[i] && st[i].b != null && bank[st[i].b]) bank[st[i].b].used = false; };
    const next = () => { const o = open(); const f = o.find(i => i > sel); sel = f != null ? f : o[0]; };
    const complete = () => open().length === 0;
    function place(ch, k) {
      if (done || sel == null) return;
      ch = String(ch).toLowerCase();
      if (!/^[a-z']$/.test(ch)) return;
      release(sel); // replacing a red letter: the old one goes back down
      if (ch === target[sel]) { st[sel] = { c: ch, s: 'ok', b: use(ch, k) }; next(); }
      else { st[sel] = { c: ch, s: 'bad', b: use(ch, k) }; wrongs++; tick(); }
      draw();
      if (!complete() && st[sel] && st[sel].s === 'bad') { const b = slotsEl.querySelector(`.slot[data-i="${sel}"]`); if (b) b.classList.add('shake'); }
      if (complete()) finish();
    }
    function finish() {
      done = true; draw();
      document.getElementById('spgive').style.display = 'none';
      answer(Q, true, document.querySelector('.opts .opt'), key, after, then, it, { hints, wrongs });
    }
    Q._sp = {
      hint() {
        if (done) return;
        const i = (sel != null && open().includes(sel)) ? sel : open()[0];
        if (i == null) return;
        release(i); st[i] = { c: target[i], s: 'hint', b: use(target[i]) }; hints++; sel = i; next();
        sayT(code, target[i] + '.', 0.8);
        draw();
        if (complete()) finish();
      }
    };
    document.getElementById('spgive').onclick = () => {
      if (done) return; done = true;
      document.getElementById('spgive').style.display = 'none';
      target.split('').forEach((c, i) => { if (st[i].s !== 'ok' && st[i].s !== 'sp' && st[i].s !== 'hint') st[i] = { c, s: 'show' }; });
      draw();
      const rules = spellRules(target);
      answer(Q, false, document.querySelector('.opts .opt'), key, after, then, it, { spell: {
        html: `<div class="spellshow ltr">${esc(target)}</div>${rules.map(r => `<div class="spl rule">${P('💡')} ${heMix(r)}</div>`).join('')}`,
        say: 'ככה כותבים את המילה. ' + (rules[0] ? rules[0].replace(/\(.*?\)/g, '') : '') } });
    };
    // typing works too (phone or PC keyboard): each letter goes into the selected box, then the next one is selected;
    // Backspace empties the selected box (or the one before it)
    keyEl.addEventListener('input', () => { const v = keyEl.value; keyEl.value = ''; if (v && v.slice(-1) !== ' ') place(v.slice(-1)); });
    keyEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') { document.getElementById('spchk').click(); return; }
      if (e.key !== 'Backspace' || done) return;
      let i = sel != null && st[sel].s === 'bad' ? sel : null;
      if (i == null) for (let k = (sel != null ? sel : st.length) - 1; k >= 0; k--) if (st[k].s === 'bad' || st[k].s === 'ok') { i = k; break; }
      if (i != null && st[i].s !== 'hint' && st[i].s !== 'sp') { release(i); st[i] = { c: '', s: '' }; sel = i; draw(); }
    });
    document.getElementById('spchk').onclick = () => {
      if (done) return;
      if (complete()) return finish();
      const left = open().length, bad = st.filter(x => x.s === 'bad').length;
      toast(bad ? `יש ${bad} ${bad === 1 ? 'אות אדומה' : 'אותיות אדומות'}: ${G('נסה', 'נסי')} להחליף` : `חסרות עוד ${left} ${left === 1 ? 'אות' : 'אותיות'}`);
      sayHe(bad ? 'יש אותיות לא נכונות, נסה להחליף אותן' : 'חסרות עוד אותיות', true);
    };
    draw();
    setTimeout(() => keyEl.focus(), 300);
  }

  // the letter line under the input: typed letters green (right place) or red, hinted ones yellow, the rest "_"
  function spellPaint(v, target, hpos) {
    const el = document.getElementById('hintl'); if (!el) return;
    const out = [];
    for (let i = 0; i < Math.max(v.length, target.length); i++) {
      const c = v[i], w = target[i];
      // a space in the answer is shown as its own "רווח" box, so the learner knows there are two words
      if (w === ' ' && (c == null || c === ' ')) out.push(`<i class="hsp ${c === ' ' ? 'ok' : ''}">רווח</i>`);
      else if (c == null) out.push('_');
      else if (w == null) out.push(`<b class="hr">${esc(c)}</b>`);
      else out.push(`<b class="${hpos && hpos.has(i) ? 'hh' : c === w ? 'hg' : 'hr'}">${c === ' ' ? '&nbsp;' : esc(c)}</b>`);
    }
    el.innerHTML = out.join(' ');
  }
  // why it is written like this, also when the answer was right
  function spellRules(want) { return SPELL_RULES.filter(([re]) => re.test(want)).map(r => r[1]).slice(0, 2); }
  const SAID_OK_M =['כל הכבוד, אמרת נכון!', 'מצוין, ככה אומרים!', 'אלוף, הגייה מדויקת!', 'בדיוק ככה!'];
  const SAID_OK_F = ['כל הכבוד, אמרת נכון!', 'מצוין, ככה אומרים!', 'אלופה, הגייה מעולה!', 'בדיוק ככה!'];

  function answer(Q, ok, el, key, after, then, it, extra) {
    extra = extra || {};
    const box = el.parentNode;
    if (box.dataset.done) return;
    box.dataset.done = '1';
    document.querySelectorAll('.saybtn').forEach(b => { b.style.display = 'none'; });
    LH.hush();
    const s = Q.steps[Q.i], code = Q.code;
    const target = String(s.id != null ? s.id : s.i);
    box.querySelectorAll('.opt').forEach(b => {
      if (b.dataset.arg === target) b.classList.add('ok');
      else if (b === el) b.classList.add('no');
      else b.classList.add('dim');
    });
    tone(ok);
    // a question the learner went back to: show right/wrong, but count nothing and add nothing
    const rev = !!Q.rev;
    if (key && !rev) LH.mark(key, ok);
    if (!rev) { if (ok) Q.right++; else Q.wrong++; }
    const intro = s.t === 'intro' || s.t === 'lintro';
    const rk = s.id != null ? s.id : 'L:' + s.i;
    // "too fast" only for tapping an option (typing or building a sentence takes its own time)
    const fast = !extra.said && s.t !== 'spell' && s.t !== 'build' && Date.now() - (Q.readyAt || 0) < 700;
    // grade of this answer: right the first time = מצוין, right after a mistake = טוב, wrong = טעון שיפור
    let grade = ok ? 'great' : 'weak';
    if (extra.said && ok && extra.said.grade === 'good') grade = 'good';
    if (ok && (extra.hints || extra.wrongs)) grade = 'good'; // right, but with hints or wrong tries
    if (!intro && !rev) {
      const r = Q.res[rk] = Q.res[rk] || { ok: 0, bad: 0 };
      if (ok) { if (r.bad) grade = 'good'; r.ok++; } else { r.bad++; LH.missAdd(code, rk); }
    }
    if (!ok && !intro && !rev) {
      // a wrong item comes back once more at the end of the lesson (once per item, not per question)
      if (!Q.retried[rk]) { Q.retried[rk] = 1; Q.steps.push(Object.assign({}, s)); }
      // and right now: 2 quick questions on related words from the same topic
      if (it && !s.mini && !(Q.mini = Q.mini || {})[rk]) {
        Q.mini[rk] = 1;
        const rel = shuffle(conceptIds(it.id[0], it.cat).filter(x => x !== it.id && item(code, x).t)).slice(0, 2);
        const ins = rel.map((x, k) => ({ t: k === 0 ? 'listen' : 'pick', id: x, mini: true }));
        Q.steps.splice(Q.i + 1, 0, ...ins);
      }
    }
    // why it was wrong: what the chosen answer really means, and what the right one is
    let why = '', whySay = '';
    if (!ok && it && extra.chosen && C[extra.chosen] && extra.chosen !== it.id) {
      const ch = item(code, extra.chosen);
      if (s.t === 'pick' || s.t === 'sit') {
        why = `${G('בחרת', 'בחרת')} <b>${tx(code, ch.t)}</b> = ${esc(plainHe(ch.he))}. ${s.t === 'pick' ? esc(plainHe(it.he)) + ' זה' : 'מתאים כאן'} <b>${tx(code, it.t)}</b>.`;
        whySay = `בחרת מילה שפירושה ${plainHe(ch.he)}. ${s.t === 'pick' ? plainHe(it.he) + ' זה' : 'מה שמתאים כאן זה'}`;
      } else {
        why = `${s.t === 'read' ? 'כתוב' : 'שמעת'} <b>${tx(code, it.t)}</b> = ${esc(plainHe(it.he))}. ${esc(plainHe(ch.he))} ${G('זה', 'זה')} <b>${tx(code, ch.t)}</b>.`;
        whySay = `${s.t === 'read' ? 'כתוב' : 'שמעת'} ${plainHe(it.he)}, ולא ${plainHe(ch.he)}. ככה אומרים`;
      }
    } else if (!ok && extra.spell) {
      why = extra.spell.html; whySay = extra.spell.say;
    } else if (!ok && extra.build != null) {
      why = `${G('סידרת', 'סידרת')}: <b>${tx(code, extra.build)}</b><br>הסדר הנכון: <b>${tx(code, it.t)}</b>`;
      whySay = 'הסדר לא נכון. ככה אומרים';
    } else if (!ok && extra.said) {
      why = `שמעתי: "${esc(extra.said.heard)}". ${extra.said.weak && extra.said.weak.length ? G('שים', 'שימי') + ' לב במיוחד ל: <b>' + esc(extra.said.weak.slice(0, 2).join(', ')) + '</b>' : ''}`;
      whySay = 'לא בדיוק. ככה אומרים';
    }
    const tooFast = !ok && fast;
    const x = it || (s.i != null ? L(code).letters[s.i] : null);
    const workHtml = !ok && x ? `<div class="fb weak"><div class="k">${P(tooFast ? '⚡' : '🗣️')}</div><div class="grow">
      ${tooFast ? `<div class="lb" style="color:var(--gold)">${G('ענית מהר מדי, קח עוד שנייה לחשוב', 'ענית מהר מדי, קחי עוד שנייה לחשוב')}</div>` : ''}
      ${why ? `<div class="why">${why}</div>` : ''}
      <div class="lb">${G('תעבוד', 'תעבדי')} על ${it ? 'המילה הזו' : 'האות הזו'}:</div>
      <div class="w" style="color:var(--word,${L(code).color})">${tx(code, it ? it.t : x.ch)}</div><div class="tl">${esc(it ? it.tr + ' — ' + it.he : x.name + ' · ' + x.sound)}</div>
      ${it && !s.mini && !rev ? `<div class="tl" style="margin-top:6px">${P('🔁')} עכשיו 2 שאלות קצרות על מילים קשורות, ואז ממשיכים</div>` : ''}</div>
      <button class="sp" data-on="slow">${P('🐢')}</button></div>` : '';
    // spelling answered right: still show why the word is written like this
    const sr = ok && s.t === 'spell' && it ? spellRules(spellTarget(it)) : [];
    const infoHtml = sr.length ? `<div class="fb good" style="border-color:var(--ok)"><div class="k">${P('✍️')}</div><div class="grow"><div class="lb">למה כותבים ככה:</div>${sr.map(r => `<div class="spl">${heMix(r)}</div>`).join('')}</div></div>` : '';
    document.getElementById('after').innerHTML = workHtml + infoHtml + after(ok);
    if (s.t === 'spell' && !rev) { LH.S.spell = LH.S.spell || {}; if (ok) LH.S.spell[s.id] = 1; LH.save(); }
    bind(document.getElementById('after'), Object.assign(cardHandlers(code, it), it ? {} : { slow: () => { LH.hush(); sayT(code, x.say, 0.6); } }));
    const dock = document.getElementById('dock');
    const right = it ? C[it.id].he : '';
    let praise = grade === 'great' ? pick(PRAISE) : 'טוב! הפעם זה נכנס';
    if (ok && extra.said) count('said');
    if (ok && extra.said) praise = extra.said.grade === 'good' ? G('טוב! אמרת נכון, עוד קצת דיוק', 'טוב! אמרת נכון, עוד קצת דיוק') : pick(LH.S.prefs.me === 'f' ? SAID_OK_F : SAID_OK_M);
    else if (ok && fast && grade === 'great') praise = 'מהיר ונכון!';
    if (ok && (extra.hints || extra.wrongs)) praise = 'נכון! ' + [extra.wrongs ? (extra.wrongs === 1 ? 'טעות אחת' : extra.wrongs + ' טעויות') : '', extra.hints ? (extra.hints === 1 ? 'רמז אחד' : extra.hints + ' רמזים') : ''].filter(Boolean).join(' ו') + ' בדרך. בפעם הבאה בלי!';
    const msg = intro ? (ok ? '✔ ' + praise : '✖ לא בדיוק' + (right ? ' — זה: ' + esc(right) : ''))
      : `<span class="gr ${grade}">${GRADE_TX[grade]}</span> ${ok ? praise : (tooFast ? 'מהר מדי' : right ? 'זה: ' + esc(right) : 'לא בדיוק')}`;
    dock.innerHTML = `<div class="dock ${ok ? 'okd' : 'badd'}"><div class="msg">${msg}</div>${!ok && !intro && !rev ? '<div class="mut" style="margin:-4px 0 10px">המילה תחזור שוב בסוף השיעור</div>' : ''}<button class="btn" data-on="next">המשך</button></div>`;
    bind(dock, { next: () => nextStep(Q) });
    const live = LH.live();
    let lead;
    if (ok) lead = sayHe(praise);
    else if (intro) lead = sayHe('לא בדיוק');
    else {
      const first = tooFast ? G('ענית מהר מדי. קח עוד שנייה לחשוב. ', 'ענית מהר מדי. קחי עוד שנייה לחשוב. ') : 'טעון שיפור. ';
      lead = sayHe(first + (whySay || G('תעבוד על ', 'תעבדי על ') + (it ? 'המילה הזו' : 'האות הזו')))
        .then(() => live() && sayT(code, it ? (it.say || it.t) : x.say, 0.7)).then(() => live() && LH.wait(300));
    }
    lead.then(() => live() && LH.wait(150)).then(() => live() && then(live));
    setTimeout(() => { const a = document.getElementById('after'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }

  function nextStep(Q) { LH.hush(); Q.i++; swap(stepScreen, Q); }

  function endScreen(Q) {
    const code = Q.code, l = L(code);
    LH.S.active = null;
    if (Q.again && Q.again.k === 'daily') LH.S.daily = { date: dayStr(), code, done: true };
    LH.save();
    const keys = Object.keys(Q.res);
    const good = keys.filter(k => !Q.res[k].bad), bad = keys.filter(k => Q.res[k].bad);
    good.forEach(k => LH.missDone(code, k)); // right the first time: off the mistakes list
    const pct = keys.length ? good.length / keys.length : 1;
    const g = Q.learnOnly ? { t: 'כל הכבוד!', e: '📚', c: 'good', s: 3 }
      : pct >= 0.9 ? { t: 'מצוין', e: '🏆', c: 'great', s: 3 } : pct >= 0.7 ? { t: 'טוב מאוד', e: '🎉', c: 'good', s: 2 } : { t: 'טעון שיפור', e: '💪', c: 'weak', s: 1 };
    LH.S.cnt = LH.S.cnt || {};
    if (keys.length && !bad.length) LH.S.cnt.perfect = (LH.S.cnt.perfect || 0) + 1;
    if (Q.again && Q.again.k === 'daily') LH.S.cnt.daily = (LH.S.cnt.daily || 0) + 1;
    count('lessons');
    const row = (k, ok) => {
      if (k.indexOf('L:') === 0) {
        const x = l.letters[+k.slice(2)];
        return `<button class="it ${ok ? '' : 'bad'}" data-on="say" data-arg="${k}"><span class="e"><b class="${l.dir === 'rtl' ? 'rtl' : 'ltr'}" style="color:var(--word,${l.color})">${esc(x.ch)}</b></span><span class="g"><span class="a" style="display:block">${esc(x.name)}</span><span class="b">${esc(x.sound)}${ok ? '' : ` · ${Q.res[k].bad} ${Q.res[k].bad === 1 ? 'טעות' : 'טעויות'}`}</span></span><span class="sp">${P('🔊')}</span></button>`;
      }
      const it = item(code, k);
      return `<button class="it ${ok ? '' : 'bad'}" data-on="say" data-arg="${k}"><span class="e">${P(it.e)}</span><span class="g"><span class="a" style="display:block">${tx(code, it.t)}</span><span class="b">${esc(it.tr)} — ${esc(it.he)}${ok ? '' : ` · ${Q.res[k].bad} ${Q.res[k].bad === 1 ? 'טעות' : 'טעויות'}`}</span></span><span class="sp">${P('🔊')}</span></button>`;
    };
    render(`<div class="scr nonav space"><div class="end">
      <div class="e">${P(g.e, 'endpic')}</div>
      <div class="gradebig ${g.c}">${g.t}</div>
      <div class="mut">${esc(l.name)} · ${esc(Q.title)}</div>
      <div class="stars">${P('⭐'.repeat(g.s))}${'☆'.repeat(3 - g.s)}</div>
      ${Q.learnOnly ? `<div class="stats"><div>${P('📚', 'sp')}<b>${good.length}</b><span>${G('למדת', 'למדת')}</span></div><div>${P('⭐', 'sp')}<b>+${Q.right * 10}</b><span>נקודות</span></div></div>`
        : `<div class="stats"><div>${P('✅', 'sp')}<b>${good.length}</b><span>הצלחת מיד</span></div><div>${P('🔁', 'sp')}<b>${bad.length}</b><span>לעבוד עליהן</span></div><div>${P('⭐', 'sp')}<b>+${Q.right * 10}</b><span>נקודות</span></div></div>`}
    </div>
      ${bad.length ? `<div class="sec">${P('📌')} טעית בהן — כדאי לחזור (${bad.length})</div><div class="list">${bad.map(k => row(k, false)).join('')}</div>
        <button class="btn" style="background:var(--bad);color:#fff;margin:4px 0 6px" data-on="fix">🔁 תרגל רק את הטעויות</button>` : ''}
      ${good.length ? `<div class="sec">${Q.learnOnly ? P('📚') + ' ' + G('למדת', 'למדת') + ' היום' : P('✅') + ' הצלחת'} (${good.length})</div><div class="list">${good.map(k => row(k, true)).join('')}</div>` : ''}
      <div style="height:12px"></div>
      <button class="btn b1" style="background:${l.color};margin-bottom:10px" data-on="again">▶ עוד שיעור</button>
      <button class="btn b2" data-on="done">חזרה</button>
    </div>`, {
      again: () => { stack.pop(); againLesson(code, Q.again); },
      fix: () => { stack.pop(); startMiss(code, bad); },
      done: () => LH.back(),
      say: k => { LH.hush(); if (k.indexOf('L:') === 0) sayLetter(code, l.letters[+k.slice(2)]); else sayItem(code, item(code, k)); }
    });
    const n = keys.length;
    // a celebration for a good lesson: confetti for "טוב מאוד", confetti + a trophy for "מצוין"
    if (g.c !== 'weak') { confetti(g.c === 'great' ? 160 : 90); if (g.c === 'great' && !Q.learnOnly) trophy(bad.length ? 'כמעט מושלם!' : 'שיעור מושלם!'); }
    if (Q.learnOnly) sayHe(`כל הכבוד! ${G('למדת', 'למדת')} ${good.length} ${good.length === 1 ? 'דבר חדש' : 'דברים חדשים'}`);
    else sayHe(`${g.t}! הצלחת ${good.length} מתוך ${n}` + (bad.length ? '. כדאי לתרגל שוב את המילים שטעית בהן' : '. כל הכבוד'));
  }

  // the last 7 days: a bar per day (answers), the right ones darker, minutes and languages underneath
  function weekChart() {
    const days = LH.S.days || {}, DN = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
    const list = [];
    for (let k = 6; k >= 0; k--) {
      const d = new Date(Date.now() - k * 86400000), key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      list.push({ k, name: k === 0 ? 'היום' : DN[d.getDay()], v: days[key] || { n: 0, ok: 0, ms: 0, l: {} } });
    }
    const max = Math.max(10, ...list.map(x => x.v.n));
    const tot = list.reduce((a, x) => ({ n: a.n + x.v.n, ok: a.ok + x.v.ok, ms: a.ms + x.v.ms }), { n: 0, ok: 0, ms: 0 });
    const langs = {};
    list.forEach(x => Object.keys(x.v.l || {}).forEach(c => { langs[c] = (langs[c] || 0) + x.v.l[c]; }));
    const mins = ms => Math.round(ms / 60000);
    return `<div class="sec">${P('📊')} השבוע שלי</div><div class="week">
      <div class="wbars">${list.map(x => `<div class="wcol"><div class="wnum">${x.v.n || ''}</div><div class="wbar" style="height:${Math.round(100 * x.v.n / max)}%"><i style="height:${x.v.n ? Math.round(100 * x.v.ok / x.v.n) : 0}%"></i></div><div class="wday ${x.k === 0 ? 'today' : ''}">${x.name}</div><div class="wmin">${x.v.ms > 30000 ? mins(x.v.ms) + "'" : ''}</div></div>`).join('')}</div>
      <div class="wsum">${tot.n ? `${tot.n} תשובות השבוע · ${Math.round(100 * tot.ok / tot.n)}% נכונות · ${mins(tot.ms)} דקות` : 'עוד לא תרגלת השבוע. השיעור היומי מחכה!'}</div>
      ${Object.keys(langs).length ? `<div class="wsum">${Object.keys(langs).filter(c => L(c)).sort((a, b) => langs[b] - langs[a]).map(c => `${FLAG[c] ? P(FLAG[c]) : 'ع'} ${esc(L(c).name)} ${langs[c]}`).join(' · ')}</div>` : ''}
      <div class="wleg"><span class="dot ok"></span>נכונות <span class="dot all"></span>כל התשובות · המספר למטה = דקות</div></div>`;
  }

  // confetti: a short canvas animation over the whole screen
  function confetti(count) {
    const cv = document.createElement('canvas');
    cv.className = 'confetti';
    document.body.appendChild(cv);
    const W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext('2d');
    const cols = ['#ffc94d', '#3ddc84', '#4f8cff', '#ff5d73', '#8b6cff', '#20c997', '#ff8a3d'];
    const ps = Array.from({ length: count }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 5,
      w: 6 + Math.random() * 7, h: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: pick(cols) }));
    const t0 = performance.now();
    (function frame(t) {
      const age = t - t0;
      x.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.globalAlpha = Math.max(0, 1 - age / 3200); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
      });
      if (age < 3200) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function trophy(text) {
    const d = document.createElement('div');
    d.className = 'trophy';
    d.innerHTML = `${P('🏆', 'tp')}<div>${esc(text)}</div>`;
    document.body.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2200);
    setTimeout(() => d.remove(), 2800);
  }

  // ---------- reveal + explanation card
  function revealHtml(code, it, full) {
    const l = L(code);
    const c = it.card;
    const line = (k, v, arg, extra) => v ? `<div class="cl"><span class="k">${P(k)}</span><span class="v">${heMix(v)}${extra || ''}</span><button class="sp" data-on="cline" data-arg="${arg}">🔊</button></div>` : '';
    let card = '';
    if (c) {
      card = `<div class="card">
        ${line('🕐', c.when, 'when')}
        ${line('🚫', c.not, 'not')}
        ${c.reply ? `<div class="cl"><span class="k">${P('💬')}</span><span class="v">עונים: <b>${tx(code, c.reply.t)}</b><span class="tl">${esc(c.reply.tr)} — ${esc(c.reply.he)}</span></span><button class="sp" data-on="creply">🔊</button></div>` : ''}
        ${line('👥', c.reg, 'reg')}
        ${line('🧠', c.mem, 'mem')}
        ${line('⚠️', c.err, 'err')}
      </div>`;
    } else if (it.tip || it.note) {
      card = `<div class="card">${line('📘', it.note, 'note')}${line('💡', it.tip, 'tip')}</div>`;
    }
    // pronunciation first: every word with its transliteration under it (tap = slowly), "say it" with a check,
    // why it is SAID like this (sounds.js) and, in English, why it is WRITTEN like this (spelling rules)
    const trw = coachTr(it.t, it.tr || '');
    const words = String(it.t).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
    const say = (pronTips(code, it).map(t => `<div class="cl"><span class="k">${P('🗣️')}</span><span class="v">${heMix(t.replace(/"/g, '״'))}</span><button class="sp" data-on="ptip" data-arg="${esc(t)}">🔊</button></div>`).join(''));
    const write = code === 'en' ? spellRules(spellNorm(it.t)).map(t => `<div class="cl"><span class="k">${P('✍️')}</span><span class="v">${heMix(t.replace(/"/g, '״'))}</span><button class="sp" data-on="ptip" data-arg="${esc(t)}">🔊</button></div>`).join('') : '';
    return `<div class="reveal">
      <div class="rpic" style="background:radial-gradient(circle,${l.color}33,transparent 70%)">${P(it.e || '✨', 'rp2')}</div>
      <div class="lb">ככה זה כתוב ונשמע</div>
      ${trw && words.length > 1 ? `<div class="cws ${l.dir === 'rtl' ? 'rtl' : 'ltr'}" id="rwords">${words.map((w, i) => `<button class="cw" data-on="pword" data-arg="${esc(w.replace(/^[¡¿"'«(]+|[!?.,،؟;:"'»)]+$/g, ''))}"><b style="color:var(--word,${l.color})">${esc(w)}</b><small>${esc(trw[i])}</small></button>`).join('')}</div>
          <div class="tgfull" style="color:var(--word,${l.color})">${tx(code, it.t)}</div>
          <div class="tr trfull">${esc(it.tr)}</div>`
        : `<div class="tg" style="color:var(--word,${l.color})">${tx(code, it.t)}</div><div class="tr">${esc(it.tr)}</div>`}
      <div class="he">= ${esc(it.he)}</div>
      ${glossHtml(code, it)}
      ${genderPair(code, it)}
      <div class="row2"><button data-on="again">🔊 שוב</button><button data-on="slow">🐢 לאט</button>${LH.canListen() ? `<button data-on="sayit2">${P('🎤')} ${G('אמור', 'אמרי')} את זה</button>` : ''}</div>
      <div id="pronres"></div>
      ${say ? `<div class="card"><div class="ptitle">${P('🗣️')} למה אומרים ככה</div>${say}</div>` : ''}
      ${write ? `<div class="card"><div class="ptitle">${P('✍️')} למה כותבים ככה</div>${write}</div>` : ''}
    </div>`;
  }
  // word by word (data/<code>_gloss.js): every word, or words that only make sense together ("Wake up"), with its
  // Hebrew meaning in this sentence. Tap = hear that part slowly.
  function glossHtml(code, it) {
    const g = LH.GLOSS && LH.GLOSS[code] && LH.GLOSS[code][it.id];
    if (!g || g.length < 2) return '';
    const l = L(code);
    return `<div class="lb" style="margin-top:12px">מילה במילה</div><div class="glrow ${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${g.map(c =>
      `<button class="cw gl" data-on="pword" data-arg="${esc(c[0].replace(/^[¡¿"'«(]+|[!?.,،؟;:"'»)]+$/g, ''))}"><b style="color:var(--word,${l.color})">${esc(c[0].replace(/[,;:]+$/, ''))}</b><small>${esc(c[1])}</small></button>`).join('')}</div>`;
  }
  // a phrase that changes for a woman: show the man's and the woman's form side by side (everyone learns both)
  function genderPair(code, it) {
    const m = /_f$/.test(it.id) ? it.id.replace(/_f$/, '') : it.id, f = m + '_f';
    if (!C[f] || !C[m]) return '';
    const xm = item(code, m), xf = item(code, f);
    if (!xm.t || !xf.t) return '';
    const row = (e, x, lab) => `<div class="cl" data-on="gsay" data-arg="${x.id}"><span class="k">${e}</span><span class="v"><b>${esc(plainHe(x.he))}</b> = ${tx(code, x.t)}<span class="tl">${lab}${x.t === (x === xm ? xf : xm).t ? ' · אותו דבר בשפה הזו' : ''}</span></span><button class="sp">🔊</button></div>`;
    return `<div class="card gpair">${row('👨', xm, 'לגבר')}${row('👩', xf, 'לאישה')}</div>`;
  }
  // the sound tips of the phrase (sounds.js), without the general one when specific tips exist
  function pronTips(code, it) {
    const all = coachTips(code, it.t, []), S = (LH.SOUNDS || {})[code];
    const spec = all.filter(t => !S || t !== S.always);
    return (spec.length ? spec : all).slice(0, 3);
  }
  // "say it" under the written word: the recognizer checks every word, colours it and says how to fix it
  function sayItCheck(code, it) {
    const box = document.getElementById('pronres'); if (!box) return;
    LH.hush();
    box.innerHTML = `<div class="note" style="margin:10px 0 0">${P('🎤')} ${G('דבר', 'דברי')} עכשיו...</div>`;
    LH.listen(asrLang(code), p => { const n = box.querySelector('.note'); if (n) n.textContent = '🎤 ' + p; }).then(r => {
      if (!document.getElementById('pronres')) return;
      if (r.st !== 'ok') { box.innerHTML = `<div class="note" style="margin:10px 0 0">${r.st === 'nomatch' ? 'לא שמעתי, אפשר לנסות שוב' : 'זיהוי הדיבור לא זמין עכשיו'}</div>`; return; }
      const m = LH.matchSpeech(r.alts, [it.t], code, r.conf);
      const st = {}; (m.words || []).forEach(w => { st[w.w] = w.st; });
      document.querySelectorAll('#rwords .cw').forEach(b => { b.classList.remove('ok', 'near', 'miss'); if (st[b.dataset.arg]) b.classList.add(st[b.dataset.arg]); });
      const weak = (m.weak || [])[0];
      box.innerHTML = `<div class="gradebig ${m.grade}" style="font-size:22px">${GRADE_TX[m.grade]}</div>
        <div class="mut" style="font-size:14px">שמעתי: "${esc(m.heard)}"${m.unsure ? ' · מזהה הדיבור לא היה בטוח, ' + G('נסה', 'נסי') + ' ברור יותר' : ''}</div>
        ${weak ? `<div class="mut" style="font-size:14px;margin-top:4px">תעבוד על: <b>${tx(code, weak)}</b></div>` : ''}`;
      tone(m.grade !== 'weak');
      if (m.grade === 'great') { LH.workDone(code, it.t); sayHe(praiseHe(), true); }
      else {
        LH.workAdd(code, it.t, plainHe(it.he), it.tr);
        sayHe(weak ? 'תעבוד על המילה' : 'ככה אומרים', true).then(() => sayT(code, weak || it.say || it.t, 0.6));
      }
    });
  }
  function cardHandlers(code, it) {
    if (!it) return {};
    return {
      again: () => { LH.hush(); sayItem(code, it); },
      slow: () => { LH.hush(); sayItem(code, it, 0.6); },
      readcard: () => { LH.hush(); readCard(code, it, true); },
      cline: k => { LH.hush(); sayHe(k === 'tip' ? it.tip : k === 'note' ? it.note : it.card[k], true); },
      creply: () => { LH.hush(); sayT(code, it.card.reply.t); },
      pword: w => { LH.hush(); sayT(code, w, 0.55); },
      ptip: t => { LH.hush(); sayHe(t, true); },
      sayit2: () => sayItCheck(code, it),
      gsay: id => { LH.hush(); sayItem(code, item(code, id)); },
      moreinfo: () => { const e = document.getElementById('moreinfo'); if (e) e.style.display = e.style.display === 'none' ? 'block' : 'none'; }
    };
  }
  // after a new item: say it once more, then read the card in Hebrew (the reply in the target language)
  function readCard(code, it, force, live) {
    const he = HE;
    live = live || LH.live();
    return sayItem(code, it).then(() => {
      if (!live() || (!force && !prefs().readCard)) return;
      const c = it.card, parts = [];
      // automatically only the words themselves: the "why we say / write it like this" tips stay on screen, silent
      // (each has its own 🔊), the user asked for no spoken explanation after an answer
      if (!force) return null;
      if (c) {
        parts.push(...heParts(c.when, code));
        if (c.not) parts.push(...heParts(c.not, code));
        // the usual reply is NOT read automatically: hearing another phrase right after the word confused learners
        // (it is on the card, with its own 🔊)
        if (c.mem) parts.push(...heParts(c.mem, code));
      } else {
        if (it.note) parts.push(...heParts(it.note, code));
        if (it.tip) parts.push(...heParts(it.tip, code));
      }
      if (parts.length) return LH.wait(250).then(() => LH.sayAll(parts));
    });
  }

  // ---------- REVIEW
  function screenReview() {
    const rows = codes().map(c => {
      const l = L(c), d = dueKeys(c).length, all = Object.keys(LH.S.srs).filter(k => k.indexOf(c + ':') === 0 && LH.learned(k)).length;
      return `<button class="lang" data-on="rev" data-arg="${c}"><div class="ic" style="background:${l.color}">${ICON[c]}</div><div class="grow"><div class="nm">${esc(l.name)}</div><div class="nt">${d ? `${d} מחכים לחזרה` : all ? 'הכל טרי — אפשר חזרה כללית' : 'עוד לא למדת כאן'}</div></div><div class="pct" style="color:${l.color}">${d || ''}</div></button>`;
    }).join('');
    render(`<div class="scr"><div class="top"><div class="ttl">🔁 חזרה חכמה</div></div>
      <div class="note">מילה שטעית בה חוזרת מחר. מילה שידעת חוזרת אחרי 3 ימים, אחר כך אחרי שבוע, ואז אחרי חודש — עד שהיא נשארת בראש.</div>
      ${rows}</div>${nav('review')}`, Object.assign({ rev: c => startReview(c) }, NAV));
  }
  function startReview(code) {
    let keys = dueKeys(code);
    if (!keys.length) keys = shuffle(Object.keys(LH.S.srs).filter(k => k.indexOf(code + ':') === 0 && LH.learned(k)));
    if (!keys.length) { toast('עוד אין מה לחזור. מתחילים שיעור!'); return; }
    keys = shuffle(keys).slice(0, 12);
    const lm = learnMode(code);
    const steps = keys.map(k => {
      const rest = k.slice(code.length + 1);
      // beginner: only "which of the 4 is it?" questions, never "how do you say X?"
      if (lm && rest.indexOf('L:') !== 0) return C[rest] ? { t: pick(['listen', 'read']), id: rest } : null;
      if (rest.indexOf('L:') === 0) return { t: Math.random() < 0.5 ? 'lhear' : 'lsound', i: +rest.slice(2) };
      const it = item(code, rest);
      const types = ['listen', 'pick', 'read'].concat(it.sit ? ['sit'] : []);
      return { t: pick(types), id: rest };
    });
    runLesson({ code, title: 'חזרה', steps: spread(steps.filter(Boolean)), again: { k: 'review' } });
  }

  // ---------- DICTIONARY (type or speak: Hebrew or the language itself)
  let dictLang = null, dictQ = '';
  const heNorm = s => String(s || '').replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function screenDict() {
    dictLang = dictLang && L(dictLang) ? dictLang : codes()[0];
    const l = L(dictLang), mic = LH.canListen && LH.canListen();
    const chips = codes().map(c => `<button class="chip ${c === dictLang ? 'on' : ''}" data-on="lang" data-arg="${c}">${esc(L(c).name)}</button>`).join('');
    render(`<div class="scr"><div class="top"><div class="ttl">${P('📚')} מילון</div></div>
      <div class="chips">${chips}</div>
      <div class="srow"><input class="search" id="q" placeholder="מילה או משפט בעברית" value="${esc(dictQ)}" enterkeyhint="search">
        <button class="micb trbtn" data-on="tr" title="תרגום מהאינטרנט">${P('🌍')}<small>תרגם</small></button>
        ${mic ? `<button class="micb" id="mhe" data-on="vhe" title="חיפוש קולי בעברית">${P('🎤')}<small>עברית</small></button><button class="micb" id="mtg" data-on="vtg">${P('🎤')}<small>${esc(l.name)}</small></button>` : ''}</div>
      <div class="heard" id="dheard"></div>
      <div id="alllangs"></div>
      <div class="list" id="list"></div></div>${nav('dict')}`,
      Object.assign({
        lang: c => { dictLang = c; swap(screenDict); },
        vhe: () => voiceSearch('he'), vtg: () => voiceSearch(dictLang),
        // 🌍: the typed sentence -> exactly in the dictionary: show it; otherwise translate it online
        tr: () => { const s = heNorm(document.getElementById('q').value); if (!s) return toast('כתוב מילה או משפט בעברית'); go2(s); }
      }, NAV));
    const q = document.getElementById('q');
    q.addEventListener('input', () => { dictQ = q.value; fillDict(); });
    function go2(s) {
      q.blur();
      const hit = fillDict([s], null);
      if (hit && heNorm(plainHe(C[hit].he)) === s) showAllLangs(hit, true); else translateOnline(s);
    }
    // Enter (iPhone: "search" on the keyboard) does the same as 🌍
    q.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const s = heNorm(q.value);
      if (s) go2(s);
    });
    fillDict();
  }
  // speak a word: Hebrew ("מונית") or the language itself ("taxi"); the best hit is shown in every language
  function voiceSearch(lang) {
    LH.hush();
    const btn = document.getElementById(lang === 'he' ? 'mhe' : 'mtg'), h = document.getElementById('dheard');
    if (btn) btn.classList.add('on');
    if (h) h.textContent = `🎤 ${G('דבר', 'דברי')} עכשיו...`;
    LH.listen(lang === 'he' ? 'he-IL' : asrLang(lang), part => { if (h) h.textContent = '🎤 ' + part; }).then(r => {
      if (btn) btn.classList.remove('on');
      if (r.st !== 'ok') { if (h) h.textContent = r.st === 'nomatch' ? 'לא שמעתי, אפשר לנסות שוב' : 'הזיהוי הקולי לא זמין עכשיו'; return; }
      // "איך אומרים X?" -> X
      const strip = s => heNorm(s).replace(/^(איך אומרים|איך אומר|איך להגיד|תגיד לי איך אומרים|מה זה)\s+/, '').trim();
      const said = lang === 'he' ? strip(r.alts[0]) : r.alts[0];
      if (h) h.textContent = '🎤 "' + said + '"';
      dictQ = said;
      document.getElementById('q').value = dictQ;
      const hit = fillDict(lang === 'he' ? r.alts.map(strip) : null, lang !== 'he' ? r.alts : null);
      // a whole sentence that is not in the dictionary: translate it online
      const exact = hit && heNorm(plainHe(C[hit].he)) === said;
      if (lang === 'he' && !exact && said.split(' ').length >= 2) return translateOnline(said);
      if (hit) showAllLangs(hit, true);
      else if (lang === 'he' && said) translateOnline(said);
      else sayHe('לא מצאתי את המילה הזו במילון', true);
    });
  }
  // any Hebrew sentence -> the language, through the free MyMemory service (needs internet)
  const MM = { en: 'en', es: 'es', ar: 'ar', tr: 'tr', fr: 'fr', pt: 'pt-BR', ma: 'ar', ru: 'ru', it: 'it', de: 'de', el: 'el' };
  function translateOnline(he) {
    const code = dictLang, l = L(code), box = document.getElementById('alllangs');
    if (!box || !he) return;
    box.innerHTML = `<div class="card alll"><div class="cl"><span class="k">${P('🌍')}</span><span class="v">מתרגם: <b>${esc(he)}</b>...</span></div></div>`;
    fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(he) + '&langpair=he|' + MM[code])
      .then(r => r.json()).then(j => {
        const t = j && j.responseData && j.responseData.translatedText;
        if (!t || /MYMEMORY WARNING|INVALID/i.test(t)) throw new Error('none');
        box.innerHTML = `<div class="card alll"><div class="cl"><span class="k">${P('🌍')}</span><span class="v">${esc(he)}<span class="tl">תרגום מהאינטרנט${code === 'ar' || code === 'ma' ? ' · בערבית ספרותית' : ''}</span></span></div>
          <div class="cl" data-on="say"><span class="k">${FLAG[code] ? P(FLAG[code]) : '<b style="color:var(--acc)">ع</b>'}</span><span class="v"><b style="font-size:20px;color:${l.color}">${tx(code, t)}</b></span><button class="sp">${P('🔊')}</button></div>
          <div class="cl" data-on="slow"><span class="k">${P('🐢')}</span><span class="v">לשמוע לאט</span></div></div>`;
        bind(box, { say: () => { LH.hush(); sayT(code, t); }, slow: () => { LH.hush(); sayT(code, t, 0.65); } });
        sayT(code, t);
      }).catch(() => {
        box.innerHTML = `<div class="note">${P('🌍')} כדי לתרגם משפט חופשי צריך אינטרנט. מילים מהמילון עובדות גם בלי.</div>`;
        sayHe('כדי לתרגם משפט חופשי צריך אינטרנט', true);
      });
  }
  // the concept in the language chosen at the top of the dictionary only (the user asked: no list of all languages)
  function showAllLangs(id, speak) {
    const box = document.getElementById('alllangs'); if (!box) return;
    const c = dictLang, x = item(c, id);
    if (!x.t) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="card alll"><div class="cl"><span class="k">${P(x.e)}</span><span class="v"><b>${esc(plainHe(x.he))}</b> ב${esc(L(c).name)}</span></div>
      <div class="cl" data-on="say"><span class="k">${FLAG[c] ? P(FLAG[c]) : '<b style="color:var(--acc)">ع</b>'}</span><span class="v"><b style="font-size:20px">${tx(c, x.t)}</b><span class="tl">${esc(x.tr)}</span></span><button class="sp">${P('🔊')}</button></div>
      <div class="cl" data-on="slow"><span class="k">${P('🐢')}</span><span class="v">לשמוע לאט</span></div></div>`;
    bind(box, { say: () => { LH.hush(); sayItem(c, x); }, slow: () => { LH.hush(); sayItem(c, x, 0.6); } });
    if (speak) sayItem(c, x);
  }
  // heAlts / tgAlts: what the recognizer heard; returns the id of the best match (exact word first)
  function fillDict(heAlts, tgAlts) {
    const code = dictLang, q = dictQ.trim().toLowerCase();
    const all = LH.CONCEPTS.map(r => item(code, r[0])).filter(it => it.t);
    let rows = all.filter(it => !q || heNorm(it.he).indexOf(heNorm(q) || '\u0000') >= 0 || String(it.t).toLowerCase().indexOf(q) >= 0 || String(it.tr).indexOf(q) >= 0);
    // typed search: the word itself first, then the sentences that contain it
    if (q) { const ex = it => heNorm(plainHe(it.he)) === heNorm(q) || String(it.t).toLowerCase() === q ? 0 : 1; rows.sort((a, b) => ex(a) - ex(b)); }
    let best = null;
    if (heAlts) {
      for (const a of heAlts) {
        const exact = all.find(it => heNorm(plainHe(it.he)) === a) || all.find(it => heNorm(plainHe(it.he)).split(' ').indexOf(a) >= 0 && a.length > 1);
        if (exact) { best = exact.id; break; }
      }
      if (!best && rows.length) best = rows[0].id;
    }
    if (tgAlts && LH.matchSpeech) {
      // first: a dictionary entry said whole inside the phrase ("the bus" -> "bus"); the longest one wins
      const n = s => ' ' + LH.normSpeech(s, code) + ' ';
      const art = / (el|la|los|las|le|les|l|o|a|os|as|the|to|un|une|uma|um) /;
      let top = 0, bestLen = 0;
      tgAlts.forEach(a => { const h = n(a); all.forEach(it => { const t = n(it.t).replace(art, ' '); if (t.trim().length > 1 && h.indexOf(t) >= 0 && t.length > bestLen) { bestLen = t.length; best = it.id; top = 1; } }); });
      if (!best) all.forEach(it => { const m = LH.matchSpeech(tgAlts, [it.t], code); if (m.score > top) { top = m.score; best = it.id; } });
      if (top < 0.6) best = null;
      else rows = [all.find(it => it.id === best)].concat(rows.filter(it => it.id !== best));
    }
    if (best) rows = [all.find(it => it.id === best)].concat(rows.filter(it => it.id !== best));
    const list = document.getElementById('list');
    list.innerHTML = rows.slice(0, 400).map(it => `<button class="it ${it.id === best ? 'sel' : ''}" data-on="open" data-arg="${it.id}"><span class="e">${P(it.e)}</span><span class="g"><span class="a" style="display:block">${tx(code, it.t)}</span><span class="b">${esc(it.tr)} — ${esc(it.he)}</span></span><span class="sp" data-on="spk" data-arg="${it.id}" data-stop="1">🔊</span></button>`).join('') || '<div class="note">לא נמצא</div>';
    bind(list, {
      spk: id => { LH.hush(); sayItem(code, item(code, id)); showAllLangs(id, false); },
      open: id => { const it = item(code, id); modal(revealHtml(code, it, true) + '<div class="row2"><button data-on="close">סגור</button></div>', cardHandlers(code, it)); sayItem(code, it); }
    });
    if (!heAlts && !tgAlts) { const box = document.getElementById('alllangs'); if (box) box.innerHTML = ''; }
    return best;
  }

  // ---------- LIVE INTERPRETER ("נהל שיחה"): each side speaks its own language, the phone translates and says it aloud.
  // Needs internet (free translation); the rest of the app works without it.
  // [id, Hebrew name, flag, speech locale, translation code]
  const CV = [
    ['he', 'עברית', '🇮🇱', 'he-IL', 'iw'], ['en', 'אנגלית', '🇺🇸', 'en-US', 'en'], ['es', 'ספרדית', '🇪🇸', 'es-ES', 'es'],
    ['ar', 'ערבית', '🇯🇴', 'ar-JO', 'ar'], ['tr', 'טורקית', '🇹🇷', 'tr-TR', 'tr'], ['fr', 'צרפתית', '🇫🇷', 'fr-FR', 'fr'],
    ['pt', 'פורטוגזית', '🇧🇷', 'pt-BR', 'pt'], ['ma', 'מרוקאית', '🇲🇦', 'ar-MA', 'ar'], ['ru', 'רוסית', '🇷🇺', 'ru-RU', 'ru'],
    ['it', 'איטלקית', '🇮🇹', 'it-IT', 'it'], ['de', 'גרמנית', '🇩🇪', 'de-DE', 'de'], ['el', 'יוונית', '🇬🇷', 'el-GR', 'el'],
    ['th', 'תאילנדית', '🇹🇭', 'th-TH', 'th'], ['zh', 'סינית', '🇨🇳', 'zh-CN', 'zh-CN'], ['ja', 'יפנית', '🇯🇵', 'ja-JP', 'ja'],
    ['ko', 'קוריאנית', '🇰🇷', 'ko-KR', 'ko'], ['hi', 'הינדי', '🇮🇳', 'hi-IN', 'hi'], ['nl', 'הולנדית', '🇳🇱', 'nl-NL', 'nl'],
    ['pl', 'פולנית', '🇵🇱', 'pl-PL', 'pl'], ['uk', 'אוקראינית', '🇺🇦', 'uk-UA', 'uk'], ['ro', 'רומנית', '🇷🇴', 'ro-RO', 'ro'],
    ['hu', 'הונגרית', '🇭🇺', 'hu-HU', 'hu'], ['cs', 'צ\'כית', '🇨🇿', 'cs-CZ', 'cs'], ['sv', 'שוודית', '🇸🇪', 'sv-SE', 'sv'],
    ['am', 'אמהרית', '🇪🇹', 'am-ET', 'am'], ['fa', 'פרסית', '🇮🇷', 'fa-IR', 'fa'], ['vi', 'וייטנאמית', '🇻🇳', 'vi-VN', 'vi'],
    ['id', 'אינדונזית', '🇮🇩', 'id-ID', 'id'], ['bg', 'בולגרית', '🇧🇬', 'bg-BG', 'bg'], ['ka', 'גאורגית', '🇬🇪', 'ka-GE', 'ka']
  ];
  const cvL = id => CV.find(x => x[0] === id) || CV[0];
  const RTLL = { he: 1, ar: 1, ma: 1, tn: 1, fa: 1 };
  let cvLog = [];
  // free translation: Google's public endpoint first, MyMemory if it fails
  // Tunisian / Moroccan spoken Arabic -> standard Arabic before translating: the free translator knows only standard
  // Arabic, so "سكر الباب" (close the door) came out "a door lock" and "برشا" (a lot) "Barça"
  const MAGH_PHRASE = [
    [/(?:^|\s)(?:سكّر|سكر|سد|سدّ)\s+(?=(?:ال)?(?:باب|شباك|ضو|تلفزة|كرهبة|بيت|فم|فمك))/g, 'أغلق'],
    [/(?:^|\s)(?:حلّ|حل)\s+(?=(?:ال)?(?:باب|شباك|ضو|تلفزة|كرهبة|بيت|فم|فمك))/g, 'افتح'],
    [/(?:^|\s)(?:شعّل|شعل)\s+/g, 'أشعل'], [/(?:^|\s)(?:طفّي|طفي)\s+/g, 'أطفئ'],
    [/(?:^|\s)(?:اقعد|أقعد|ڨعد|قعد)\s+(?:ريّض|ريض|رايض|ساكت)(?=\s|$)/g, 'اجلس بهدوء'],
    [/ما\s+فما\s*ش|مافماش|ما\s+كاين\s*ش/g, 'لا يوجد'], [/ما\s+نعرف\s*ش|مانعرفش|ما\s+عرفت\s*ش/g, 'لا أعرف'],
    [/ما\s+فهمت\s*ش|مافهمتش/g, 'لم أفهم'], [/ما\s+نجم\s*ش|ما\s+نجّم\s*ش|ما\s+نقدر\s*ش|مانجمش/g, 'لا أستطيع'],
    [/ما\s+نحب\s*ش|مانحبش|ما\s+بغيت\s*ش/g, 'لا أريد'], [/موش|ماهوش|ماشي/g, 'ليس']
  ];
  const MAGH = {
    'برشا': 'كثيرا', 'برشة': 'كثيرا', 'ياسر': 'كثيرا', 'بزاف': 'كثيرا', 'توا': 'الآن', 'توة': 'الآن', 'دابا': 'الآن', 'دروك': 'الآن', 'تو': 'الآن',
    'غدوة': 'غدا', 'غدوا': 'غدا', 'البارح': 'أمس', 'شنوة': 'ماذا', 'اشنوة': 'ماذا', 'شنية': 'ماذا', 'اشنية': 'ماذا', 'شنو': 'ماذا', 'اشنو': 'ماذا', 'آش': 'ماذا', 'أش': 'ماذا',
    'علاش': 'لماذا', 'وقتاش': 'متى', 'امتى': 'متى', 'إمتى': 'متى', 'قداش': 'كم', 'بقداش': 'بكم', 'شحال': 'كم', 'بشحال': 'بكم', 'وين': 'أين', 'فين': 'أين', 'كيفاش': 'كيف', 'شكون': 'من', 'واش': 'هل', 'ياخي': 'هل',
    'فما': 'يوجد', 'فمة': 'يوجد', 'كاين': 'يوجد', 'باهي': 'جيد', 'بالهي': 'جيد', 'مزيان': 'جيد', 'مريقل': 'ممتاز', 'صافي': 'حسنا', 'يزي': 'يكفي', 'يزّي': 'يكفي', 'زادة': 'أيضا', 'زاده': 'أيضا',
    'عسلامة': 'مرحبا', 'عيشك': 'شكرا', 'يعيشك': 'شكرا', 'بسلامة': 'مع السلامة', 'شنحوالك': 'كيف حالك', 'لاباس': 'بخير', 'كيداير': 'كيف حالك', 'كيدايرة': 'كيف حالك', 'إيه': 'نعم', 'ايه': 'نعم', 'ايوا': 'نعم',
    'نحب': 'أريد', 'تحب': 'تريد', 'يحب': 'يريد', 'بغيت': 'أريد', 'نحبك': 'أحبك', 'نجم': 'أستطيع', 'نجّم': 'أستطيع', 'تنجم': 'تستطيع', 'نقدر': 'أستطيع',
    'نجي': 'آتي', 'نمشي': 'أذهب', 'ناكل': 'آكل', 'نشرب': 'أشرب', 'نعمل': 'أفعل', 'نخدم': 'أعمل', 'نقرا': 'أدرس', 'نرقد': 'أنام', 'نشري': 'أشتري', 'نقعد': 'أبقى', 'نحكي': 'أتكلم', 'نعرف': 'أعرف', 'نفهم': 'أفهم', 'نشوف': 'أرى', 'نستنى': 'أنتظر', 'نخلص': 'أدفع',
    'اقعد': 'اجلس', 'ريّض': 'بهدوء', 'ريض': 'بهدوء', 'رايض': 'بهدوء', 'ساكت': 'بهدوء', 'احكي': 'تكلم', 'ايجا': 'تعال', 'ايجى': 'تعال', 'امشي': 'اذهب', 'عطيني': 'أعطني', 'استنى': 'انتظر', 'شوف': 'انظر', 'ارقد': 'نم', 'اخدم': 'اعمل',
    'كرهبة': 'سيارة', 'الكرهبة': 'السيارة', 'ماكلة': 'طعام', 'الماكلة': 'الطعام', 'فلوس': 'نقود', 'الفلوس': 'النقود', 'الدار': 'البيت', 'دار': 'بيت', 'الضو': 'الكهرباء', 'سوم': 'سعر', 'السوم': 'السعر',
    'گلس': 'اجلس', 'ڭلس': 'اجلس', 'كلس': 'اجلس', 'تسنى': 'انتظر', 'شوية': 'قليلا', 'شويّة': 'قليلا', 'شوي': 'قليلا', 'الطوموبيل': 'السيارة', 'طوموبيل': 'سيارة',
    'هادا': 'هذا', 'هادي': 'هذه', 'بغيتي': 'تريد', 'ماكاينش': 'لا يوجد', 'كاينش': 'يوجد', 'سير': 'اذهب', 'أجي': 'تعال', 'اجي': 'تعال',
    'قديش': 'كم', 'قدّيش': 'كم', 'حقها': 'سعرها', 'حقه': 'سعره', 'حقو': 'سعره', 'بدي': 'أريد', 'بدك': 'تريد', 'شو': 'ماذا', 'هلق': 'الآن', 'هلأ': 'الآن',
    'كتير': 'كثيرا', 'منيح': 'جيد', 'مش': 'لست', 'فاهم': 'أفهم', 'هيك': 'هكذا', 'ليش': 'لماذا', 'إيمتى': 'متى',
    'هكا': 'هكذا', 'هكاكة': 'هكذا', 'هذاكا': 'ذلك', 'هاذي': 'هذه', 'هاذا': 'هذا', 'بالحق': 'حقا'
  };
  function maghToMsa(s) {
    s = ' ' + String(s).replace(/[ًٌٍَُِْ]/g, '') + ' ';
    MAGH_PHRASE.forEach(([re, to]) => { s = s.replace(re, ' ' + to + ' '); });
    return s.split(/(\s+|[،؟?!.,]+)/).map(w => {
      if (MAGH[w]) return MAGH[w];
      const m = /^(و|ف)(.+)$/.exec(w);
      return m && MAGH[m[2]] ? m[1] + MAGH[m[2]] : w;
    }).join('').replace(/\s+/g, ' ').trim();
  }
  LH._maghToMsa = maghToMsa;
  // and back: what the translator writes in standard Arabic -> how a Tunisian / Moroccan says it
  // ("סגור את הדלת" came out "أغلق الباب"; a Tunisian says "سكّر الباب"). [standard (regex text), Tunisian, Moroccan], longest first
  const MSA_MAGH = [
    ['اجلس بهدوء', 'اقعد ريّض', 'گلس بشوية'], ['كيف حالك', 'شنحوالك', 'كيداير'], ['شكرا جزيلا', 'يعيشك برشا', 'شكرا بزاف'],
    ['تعال [اإ]لى هنا', 'ايجا لهنا', 'أجي لهنا'], ['انتظر (?:دقيقة|لحظة)', 'استنى شويّة', 'تسنى شوية'], ['لا مشكلة', 'ما فمّاش مشكل', 'ماكاينش مشكل'],
    ['لا يوجد', 'ما فمّاش', 'ماكاينش'], ['لا [أا]فهم|لم [أا]فهم', 'ما فهمتش', 'ما فهمتش'], ['لا [أا]عرف', 'ما نعرفش', 'ما عرفتش'],
    ['[أا]ريد [أا]ن', 'نحب', 'بغيت'], ['كم يكلف(?: هذا)?|كم سعره|كم الثمن|كم السعر', 'بقدّاش', 'بشحال'], ['ما هذا', 'شنوّة هذا', 'اشنو هادا'],
    ['هل لديك', 'عندك', 'واش عندك'], ['نراكم غدا|[أا]راك غدا', 'نتلاقاو غدوة', 'نتلاقاو غدا'], ['قم بتشغيل|شغّل|شغل|[أا]شعل', 'شعّل', 'شعل'],
    ['[اإ]نه|[اإ]نها', '', ''], ['[أا]غلق', 'سكّر', 'سدّ'], ['افتح', 'حلّ', 'حلّ'], ['اجلس', 'اقعد', 'گلس'], ['[أا]ين', 'وين', 'فين'], ['كم', 'قدّاش', 'شحال'],
    ['[أا]ريد', 'نحب', 'بغيت'], ['تريد', 'تحب', 'بغيتي'], ['شكرا', 'يعيشك', 'شكرا'], ['تعال', 'ايجا', 'أجي'], ['انتظر', 'استنى', 'تسنى'],
    ['ماذا', 'شنوّة', 'اشنو'], ['لماذا', 'علاش', 'علاش'], ['متى', 'وقتاش', 'إمتى'], ['ستأتي', 'باش تجي', 'غادي تجي'], ['يوجد', 'فمّا', 'كاين'],
    ['الآن', 'توّا', 'دابا'], ['جيد', 'باهي', 'مزيان'], ['جدا|كثيرا', 'برشا', 'بزاف'], ['قليلا', 'شويّة', 'شوية'], ['[أا]عطني', 'عطيني', 'عطيني'],
    ['غدا', 'غدوة', 'غدا'], ['[أا]طفئ', 'طفّي', 'طفي'], ['لديك', 'عندك', 'عندك'], ['لدي', 'عندي', 'عندي'], ['هل', '', 'واش'],
    ['المال', 'الفلوس', 'الفلوس'], ['السيارة', 'الكرهبة', 'الطوموبيل'], ['سيارة', 'كرهبة', 'طوموبيل'], ['النافذة', 'الشبّاك', 'الشرجم'],
    ['الضوء', 'الضو', 'الضو'], ['بسرعة', 'بالزربة', 'دغيا'], ['افعلها', 'اعملها', 'ديرها'], ['افعل', 'اعمل', 'دير'], ['متعب', 'عيّان', 'عيان'],
    ['آكل|[أا]كل', 'ناكل', 'ناكل'], ['[أا]شرب', 'نشرب', 'نشرب'], ['[أا]ذهب', 'نمشي', 'نمشي'], ['[أا]نام', 'نرقد', 'نعس'], ['[أا]رى', 'نشوف', 'نشوف'],
    ['[أا]تكلم', 'نحكي', 'نهضر'], ['[أا]شتري', 'نشري', 'نشري'], ['[أا]عمل', 'نخدم', 'نخدم'], ['[أا]فهم', 'نفهم', 'نفهم'], ['[أا]عرف', 'نعرف', 'نعرف'],
    ['هيا', 'يلّا', 'يالاه'], ['وداعا', 'بالسلامة', 'بسلامة'], ['اذهب|ابتعد|يبتعد', 'امشي', 'سير'], ['ليس', 'موش', 'ماشي'], ['[أا]نا ذاهب', 'أنا ماشي', 'أنا غادي']
  ].map(([w, tn, ma]) => [new RegExp('(^|[\\s،؟?!.,])(و|ف)?(?:' + w + ')(?=$|[\\s،؟?!.,])', 'g'), tn, ma]);
  function msaToMagh(s, v) {
    s = String(s).replace(/[ًٌٍَُِّْ]/g, '');
    MSA_MAGH.forEach(([re, tn, ma]) => { const to = v === 'ma' ? ma : tn; s = s.replace(re, (m, a, pre) => a + (to ? (pre || '') + to : '')); });
    return s.replace(/\s+([،؟?!.,])/g, '$1').replace(/\s+/g, ' ').trim();
  }
  LH._msaToMagh = msaToMagh;
  LH._cvTranslate = (t, f, to) => cvTranslate(t, f, to);
  async function cvTranslate(text, from, to) {
    // spoken Arabic (ours is Levantine, plus Tunisian / Moroccan) -> standard Arabic first: the translator knows only that
    if (from === 'tn' || from === 'ma' || from === 'ar') text = maghToMsa(text);
    if (to === 'tn' || to === 'ma') return msaToMagh(await cvTranslate0(text, from, 'ar'), to);
    return cvTranslate0(text, from, to);
  }
  async function cvTranslate0(text, from, to) {
    const a = cvL(from), b = cvL(to);
    if (a[4] === b[4]) return text;
    // Google only (MyMemory, the old fallback, answered with random film subtitles: "close the door" -> "you're onto something!").
    // Two Google addresses, then one more try a second later; if all fail the screen says to try again.
    const gtx = async () => {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=${a[4]}&tl=${b[4]}`,
        { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'q=' + encodeURIComponent(text) });
      if (!r.ok) return ''; const j = await r.json(); return (j[0] || []).map(x => x[0] || '').join('').trim();
    };
    const dict = async () => {
      const r = await fetch(`https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${a[4]}&tl=${b[4]}&q=${encodeURIComponent(text)}`);
      if (!r.ok) return ''; const j = await r.json();
      const x = Array.isArray(j) ? j[0] : j && j.sentences ? j.sentences.map(s => s.trans || '').join('') : '';
      return String(Array.isArray(x) ? x[0] : x || '').trim();
    };
    for (let k = 0; k < 2; k++) {
      for (const f of [gtx, dict]) { try { const s = await f(); if (s) return s; } catch (e) {} }
      await LH.wait(1200);
    }
    throw new Error('no translation');
  }
  function screenConv() {
    const p = prefs();
    const c = p.conv || (p.conv = { me: 'he', them: codes()[0] && cvL(codes()[0])[0] === codes()[0] ? codes()[0] : 'en', flip: false });
    if (!CV.some(x => x[0] === c.them)) c.them = 'en';
    if (!CV.some(x => x[0] === c.me)) c.me = 'he';
    const me = cvL(c.me), th = cvL(c.them);
    const opts = sel => CV.map(x => `<option value="${x[0]}" ${x[0] === sel ? 'selected' : ''}>${x[1]}</option>`).join('');
    const canMic = LH.canListen();
    const side = (who, L1) => `<div class="cvside ${who} ${who === 'them' && c.flip ? 'flip' : ''}">
        <div class="cvhead">${who === 'me' ? G('אני מדבר', 'אני מדברת') : 'הצד השני מדבר'}: <b>${P(L1[2])} ${L1[1]}</b></div>
        <div class="cvout" id="out_${who}" dir="${RTLL[L1[0]] ? 'rtl' : 'ltr'}"><span class="cvhint">${who === 'me' ? 'כאן יופיע מה שהצד השני אמר, מתורגם' : 'Here: what the other side said, translated'}</span></div>
        <button class="cvmic" id="mic_${who}" data-on="talk" data-arg="${who}" ${canMic ? '' : 'disabled'}>${P('🎤')}<span>${who === 'me' ? G('לחץ ודבר', 'לחצי ודברי') : 'לחץ ודבר · ' + L1[1]}</span></button>
      </div>`;
    const logHtml = cvLog.map((x, i) => `<div class="cvb ${x.who}" data-i="${i}"><div class="o" dir="auto">${esc(x.src)}</div><div class="t" dir="auto">${esc(x.out)}</div><button class="sp" data-on="again" data-arg="${i}">🔊</button></div>`).reverse().join('');
    const html = (`<div class="scr">
      <div class="hf"><div class="ic">${P('🌐')}</div><div class="tt">נהל שיחה</div><div class="ds">כל אחד מדבר בשפה שלו, והטלפון מתרגם ואומר בקול. ${G('שים', 'שימי')} את הטלפון ביניכם. <b>צריך אינטרנט</b> רק למסך הזה.</div></div>
      <div class="cvlangs">
        <label>${G('אני', 'אני')}<select id="cv_me">${opts(c.me)}</select></label>
        <button class="ib" data-on="swapl" title="החלף">⇄</button>
        <label>הצד השני<select id="cv_them">${opts(c.them)}</select></label>
      </div>
      ${canMic ? '' : `<div class="note">${P('⚠️')} אין זיהוי דיבור במכשיר הזה.</div>`}
      ${side('them', th)}
      ${side('me', me)}
      <div class="set" style="margin-top:4px"><div class="g"><div class="t">${P('🔄')} להפוך את החלק העליון</div><div class="d">כשהטלפון מונח על השולחן בין שניכם</div></div><button class="tog ${c.flip ? 'on' : ''}" data-on="flip"></button></div>
      <div id="cvwrap" style="${cvLog.length ? '' : 'display:none'}"><div class="sec">השיחה <button class="cvclr" data-on="clr">ניקוי</button></div><div class="cvlog" id="cvlog">${logHtml}</div></div>
    </div>${nav('conv')}`);
    const H = Object.assign({
      swapl: () => { const t = c.me; c.me = c.them; c.them = t; LH.save(); swap(screenConv); },
      flip: () => { c.flip = !c.flip; LH.save(); swap(screenConv); },
      clr: () => { cvLog = []; swap(screenConv); },
      again: i => { const x = cvLog[+i]; if (x) { LH.hush(); LH.say(x.out, [cvL(x.to)[3]], 1, x.to === 'he' ? 'he' : null); } },
      talk: async who => {
        const from = who === 'me' ? me : th, to = who === 'me' ? th : me;
        const btn = document.getElementById('mic_' + who), out = document.getElementById('out_' + (who === 'me' ? 'them' : 'me'));
        if (btn.classList.contains('rec')) { LH.stopListen(); return; }
        LH.hush();
        document.querySelectorAll('.cvmic').forEach(b => b.classList.remove('rec'));
        btn.classList.add('rec');
        const mine = document.getElementById('out_' + who);
        mine.innerHTML = `<span class="cvhint">${P('👂')} ${who === 'me' ? 'מקשיב…' : 'Listening…'}</span>`;
        const res = await LH.listen(from[3], t => { mine.innerHTML = `<span class="cvsrc">${esc(t)}</span>`; });
        btn.classList.remove('rec');
        if (res.st !== 'ok') {
          const why = { nomatch: 'לא שמעתי. נסו שוב.', denied: 'צריך לאשר גישה למיקרופון.', nomic: 'לא נמצא מיקרופון.', network: 'אין אינטרנט.', lang: 'המכשיר לא מזהה דיבור בשפה הזו.', stopped: '' }[res.st];
          mine.innerHTML = why === '' ? '' : `<span class="cvhint">${esc(why || 'זיהוי הדיבור לא עבד. נסו שוב.')}</span>`;
          return;
        }
        send(who, res.alts[0], -1);
      }
    }, NAV);
    // translate what one side said (or typed / corrected), show it on the other side, log it and say it aloud.
    // idx >= 0: a correction of that log entry, which is replaced
    async function send(who, src, idx) {
      const from = who === 'me' ? me : th, to = who === 'me' ? th : me;
      const mine = document.getElementById('out_' + who), out = document.getElementById('out_' + (who === 'me' ? 'them' : 'me'));
      LH.hush();
      out.innerHTML = `<span class="cvhint">${P('⏳')} ${who === 'me' ? 'Translating…' : 'מתרגם…'}</span>`;
      let tr;
      try { tr = await cvTranslate(src, from[0], to[0]); }
      catch (e) { out.innerHTML = `<span class="cvhint">${P('📶')} אין חיבור לתרגום. צריך אינטרנט למסך הזה.</span>`; editBox(who, src, idx); return; }
      out.innerHTML = `<span class="cvtr">${esc(tr)}</span>`;
      const x = { who, src, out: tr, to: to[0] };
      if (idx >= 0 && cvLog[idx]) cvLog[idx] = x; else { cvLog.push(x); idx = cvLog.length - 1; }
      editBox(who, src, idx);
      const lg = document.getElementById('cvlog');
      if (lg) {
        const d = document.createElement('div');
        d.innerHTML = `<div class="cvb ${x.who}" data-i="${idx}"><div class="o" dir="auto">${esc(x.src)}</div><div class="t" dir="auto">${esc(x.out)}</div><button class="sp" data-on="again" data-arg="${idx}">🔊</button></div>`;
        bind(d, H);
        const old = lg.querySelector(`.cvb[data-i="${idx}"]`);
        if (old) old.replaceWith(d.firstChild); else lg.insertBefore(d.firstChild, lg.firstChild);
        document.getElementById('cvwrap').style.display = '';
      }
      const st = await LH.say(tr, [to[3]], 1, to[0] === 'he' ? 'he' : null);
      if (st === 'missing') out.insertAdjacentHTML('beforeend', `<div class="cvhint">אין במכשיר קול ל${esc(to[1])}, אז רק כתוב.</div>`);
    }
    // what was heard, as text the speaker can tap and fix with the keyboard, then translate again
    function editBox(who, src, idx) {
      const mine = document.getElementById('out_' + who); if (!mine) return;
      mine.innerHTML = `<textarea class="cvedit" rows="2" dir="auto">${esc(src)}</textarea><button class="cvfix" style="display:none">✔ ${who === 'me' ? 'תרגם מחדש' : 'Translate again'}</button><div class="cvhint cvtap">${P('✏️')} ${who === 'me' ? 'טעות? ' + G('לחץ', 'לחצי') + ' על הטקסט ' + G('ותקן', 'ותקני') : 'Mistake? Tap the text to fix it'}</div>`;
      const ta = mine.querySelector('textarea'), fix = mine.querySelector('.cvfix'), tap = mine.querySelector('.cvtap');
      const grow = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
      grow();
      ta.addEventListener('input', () => { grow(); const ch = ta.value.trim() && ta.value.trim() !== src; fix.style.display = ch ? '' : 'none'; tap.style.display = ch ? 'none' : ''; });
      fix.addEventListener('click', () => { const v = ta.value.trim(); if (v) { ta.blur(); send(who, v, idx); } });
    }
    render(html, H);
    document.getElementById('cv_me').onchange = e => { c.me = e.target.value; LH.save(); swap(screenConv); };
    document.getElementById('cv_them').onchange = e => { c.them = e.target.value; LH.save(); swap(screenConv); };
  }

  // ---------- CONVERSATION MODE (hands-free)
  let talkLang = null, talkSrc = 'learned';
  function screenTalk() {
    talkLang = talkLang && L(talkLang) ? talkLang : codes()[0];
    const p = prefs(), canMic = LH.canListen();
    if (p.talkMic === undefined) p.talkMic = true;
    const mic = canMic && p.talkMic;
    const chips = codes().map(c => `<button class="chip ${c === talkLang ? 'on' : ''}" data-on="lang" data-arg="${c}">${esc(L(c).name)}</button>`).join('');
    const srcs = [['learned', '⭐ מה שלמדתי'], ['miss', '📌 הטעויות שלי']].concat(catsOf(levelReady(talkLang, levelOf(talkLang) || 1) ? (levelOf(talkLang) || 1) : 1, talkLang).map(c => [c.id, c.icon + ' ' + c.he]));
    const schips = srcs.map(s => `<button class="chip ${s[0] === talkSrc ? 'on' : ''}" data-on="src" data-arg="${s[0]}">${esc(s[1])}</button>`).join('');
    render(`<div class="scr">
      <div class="hf"><div class="ic">${P('🎧')}</div><div class="tt">שיחה בלי להסתכל</div><div class="ds">${mic
        ? `באוטו, בהליכה: האפליקציה שואלת בעברית, ${G('אתה עונה', 'את עונה')} בקול, והיא <b>מקשיבה ועונה לך</b>: מצוין, כמעט, או מה צריך לתקן.`
        : 'האפליקציה שואלת בעברית, נותנת לך כמה שניות לענות בקול, ואז אומרת את התשובה.'}</div></div>
      <div class="set" style="margin-top:12px"><div class="g"><div class="t">${P('🎤')} האפליקציה מקשיבה לתשובה</div><div class="d">${canMic ? (LH.isAndroid ? 'זיהוי דיבור של הטלפון' : 'צריך מיקרופון ואינטרנט') : 'אין זיהוי דיבור במכשיר הזה'}</div></div>
        <button class="tog ${mic ? 'on' : ''}" data-on="mic" ${canMic ? '' : 'disabled'}></button></div>
      <div class="sec">שפה</div><div class="chips">${chips}</div>
      <div class="sec">מה לתרגל</div><div class="chips" style="flex-wrap:wrap">${schips}</div>
      <div class="hfnow" id="now"><div class="st">מוכן</div><div class="he">${G('לחץ', 'לחצי')} ▶ כדי להתחיל</div></div>
      <div class="ctrl"><button data-on="prev">⏮</button><button class="pl" id="pl" data-on="play">▶</button><button data-on="next">⏭</button></div>
      <div class="hfscore" id="hfscore"></div>
      <button class="btn b2" style="margin-top:16px" data-on="dlg">🎙️ דו-שיח מודרך: שיחות שלמות, עונים בקול</button>
    </div>${nav('talk')}`, Object.assign({
      dlg: () => go(screenDialogs, talkLang),
      mic: () => { p.talkMic = !mic; LH.save(); swap(screenTalk); },
      lang: c => { talkLang = c; swap(screenTalk); },
      src: s => { talkSrc = s; swap(screenTalk); },
      play: () => T.playing ? T.pause() : T.start(),
      next: () => T.jump(1), prev: () => T.jump(-1)
    }, NAV));
    T.reset();
    onLeave = () => T.pause();
  }
  // hands-free loop: Hebrew question -> the learner answers out loud -> the app reacts to what it heard
  const T = {
    list: [], i: 0, playing: false, run: 0, ok: 0, n: 0,
    reset() {
      const code = talkLang;
      let ids = talkSrc === 'learned' ? conceptIds(null, null, 1, code).filter(id => LH.learned(itemKey(code, id)))
        : talkSrc === 'miss' ? LH.missList(code).filter(k => C[k]) : conceptIds(null, talkSrc, null, code);
      if (!ids.length) ids = conceptIds('p', null, 1, code).slice(0, 20);
      this.list = shuffle(ids); this.i = 0; this.playing = false; this.ok = 0; this.n = 0; this.noMic = false;
    },
    start() { this.playing = true; this.ui(); this.loop(); if (window.LHAndroid && LHAndroid.keepAwake) LHAndroid.keepAwake(true); },
    pause() { this.playing = false; this.run++; LH.hush(); if (LH.stopListen) LH.stopListen(); this.ui(); if (window.LHAndroid && LHAndroid.keepAwake) LHAndroid.keepAwake(false); },
    jump(d) { this.i = (this.i + d + this.list.length) % this.list.length; if (this.playing) { this.run++; LH.hush(); if (LH.stopListen) LH.stopListen(); this.loop(); } else this.show('', false); },
    ui() { const p = document.getElementById('pl'); if (p) p.textContent = this.playing ? '⏸' : '▶'; },
    // st: status line, ans: show the answer, extra: {heard, grade, weak}
    show(st, ans, extra) {
      const n = document.getElementById('now'); if (!n) return;
      const code = talkLang, it = item(code, this.list[this.i]);
      extra = extra || {};
      n.innerHTML = `<div class="st">${st}</div><div class="hfpic">${P(it.e)}</div><div class="he">${esc(it.he)}</div>
        ${extra.heard != null ? `<div class="heard">${extra.heard ? '🎤 "' + esc(extra.heard) + '"' : '🎤 ...'}</div>` : ''}
        ${extra.grade ? `<div style="margin-top:6px"><span class="gr ${extra.grade}">${GRADE_TX[extra.grade]}</span></div>` : ''}
        ${ans ? `<div class="tg" style="color:${L(code).color}">${tx(code, it.t)}</div><div class="tr">${esc(it.tr)}</div>` : ''}`;
      const sc = document.getElementById('hfscore');
      if (sc) sc.innerHTML = this.n ? `${P('✅')} ${this.ok} מתוך ${this.n} נכונות` : '';
    },
    loop() {
      const my = ++this.run, code = talkLang, self = this;
      const alive = () => self.playing && my === self.run;
      const mic = () => LH.canListen() && prefs().talkMic !== false && !self.noMic;
      // the answer, twice: normal and slow
      const tell = () => sayItem(code, cur()).then(() => alive() && LH.wait(600)).then(() => alive() && sayItem(code, cur(), 0.75));
      const cur = () => item(code, self.list[self.i]);
      // one listening attempt -> 'great' | 'good' | 'weak' | 'silent' | 'off'
      const hear = (it) => {
        self.show(`🎤 ${G('תורך', 'תורך')}, ${G('אמור', 'אמרי')} בקול...`, false, { heard: '' });
        return LH.listen(asrLang(code), part => { if (alive()) self.show(`🎤 ${G('ממשיך', 'ממשיכה')} להקשיב...`, false, { heard: part }); }).then(r => {
          if (!alive()) return 'off';
          if (r.st === 'ok') {
            const m = LH.matchSpeech(r.alts, [it.t], code, r.conf);
            return { g: m.grade, heard: m.heard, weak: m.weak || [] };
          }
          if (r.st === 'nomatch' || r.st === 'stopped') return { g: 'silent' };
          // no permission / no internet / no language: carry on without the mic
          self.noMic = true; // this session only: the toggle stays as the learner set it
          toast('הזיהוי הקולי לא זמין עכשיו, ממשיכים בלי מיקרופון');
          return { g: 'off' };
        });
      };
      const react = (it, res, second) => {
        const key = itemKey(code, it.id);
        if (res.g === 'great' || res.g === 'good') {
          self.ok++; self.n++;
          tone(true); LH.mark(key, true);
          if (res.g === 'great') { LH.missDone(code, it.id); LH.workDone && LH.workDone(code, it.t); }
          self.show(res.g === 'great' ? '✔ ' + (second ? 'עכשיו בדיוק!' : 'מצוין!') : '✔ טוב!', true, { heard: res.heard, grade: res.g });
          if (res.g === 'good' && res.weak.length) {
            return sayHe(G('טוב! רק שים לב למילה', 'טוב! רק שימי לב למילה'), true).then(() => alive() && sayT(code, res.weak[0], 0.6))
              .then(() => alive() && LH.wait(300)).then(() => alive() && sayItem(code, it));
          }
          return sayHe(second ? 'יפה, עכשיו זה מדויק' : praiseHe(), true).then(() => alive() && LH.wait(200)).then(() => alive() && sayItem(code, it));
        }
        self.n++;
        tone(false); LH.mark(key, false); LH.missAdd(code, it.id);
        if (LH.workAdd) LH.workAdd(code, it.t, plainHe(it.he), it.tr);
        self.show('✖ כמעט. ככה אומרים:', true, { heard: res.heard, grade: 'weak' });
        return sayHe(res.heard ? 'כמעט. ככה אומרים' : G('לא שמעתי. ככה אומרים', 'לא שמעתי. ככה אומרים'), true).then(() => alive() && tell());
      };
      const step = () => {
        if (!alive()) return;
        const it = cur();
        self.show('🇮🇱 שאלה בעברית', false);
        sayHe('איך אומרים, ' + plainHe(it.he) + '?', true)
          .then(() => {
            if (!alive()) return;
            if (!mic()) {
              // without a mic: a few seconds to answer, then the answer twice
              self.show(`🎤 ${G('תורך', 'תורך')} לענות בקול...`, false);
              return LH.wait(3500).then(() => { if (!alive()) return; self.show('🔊 התשובה', true); return tell(); });
            }
            return hear(it).then(res => {
              if (!alive() || res === 'off') return;
              if (res.g === 'off') { self.show('🔊 התשובה', true); return tell(); }
              if (res.g === 'silent') {
                // nothing heard: a second chance before the answer
                return sayHe(G('לא שמעתי. נסה שוב', 'לא שמעתי. נסי שוב'), true).then(() => alive() && hear(it)).then(r2 => {
                  if (!alive() || !r2 || r2 === 'off') return;
                  if (r2.g === 'silent' || r2.g === 'off') { self.n++; self.show('🔊 התשובה', true); return sayHe('הנה התשובה', true).then(() => alive() && tell()); }
                  return react(it, r2);
                });
              }
              if (res.g === 'weak') {
                // wrong: say it slowly, then one more try
                return react(it, res).then(() => alive() && LH.wait(300)).then(() => alive() && sayHe(G('עכשיו אתה', 'עכשיו את'), true))
                  .then(() => alive() && hear(it)).then(r2 => {
                    if (!alive() || !r2 || r2 === 'off' || r2.g === 'silent' || r2.g === 'off') return;
                    if (r2.g !== 'weak') { self.ok++; tone(true); self.show('✔ עכשיו בדיוק!', true, { heard: r2.heard, grade: r2.g }); return sayHe('יפה מאוד! עכשיו זה נכון', true); }
                    self.show('נמשיך, המילה תחזור שוב', true, { heard: r2.heard, grade: 'weak' });
                    return sayHe('נתרגל את זה שוב בהמשך', true);
                  });
              }
              return react(it, res);
            });
          })
          .then(() => alive() && LH.wait(900))
          .then(() => { if (!alive()) return; self.i = (self.i + 1) % self.list.length; step(); });
      };
      step();
    }
  };

  // ---------- GUIDED DIALOGUE (the learner answers out loud, speech recognition checks it)
  const dlgKey = (code, id) => `dlg:${code}:${id}`;
  function dlgDone(code) { return LH.DIALOGS.filter(d => LH.S.lessons[dlgKey(code, d.id)]).length; }
  const asrLang = code => L(code).asr || L(code).tts;
  const GRADE = { great: 'מצוין', good: 'טוב', weak: 'טעון שיפור' };

  function screenDialogs(code) {
    const l = L(code), mic = LH.canListen(), work = LH.workList(code), dmode = prefs().dlgMode || 'reply';
    const rows = LH.DIALOGS.map(d => {
      const st = LH.S.lessons[dlgKey(code, d.id)];
      return `<button class="lvl" data-on="open" data-arg="${d.id}"><div class="n" style="background:${l.color}33">${P(d.icon)}</div>
        <div class="grow"><div class="t">${esc(d.he)}</div><div class="d">${esc(d.intro)}</div></div>
        <div class="st">${st ? '⭐'.repeat(st.stars) : d.turns.length + ' תורות'}</div></button>`;
    }).join('');
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">🎙️ דו-שיח · ${esc(l.name)}</div><div class="pill">${dlgDone(code)}/${LH.DIALOGS.length}</div></div>
      <div class="sec">איך לתרגל?</div>
      <div class="dmodes">
        <button class="dmode ${dmode === 'reply' ? 'on' : ''}" data-on="mode" data-arg="reply">${P('💬')}<b>עונים ב${esc(l.name)}</b><span>הוא אומר "${esc(item(code, 'p_how_are_you').t)}" ו${G('אתה עונה', 'את עונה')} לו ב${esc(l.name)}: "${esc(item(code, 'p_good_thanks').t)}"</span></button>
        <button class="dmode ${dmode === 'he' ? 'on' : ''}" data-on="mode" data-arg="he">${P('🇮🇱')}<b>מתרגמים לעברית</b><span>הוא אומר "${esc(item(code, 'p_how_are_you').t)}" ו${G('אתה אומר', 'את אומרת')} בעברית: "מה שלומך"</span></button>
      </div>
      <div class="note">${G('תקוע? יש 💡 רמז ו-🙈 הצג תשובות.', 'תקועה? יש 💡 רמז ו-🙈 הצג תשובות.')}
        ${mic ? (LH.isAndroid ? '' : '<br>במחשב זיהוי הדיבור צריך אינטרנט ומיקרופון.') : '<br><b>במכשיר הזה אין זיהוי דיבור</b>, אז מתרגלים עם "הצג תשובות": אומרים בקול ובודקים לבד.'}</div>
      ${rows}
      ${work.length ? `<div class="sec">📌 מילים לעבוד עליהן (${work.length})</div>
        <div class="list">${work.slice(0, 12).map(w => `<button class="it" data-on="wsay" data-arg="${esc(w.t)}"><span class="e">🐢</span><span class="g"><span class="a" style="display:block">${tx(code, w.t)}</span><span class="b">${esc(w.tr)}${w.tr && w.he ? ' — ' : ''}${esc(w.he)} · ${w.n} ${w.n === 1 ? 'פעם' : 'פעמים'}</span></span><span class="sp">🔊</span></button>`).join('')}</div>
        <button class="btn b1" style="background:${l.color};margin-top:6px" data-on="wpractice">🎤 תרגל את המילים האלה</button>` : ''}
    </div>${nav('talk')}`, Object.assign({
      back: LH.back, open: id => startDialog(code, id),
      mode: m => { prefs().dlgMode = m; LH.save(); swap(screenDialogs, code); },
      wsay: t => { LH.hush(); sayT(code, t, 0.6); },
      wpractice: () => startWorkPractice(code)
    }, NAV));
  }

  function startDialog(code, id) {
    const dlg = LH.DIALOGS.find(d => d.id === id);
    go(dlgScreen, { code, dlg, i: 0, right: 0, wrong: 0, mode: prefs().dlgMode || 'reply' });
  }

  // the "work on these" list as a practice run: the app says each phrase, the learner repeats it
  function startWorkPractice(code) {
    const list = LH.workList(code).slice(0, 8);
    if (!list.length) return;
    const dlg = { id: 'work', practice: true, he: 'מילים לעבוד עליהן', icon: '📌',
      turns: list.map(w => ({ model: { t: w.t, tr: w.tr, he: w.he }, cue: G('אמור בקול', 'אמרי בקול') + (w.he ? ': ' + w.he : ''), ans: [], texts: [{ t: w.t, tr: w.tr, he: w.he }] })) };
    go(dlgScreen, { code, dlg, i: 0, right: 0, wrong: 0 });
  }

  // accepted answers of a turn in this language, in hint order: [{t, tr, he, id}]
  function dlgAnswers(code, turn) {
    const out = [], seen = {};
    const add = a => { if (a && a.t && !seen[a.t]) { seen[a.t] = 1; out.push(a); } };
    (turn.texts || []).forEach(add);
    turn.ans.forEach(x => {
      if (x === 'reply') { const r = turn.say && item(code, turn.say).card && item(code, turn.say).card.reply; if (r) add({ t: r.t, tr: r.tr, he: r.he }); }
      else { const it = item(code, x); add({ t: it.t, tr: it.tr, he: plainHe(it.he), id: x, say: it.say }); }
    });
    ((turn.alt || {})[code] || []).forEach(t => add({ t, tr: '', he: '' }));
    return out;
  }

  function dlgScreen(D) {
    const code = D.code, l = L(code), turn = D.dlg.turns[D.i];
    if (!turn) return dlgEnd(D);
    const run = D.run = (D.run || 0) + 1;
    const alive = () => D.run === run && document.getElementById('mic');
    // two styles: 'reply' = answer the partner in the language; 'he' = say in Hebrew what the partner said
    if (D.mode === 'he' && !turn.say && !turn.model) { D.i++; return dlgScreen(D); }
    const heMode = D.mode === 'he' && !!turn.say && !turn.model;
    const sayA = (s, rate) => heMode ? sayHe(s, true) : sayT(code, s, rate);
    const txA = s => heMode ? `<span class="rtl">${esc(s)}</span>` : tx(code, s);
    const ans = heMode ? [{ t: plainHe(C[turn.say].he).replace(/[?!.,؟]/g, '').trim(), tr: '', he: plainHe(C[turn.say].he) }] : dlgAnswers(code, turn), hint = ans[0];
    const task = heMode ? P('🇮🇱') + ' המשימה: ' + G('אמור', 'אמרי') + ' בעברית מה הוא אמר'
      : turn.model ? P('🗣️') + ' המשימה: ' + G('חזור', 'חזרי') + ' על המשפט בקול' : P('💬') + ' המשימה: ' + G('ענה', 'עני') + ' לו ב' + l.name + (turn.cue ? ' (מה לענות כתוב למטה)' : '');
    // the partner's line, or in a practice run the phrase to repeat (shown, not hidden)
    const line = turn.say ? item(code, turn.say) : turn.model || null;
    const mic = LH.canListen();
    let tries = 0, solved = false, grades = [];
    const pct = Math.round(100 * D.i / D.dlg.turns.length);
    const ansHtml = a => `<div class="cl"><span class="v"><b>${txA(a.t)}</b>${a.tr || a.he ? `<span class="tl">${esc(a.tr)}${a.tr && a.he ? ' — ' : ''}${esc(a.he)}</span>` : ''}</span><button class="sp" data-on="sayans" data-arg="${esc(a.t)}">🔊</button></div>`;
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="prog"><i style="width:${pct}%;background:${l.color}"></i></div><div class="pill">${D.i + 1}/${D.dlg.turns.length}</div></div>
      <div class="q">${D.dlg.icon} ${esc(D.dlg.he)} · ${esc(l.name)}</div>
      <div class="dtask">${task}</div>
      ${line ? `<div class="bub"><div class="who">🧑</div><div class="grow">
        <div class="row2" style="justify-content:flex-start;margin-top:0"><button data-on="replay">🔊 שוב</button><button data-on="slow">🐢 לאט</button>${turn.model ? '' : '<button data-on="show">👁 מה נאמר?</button>'}</div>
        <div id="lineTx" style="display:${turn.model ? 'block' : 'none'}"><div class="tg" style="color:${l.color}">${tx(code, line.t)}</div><div class="tl">${esc(line.tr)}${line.tr && line.he ? ' — ' : ''}${esc(plainHe(line.he || ''))}</div></div>
      </div></div>` : ''}
      ${turn.cue && !heMode ? `<div class="prompt" style="margin-top:12px"><div class="e">🎬</div><div class="tx" style="font-size:18px">${esc(turn.cue)}</div><button class="sp" data-on="cue">🔊</button></div>` : ''}
      <div class="say" style="margin-top:14px">
        <button class="orb mic" id="mic" data-on="mic" style="background:radial-gradient(circle,${l.color}ee 0%,${l.color} 50%,${l.color}88 100%)">🎤</button>
        <div class="hid" id="mst">${mic ? 'מקשיבים למשפט...' : 'אין זיהוי דיבור במכשיר הזה. אמור את התשובה בקול, ואז "הצג תשובות".'}</div>
        <div class="heard" id="heard"></div>
        <div class="grades" id="grades"></div>
      </div>
      <div id="fbBox"></div>
      <div class="row2"><button data-on="hint">💡 רמז</button><button data-on="answers">🙈 הצג תשובות</button><button data-on="skip">⏭ דלג</button></div>
      <div id="hintBox"></div>
      <div style="height:170px"></div>
    </div><div id="dock"></div>`, {
      quit: () => LH.back(),
      replay: () => { LH.hush(); speakLine().then(() => alive() && listen()); },
      slow: () => { LH.hush(); speakLine(0.6).then(() => alive() && listen()); },
      show: () => { const e = document.getElementById('lineTx'); e.style.display = e.style.display === 'none' ? 'block' : 'none'; },
      cue: () => { LH.hush(); sayHe(turn.cue, true).then(() => alive() && listen()); },
      mic: () => { if (solved) return; if (!mic) return showAnswers(); LH.hush(); listen(); },
      hint: () => showHint(true),
      answers: () => showAnswers(),
      skip: () => { LH.hush(); if (!solved) D.wrong++; dlgNext(D); },
      sayans: t => { LH.hush(); const a = ans.find(x => x.t === t); sayA((a && a.say) || t); }
    });

    function speakLine(rate) { return line ? (() => { setMic('talk'); return sayItem(code, line, rate).then(() => setMic('')); })() : Promise.resolve(); }
    function status(m) { const e = document.getElementById('mst'); if (e) e.textContent = m; }
    function setMic(c) { const m = document.getElementById('mic'); if (m) m.className = 'orb mic' + (c ? ' ' + c : ''); }
    function showHint(say) {
      const box = document.getElementById('hintBox'); if (!box || !hint) return;
      box.innerHTML = `<div class="card"><div class="cl"><span class="k">💡</span><span class="v">אפשר לענות: <b>${esc(hint.he || '')}</b></span></div>${ansHtml(hint)}</div>`;
      bind(box, { sayans: t => { LH.hush(); sayA(hint.say || t); } });
      if (say && hint.he) sayHe('אפשר לענות, ' + hint.he, true);
    }
    function showAnswers() {
      LH.hush(); setMic('');
      modal(`<div class="ttl" style="margin:6px 0 10px">תשובות טובות</div>
        <div class="note">אמור אחת מהן בקול, ואז סמן.</div>
        <div class="card">${ans.map(ansHtml).join('')}</div>
        <button class="btn b1" style="background:${l.color};margin-top:14px" data-on="said">✔ אמרתי את זה</button>
        <button class="btn b2" style="margin-top:8px" data-on="close">חזרה</button>`, {
        sayans: t => { LH.hush(); const a = ans.find(x => x.t === t); sayA((a && a.say) || t); },
        said: () => { closeModal(); success(null); }
      });
    }
    function listen() {
      if (!mic || solved || !alive()) return;
      setMic('on'); status('🎤 דבר עכשיו...');
      const heard = document.getElementById('heard'); if (heard) heard.textContent = '';
      LH.listen(heMode ? 'he-IL' : asrLang(code), p => { const h = document.getElementById('heard'); if (h && D.run === run) h.textContent = p; }).then(r => {
        if (!alive() || solved) return;
        setMic('');
        if (r.st === 'ok') {
          const m = LH.matchSpeech(r.alts, ans.map(a => a.t), heMode ? 'he' : code, r.conf);
          const h = document.getElementById('heard'); if (h) h.textContent = '"' + m.heard + '"';
          addGrade(m.grade);
          return m.ok ? success(m.heard, m) : miss(m);
        }
        const msg = {
          nomatch: G('לא שמעתי. לחץ על 🎤 ודבר', 'לא שמעתי. לחצי על 🎤 ודברי'), stopped: G('לחץ', 'לחצי') + ' על 🎤 כדי לענות',
          denied: 'אין הרשאה למיקרופון. אפשר לאשר בהגדרות, או להשתמש ב"הצג תשובות".',
          nomic: 'לא נמצא מיקרופון. אפשר להשתמש ב"הצג תשובות".',
          network: 'זיהוי הדיבור צריך אינטרנט. אפשר להשתמש ב"הצג תשובות".',
          lang: `אין זיהוי דיבור ל${l.name} במכשיר. אפשר להשתמש ב"הצג תשובות".`,
          busy: 'המיקרופון תפוס. ' + G('לחץ', 'לחצי') + ' על 🎤 שוב', unavailable: 'אין זיהוי דיבור במכשיר הזה. השתמש ב"הצג תשובות".'
        }[r.st] || 'משהו השתבש. ' + G('לחץ', 'לחצי') + ' על 🎤 שוב';
        status(msg);
      });
    }
    // every attempt gets a grade chip: מצוין / טוב / טעון שיפור
    function addGrade(g) {
      grades.push(g);
      const box = document.getElementById('grades'); if (!box) return;
      box.innerHTML = grades.map((x, i) => `<span class="gr ${x}">${i + 1}. ${GRADE[x]}</span>`).join('');
    }
    // written + spoken pronunciation feedback: the word (or the whole phrase) to work on, said slowly
    function feedback(target, words, good) {
      const box = document.getElementById('fbBox'); if (!box) return Promise.resolve();
      const one = words.length && words.length < target.t.split(/\s+/).length ? words[0] : '';
      const what = one || target.t;
      const label = good ? G('שים', 'שימי') + (one ? ' לב למילה' : ' לב למשפט') : G('תעבוד', 'תעבדי') + (one ? ' על המילה הזו' : ' על המשפט הזה');
      box.innerHTML = `<div class="fb ${good ? 'good' : 'weak'}"><div class="k">${good ? '🟡' : '🗣️'}</div><div class="grow"><div class="lb">${label}:</div>
        <div class="w" style="color:${l.color}">${txA(what)}</div>${!one && target.tr ? `<div class="tl">${esc(target.tr)}</div>` : ''}</div>
        <button class="sp" data-on="fbslow">🐢</button></div>`;
      bind(box, { fbslow: () => { LH.hush(); sayA(one ? what : (target.say || what), 0.6); } });
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return sayHe(label, true).then(() => alive() && LH.wait(150)).then(() => alive() && sayA(one ? what : (target.say || what), 0.6));
    }
    function miss(m) {
      tries++;
      tone(false);
      // what the learner was trying to say: the closest answer, or the hint when it was something else
      const target = m && m.score >= 0.3 ? ans[m.ans] || hint : hint;
      if (!heMode) LH.workAdd(code, target.t, target.he, target.tr);
      if (tries === 1) showHint(false);
      if (tries >= 3) {
        D.wrong++; solved = true;
        status('הנה התשובה. שמע ונסה בפעם הבאה');
        const dock = document.getElementById('dock');
        dock.innerHTML = `<div class="dock badd"><div class="msg">✖ טעון שיפור — ${heMode ? 'הוא אמר: ' : 'אומרים: '}${txA(target.t)}</div><div class="row2" style="margin:0 0 10px"><button data-on="retry">🔁 ${G('נסה', 'נסי')} שוב</button></div><button class="btn" data-on="next">המשך</button></div>`;
        bind(dock, { next: () => dlgNext(D), retry: () => { D.wrong--; solved = false; tries = 0; dock.innerHTML = ''; listen(); } });
        if (heMode) sayHe('הוא אמר: ' + target.he, true).then(() => alive() && LH.wait(300)).then(() => alive() && speakLine());
        else sayHe('אומרים כך').then(() => alive() && sayT(code, target.say || target.t)).then(() => alive() && LH.wait(300)).then(() => alive() && sayT(code, target.say || target.t, 0.6));
        return;
      }
      status(tries === 1 ? G('טעון שיפור. שמע לאט ונסה שוב', 'טעון שיפור. שמעי לאט ונסי שוב') : 'עוד ניסיון אחד');
      feedback(target, (m && m.weak) || [], false).then(() => alive() && LH.wait(250)).then(() => alive() && listen());
    }
    function success(heard, m) {
      if (solved) return;
      solved = true; D.right++;
      tone(true);
      const hit = ans.find(a => a.id) || null;
      if (hit) LH.mark(itemKey(code, hit.id), true);
      const said = m ? ans[m.ans] || hint : null;
      // a clear answer takes the phrase off the "work on it" list
      if (m && m.grade === 'great') { LH.workDone(code, said.t); LH.workDone(code, hint.t); }
      setMic('ok'); status(heard ? 'הבנתי אותך!' : '');
      const praise = !m || m.grade === 'great' ? pick(PRAISE) : 'טוב!';
      const react = !turn.say && hint.id && item(code, hint.id).card && item(code, hint.id).card.reply;
      const dock = document.getElementById('dock');
      dock.innerHTML = `<div class="dock okd"><div class="msg">✔ ${praise}</div>${react ? `<div class="mut" style="margin:-4px 0 10px">🧑 ${tx(code, react.t)} — ${esc(react.he)}</div>` : ''}<button class="btn" data-on="next">המשך</button></div>`;
      bind(dock, { next: () => dlgNext(D) });
      // "good": understood, but a word was a bit off: say which one, slowly, before moving on
      const tip = m && m.grade === 'good' && m.weak.length ? () => feedback(said, m.weak, true) : () => Promise.resolve();
      sayHe(praise)
        .then(() => alive() && tip())
        .then(() => alive() && react && LH.wait(200).then(() => alive() && sayT(code, react.t)))
        .then(() => alive() && LH.wait(m && m.grade === 'good' ? 1200 : 700))
        .then(() => { if (alive()) dlgNext(D); });
    }

    // the partner speaks, then the Hebrew cue, then the mic opens
    LH.wait(300)
      .then(() => alive() && speakLine())
      .then(() => alive() && (turn.cue || heMode) && line && LH.wait(200))
      .then(() => alive() && (heMode ? sayHe('מה הוא אמר? ' + G('תגיד', 'תגידי') + ' בעברית', true) : turn.cue && sayHe(turn.cue, true)))
      .then(() => alive() && listen());
  }

  function dlgNext(D) { LH.hush(); D.i++; swap(dlgScreen, D); }

  function dlgEnd(D) {
    const l = L(D.code);
    const stars = D.wrong === 0 ? 3 : D.wrong <= 2 ? 2 : 1;
    const k = dlgKey(D.code, D.dlg.id), old = LH.S.lessons[k];
    if (!D.dlg.practice && (!old || old.stars < stars)) { LH.S.lessons[k] = { stars }; LH.save(); }
    render(`<div class="scr nonav"><div class="end">
      <div class="e">${P(stars === 3 ? '🏆' : stars === 2 ? '🎉' : '💪', 'endpic')}</div>
      <div class="t">${stars === 3 ? 'שיחה מושלמת!' : stars === 2 ? 'כל הכבוד!' : 'סיימת! עוד קצת תרגול'}</div>
      <div class="mut">${D.dlg.icon} ${esc(D.dlg.he)} · ${esc(l.name)}</div>
      <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <div class="stats"><div><b>${D.right}</b><span>תשובות טובות</span></div><div><b>${D.wrong}</b><span>דילוגים וטעויות</span></div></div>
      <button class="btn b1" style="background:${l.color};margin-bottom:10px" data-on="again">🔁 עוד פעם</button>
      <button class="btn b2" data-on="done">חזרה לדו-שיחים</button>
    </div></div>`, {
      again: () => {
        if (D.dlg.practice && !LH.workList(D.code).length) { toast('הרשימה ריקה. כל הכבוד!'); return LH.back(); }
        stack.pop();
        if (D.dlg.practice) startWorkPractice(D.code); else startDialog(D.code, D.dlg.id);
      },
      done: () => LH.back()
    });
    sayHe(stars === 3 ? 'שיחה מושלמת! כל הכבוד' : 'כל הכבוד, סיימת את השיחה', true);
  }

  // ---------- DAILY LESSON + first-run question (minutes per day)
  const MINUTES = [[5, 'קליל', '☕'], [10, 'רגיל', '🙂'], [20, 'רציני', '💪'], [30, 'מתמיד', '🔥'], [60, 'אלוף', '🏆']];
  // about 4 questions a minute; the daily lesson covers that many items (each item = about 2 questions)
  const goalFor = m => Math.round(m * 4);
  const dayStr = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function dailyLang() { const c = LH.S.lastLang; return c && L(c) ? c : codes()[0]; }
  function onboarding(again) {
    const p = prefs();
    modal(`<div class="onb">${P('🎯', 'onbpic')}
      <div class="row2" style="margin:6px 0 4px"><span class="mut" style="align-self:center">לפנות אליי:</span><button class="chip ${p.me !== 'f' ? 'on' : ''}" data-on="me" data-arg="m">אתה</button><button class="chip ${p.me === 'f' ? 'on' : ''}" data-on="me" data-arg="f">את</button></div>
      <div class="ttl" style="margin:8px 0 6px">כמה דקות ביום ${p.me === 'f' ? 'תלמדי' : 'תלמד'}?</div>
      <div class="mut" style="text-align:center;margin-bottom:14px">לפי זה נבנה לך כל יום שיעור יומי מוכן. אפשר לשנות בהגדרות.</div>
      <div class="list">${MINUTES.map(m => `<button class="it ${p.minutes === m[0] ? 'sel' : ''}" data-on="set" data-arg="${m[0]}"><span class="e">${P(m[2])}</span><span class="g"><span class="a" style="display:block">${m[0] === 60 ? 'שעה' : m[0] + ' דקות'} ביום</span><span class="b">${m[1]} · כ-${goalFor(m[0])} שאלות</span></span></button>`).join('')}</div></div>`,
      { me: v => { p.me = v; LH.save(); onboarding(again); },
        set: v => { p.minutes = +v; p.goal = goalFor(+v); LH.save(); closeModal(); if (again) swap(screenSettings); else { swap(screenHome); if (!p.topics) topicsPicker(false); sayHe(G('מצוין', 'מעולה') + '! כל יום יחכה לך שיעור יומי של ' + (v == 60 ? 'שעה' : v + ' דקות'), true); } } });
  }

  // ---------- TOPICS I LIKE: the daily lesson brings their new words first (all levels)
  const TOPICS = [
    { id: 'food', he: 'אוכל ומסעדות', e: '🍽️', cats: ['food', 'drink', 'eat', 'm_food', 'w2_kitchen', 's_shop', 'w2_n_food', 's_b_food'] },
    { id: 'travel', he: 'טיולים ונסיעות', e: '✈️', cats: ['way', 'transport', 'city', 'm_out', 'w2_travel', 's_travel', 'w2_n_city', 's_b_city', 'w2_w_car'] },
    { id: 'work', he: 'עבודה ולימודים', e: '💼', cats: ['work', 'w2_jobs', 's_work', 'w2_n_school', 'm_n_work', 'w2_n_tech', 'm_n_tech', 's_b_tech', 'w2_w_news', 'w2_w_law'] },
    { id: 'family', he: 'משפחה וחברים', e: '👨‍👩‍👧', cats: ['people', 'intro', 'm_people', 's_talk', 's_a_family', 'w2_w_faith'] },
    { id: 'shop', he: 'קניות', e: '🛍️', cats: ['shop', 'clothes', 'colors', 'w2_shop', 's_shop', 'w2_n_money', 'm_n_shop'] },
    { id: 'home', he: 'בית ויום-יום', e: '🏠', cats: ['home', 'daily', 'time', 'num', 'm_routine', 'w2_house', 's_past', 's_future', 'w2_n_time', 'm_n_home', 's_a_home', 's_a_stories', 'w2_w_tools'] },
    { id: 'health', he: 'בריאות וגוף', e: '🩺', cats: ['feel', 'body', 'w2_health', 's_problem', 'm_n_health', 's_b_health'] },
    { id: 'nature', he: 'טבע וחיות', e: '🌳', cats: ['animals', 'nature', 'w2_nature', 'w2_w_sci'] },
    { id: 'fun', he: 'ספורט ופנאי', e: '⚽', cats: ['w2_sport', 'w2_feel', 's_opinion', 's_a_feelings', 'w2_w_art'] },
    { id: 'talk', he: 'שיחה ונימוס', e: '💬', cats: ['greet', 'polite', 'qwords', 'verbs', 'adj', 'w2_verbs', 'w2_adj', 'w2_n_mind', 'w2_n_adv', 'w2_w_char', 'w2_w_life'] },
  ];
  function topicCats() { const s = new Set(); (prefs().topics || []).forEach(t => { const T = TOPICS.find(x => x.id === t); if (T) T.cats.forEach(c => s.add(c)); }); return s; }
  function topicsPicker(again) {
    const p = prefs(), sel = new Set(p.topics || []);
    const draw = () => modal(`<div class="onb">${P('❤️', 'onbpic')}<div class="ttl" style="margin:8px 0 6px">מה מעניין ${G('אותך', 'אותך')}?</div>
      <div class="mut" style="text-align:center;margin-bottom:12px">השיעור היומי יביא קודם מילים מהנושאים שבחרת. אפשר לבחור כמה.</div>
      <div class="topics">${TOPICS.map(t => `<button class="topic ${sel.has(t.id) ? 'on' : ''}" data-on="t" data-arg="${t.id}">${P(t.e)}<span>${esc(t.he)}</span></button>`).join('')}</div>
      <button class="btn b1" style="margin-top:14px" data-on="ok">${sel.size ? '✔ שמור (' + sel.size + ')' : 'דלג, הכל מעניין אותי'}</button></div>`, {
      t: id => { sel.has(id) ? sel.delete(id) : sel.add(id); draw(); },
      ok: () => { p.topics = [...sel]; LH.save(); closeModal(); if (again) swap(screenSettings); else if (sel.size) toast('השיעור היומי יתמקד בנושאים שבחרת'); }
    });
    draw();
  }
  function dailyCard() {
    if (!codes().length) return '';
    const code = dailyLang(), l = L(code), d = LH.S.daily;
    const done = d && d.date === dayStr() && d.code === code && d.done;
    const miss = LH.missList(code).length, due = dueKeys(code).length;
    const what = [miss ? `${miss} טעויות לחזור עליהן` : '', due ? `${due} לחזרה` : '', 'מילים חדשות'].filter(Boolean).join(' · ');
    // a square like the mini-game cards: tap = start, the small chip = change language
    return `<button class="cat game sq wide" data-on="daily" title="${esc(what)}" style="background:linear-gradient(150deg,#5b9bff,#4f6fe0)">
      <span class="sqchip" data-on="dailyLang" data-stop="1">${FLAG[code] ? P(FLAG[code]) : 'ع'} החלף</span>
      <div class="e">${P(done ? '✅' : '📅')}</div><div class="t">${done ? 'הושלם! עוד סיבוב' : 'השיעור היומי'}</div>
      <div class="d">${esc(l.name)} · ${prefs().minutes || 10} דקות</div>
      ${bar(Math.min(100, Math.round(100 * LH.todayCount() / prefs().goal)), '#fff')}
    </button>`;
  }
  function pickLang(title, cb) {
    modal(`<div class="ttl" style="margin:6px 0 12px">${esc(title)}</div><div class="list">${codes().map(c => `<button class="it" data-on="c" data-arg="${c}"><span class="e">${FLAG[c] ? P(FLAG[c]) : '<b style="color:var(--acc)">ع</b>'}</span><span class="g"><span class="a" style="display:block">${esc(L(c).name)}</span><span class="b">${tx(c, L(c).native)}</span></span></button>`).join('')}</div>`,
      { c: c => { closeModal(); cb(c); } });
  }
  // mostly yesterday's mistakes, then words due for review, then new words from the next topic
  function startDaily(code, more) {
    code = code || dailyLang();
    const items = Math.max(4, Math.round(prefs().goal / 2.2));
    const steps = [], used = {}, lm = learnMode(code);
    let nItems = 0;
    const add = (k, kind) => {
      if (used[k] || nItems >= items) return; used[k] = 1;
      if (k.indexOf('L:') !== 0 && !C[k]) return;
      nItems++;
      if (k.indexOf('L:') === 0) { const i = +k.slice(2); steps.push({ t: 'lhear', i }, { t: 'lsound', i }); return; }
      // beginner: only "which of the 4 is it?" questions, never "how do you say X?"
      if (kind === 'new') steps.push({ t: 'intro', id: k }, { t: lm ? 'read' : 'pick', id: k });
      else steps.push({ t: 'listen', id: k }, { t: lm ? 'read' : pick(['pick', 'read'].concat(item(code, k).sit ? ['sit'] : [])), id: k });
    };
    LH.missList(code).slice(0, Math.ceil(items * 0.6)).forEach(k => add(k));
    shuffle(dueKeys(code)).forEach(k => add(k.slice(code.length + 1)));
    // new material from the learner's level (beginner if that level's content is not there yet)
    let lv = levelOf(code) || 1;
    if (!levelReady(code, lv)) lv = 1;
    // new items: the learner's favourite topics first (random order inside), then everything else
    const fav = topicCats();
    const fresh = shuffle(conceptIds(null, null, lv, code).filter(id => !LH.learned(itemKey(code, id))));
    fresh.filter(id => fav.has(C[id].cat)).concat(fresh.filter(id => !fav.has(C[id].cat))).forEach(id => add(id, 'new'));
    if (!steps.length) shuffle(conceptIds(null, null, lv, code)).forEach(id => add(id));
    const intro = steps.filter(s => s.t === 'intro'), rest = steps.filter(s => s.t !== 'intro');
    runLesson({ code, title: more ? 'שיעור יומי · סיבוב נוסף' : 'השיעור היומי', steps: intro.concat(spread(rest)), again: { k: 'daily' } });
  }

  // ---------- MINI-GAMES tab: one language picked at the top, every game plays in it
  function gameLang() { const c = LH.S.gameLang; return c && L(c) ? c : dailyLang(); }
  function setGameLang(c) { LH.S.gameLang = c; LH.save(); }
  function screenGames() {
    const gl = gameLang(), l = L(gl);
    const best = (LH.S.best || {})[gl] || 0;
    render(`<div class="scr">
      <div class="top"><div style="width:40px"></div><div class="ttl">${P('🎮')} משחקונים</div><button class="ib" data-on="gear" title="הגדרות">${P('⚙️')}</button></div>
      <div class="sec">באיזו שפה משחקים?</div>
      <div class="chips">${codes().map(c => `<button class="chip ${c === gl ? 'on' : ''}" data-on="glang" data-arg="${c}"${c === gl ? ` style="background:${L(c).color};border-color:${L(c).color};color:#fff"` : ''}>${FLAG[c] ? P(FLAG[c]) + ' ' : ''}${esc(L(c).name)}</button>`).join('')}</div>
      <div class="note">כל המשחקונים למטה יהיו ב${esc(l.name)}.</div>
      <div class="cats">
        <button class="cat game vivid" data-on="speed" style="background:linear-gradient(150deg,#ff8a3d,#ff5d73)"><div class="e">${P('⏱️')}</div><div class="t">משחק מהירות</div><div class="d">10 שניות לכל שאלה · שיא: ${best}</div></button>
        <button class="cat game vivid" data-on="battle" style="background:linear-gradient(150deg,#7b5cff,#4f8cff)"><div class="e">${P('⚔️')}</div><div class="t">קרב חברים</div><div class="d">שניים על טלפון אחד · עד 10</div></button>
        <button class="cat game vivid" data-on="pairs" style="background:linear-gradient(150deg,#20c997,#0ea5a0)"><div class="e">${P('🧩')}</div><div class="t">חבר את הזוגות</div><div class="d">עברית מול ${esc(l.name)} · 5 סיבובים</div></button>
        <button class="cat game vivid dark" data-on="picsay" style="background:linear-gradient(150deg,#ffc94d,#ff9a3d)"><div class="e">${P('🗣️')}</div><div class="t">אמור את התמונה</div><div class="d">10 תמונות לפי הרמה שלך</div></button>
        ${LH.STORIES[gl] ? `<button class="cat game vivid" data-on="story" style="background:linear-gradient(150deg,#ec4899,#a855f7)"><div class="e">${P('📖')}</div><div class="t">סיפור קצר</div><div class="d">שומעים 3-4 משפטים ועונים מה הבנת</div></button>` : ''}
        <button class="cat game vivid" data-on="heard" style="background:linear-gradient(150deg,#4f8cff,#7b5cff)"><div class="e">${P('👂')}</div><div class="t">מה הוא אמר?</div><div class="d">שומעים משפט ובוחרים מה הפירוש</div></button>
      </div>
    </div>${nav('games')}`, Object.assign({
      picsay: () => go(picSayScreen, picSayNew(gameLang())),
      heard: () => go(heardScreen, heardNew(gameLang())),
      story: () => go(storyScreen, { code: gameLang(), kind: 'story', it: pickTale(gameLang(), 'story') }),
      pairs: () => go(pairsScreen, { code: gameLang(), round: 0, rounds: 5, miss: 0, used: {} }),
      glang: c => { setGameLang(c); swap(screenGames); },
      speed: () => { speedLang = gameLang(); go(screenSpeedSetup); },
      battle: () => { battle.lang = gameLang(); go(screenBattleSetup); },
      online: () => go(screenOnline)
    }, NAV));
  }

  // ---------- SHORT STORY: listen, then answer questions in Hebrew. Data: data/en_stories.js
  function pickTale(code, kind) {
    const list = LH.STORIES[code] || [], lv = levelOf(code) || 1;
    const seen = LH.S.taleSeen = LH.S.taleSeen || {};
    let pool = list.filter(x => x.lv === lv && !seen[x.id]);
    if (!pool.length) pool = list.filter(x => !seen[x.id]);
    if (!pool.length) { list.forEach(x => delete seen[x.id]); pool = list.filter(x => x.lv === lv); if (!pool.length) pool = list; }
    const it = shuffle(pool)[0]; seen[it.id] = 1; LH.save();
    return it;
  }
  function storyScreen(S) {
    const code = S.code, l = L(code), it = S.it;
    let slow = false;
    const play = () => {
      LH.hush(); const alive = LH.live();
      let p = LH.wait(250);
      it.lines.forEach((ln, i) => {
        p = p.then(() => { if (!alive()) return; document.querySelectorAll('.tale .ln').forEach((e, j) => e.classList.toggle('now', j === i)); return sayT(code, ln[0], slow ? 0.7 : 0.95); }).then(() => alive() && LH.wait(350));
      });
      p.then(() => { if (alive()) document.querySelectorAll('.tale .ln').forEach(e => e.classList.remove('now')); });
    };
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="ttl">${P('📖')} סיפור קצר</div><div style="width:40px"></div></div>
      <div class="tale book">
        <div class="th">${P(it.e, 'tpic')}<div><div class="tt">${esc(it.title)}</div><div class="mut">${esc(l.name)} · ${LEVELS[it.lv].he}</div></div></div>
        <div class="${l.dir === 'rtl' ? 'rtl' : 'ltr'} tx">${it.lines.map((ln, i) => `<span class="ln" data-on="line" data-arg="${i}">${esc(ln[0])}</span>`).join(' ')}</div>
      </div>
      <div class="note" style="margin:10px 0">${P('🎧')} ${G('הקשב', 'הקשיבי')} לסיפור. אפשר ללחוץ על משפט כדי לשמוע אותו שוב. אחר כך יש שאלות</div>
      <div style="display:flex;gap:10px;margin-bottom:10px"><button class="btn b2" style="flex:1" data-on="again">${P('🔊')} שוב</button><button class="btn b2" style="flex:1" data-on="slow">${P('🐢')} לאט</button></div>
      <button class="btn b1" style="background:linear-gradient(90deg,#ec4899,#a855f7)" data-on="quiz">לשאלות ${P('❓')}</button>
    </div>`, {
      quit: () => { LH.hush(); LH.back(); },
      again: () => { slow = false; play(); },
      slow: () => { slow = true; play(); },
      line: i => { LH.hush(); sayT(code, it.lines[+i][0], 0.85); },
      quiz: () => { LH.hush(); swap(taleQuiz, Object.assign(S, { qi: 0, ok: 0, order: null })); }
    });
    play();
  }
  function taleQuiz(S) {
    const it = S.it, q = it.qs[S.qi];
    if (!q) return taleEnd(S);
    const opts = shuffle(q.o.map((t, i) => ({ t, ok: i === 0 })));
    let done = false;
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="tbar" style="flex:1;margin:0 12px"><i style="width:${Math.round(100 * S.qi / it.qs.length)}%;background:#a855f7"></i></div><div class="pill">${S.qi + 1}/${it.qs.length}</div></div>
      <div style="text-align:center;margin:18px 0 6px">${P(it.e, 'tpic')}</div>
      <div class="ttl" style="text-align:center;margin:0 0 22px;font-size:24px">${esc(q.q)}</div>
      <div class="opts one">${opts.map((o, i) => `<button class="opt" data-on="a" data-arg="${i}">${esc(o.t)}</button>`).join('')}</div>
      <button class="btn b2" style="margin-top:16px" data-on="back2">${P(S.kind === 'story' ? '📖' : '🎬')} ${S.kind === 'story' ? 'לשמוע שוב את הסיפור' : 'לצפות שוב'}</button>
    </div>`, {
      quit: () => { LH.hush(); LH.back(); },
      back2: () => swap(storyScreen, S),
      a: i => {
        if (done) return; done = true;
        const bs = [...document.querySelectorAll('.opts .opt')], good = opts[+i].ok;
        bs.forEach((b, j) => { if (opts[j].ok) b.classList.add('ok'); else if (j === +i) b.classList.add('no'); else b.classList.add('dim'); });
        if (good) S.ok++;
        LH.hush(); sayHe(good ? 'נכון!' : 'לא בדיוק. התשובה הנכונה: ' + q.o[0], true);
        setTimeout(() => { S.qi++; swap(taleQuiz, S); }, good ? 1100 : 2200);
      }
    });
  }
  function taleEnd(S) {
    const it = S.it, n = it.qs.length, all = S.ok === n, lines = it.lines || it.scenes.map(s => [s.t, s.he]);
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="back">✕</button><div class="ttl">${P(S.kind === 'story' ? '📖' : '🎬')} ${esc(it.title)}</div><div style="width:40px"></div></div>
      <div style="text-align:center;margin:20px 0 6px">${P(all ? '🏆' : '⭐', 'onbpic')}</div>
      <div class="ttl" style="text-align:center">${S.ok} מתוך ${n} נכון${all ? '! הבנת הכל' : ''}</div>
      <div class="sec" style="margin-top:18px">${P('📝')} מה ${S.kind === 'story' ? 'היה בסיפור' : 'אמרו בסרטון'}</div>
      <div class="tale">${lines.map(ln => `<div class="tr2" data-on="say" data-arg="${esc(ln[0])}"><div class="ltr en">${esc(ln[0])} ${P('🔊')}</div><div class="mut">${esc(ln[1])}</div></div>`).join('')}</div>
      <button class="btn b1" style="margin-top:14px;background:linear-gradient(90deg,#ec4899,#a855f7)" data-on="next">${S.kind === 'story' ? 'סיפור אחר' : 'סרטון אחר'}</button>
      <button class="btn b2" style="margin-top:10px" data-on="back">חזרה למשחקונים</button>
    </div>`, {
      back: LH.back,
      say: t => { LH.hush(); sayT(S.code, t, 0.9); },
      next: () => swap(storyScreen, { code: S.code, kind: 'story', it: pickTale(S.code, 'story') })
    });
    sayHe(all ? 'מושלם! הבנת הכל' : 'כל הכבוד!', true);
  }

  // ---------- WHAT DID HE SAY? a sentence is only heard (no text), the learner picks its Hebrew meaning. 10 rounds, by level.
  function heardPool(code) {
    // sentence length follows the level: beginner up to 5 words, intermediate 5-8, advanced 8 and more
    const lv = levelOf(code) || 1, words = id => item(code, id).t.split(' ').length;
    const all = [1, 2, 3].flatMap(n => conceptIds('s', null, n, code)).filter(id => { const t = item(code, id).t; return t && t.length <= 80 && !/^(sz|sv)_/.test(id); });
    const pool = all.filter(id => lv === 1 ? words(id) <= 5 : lv === 2 ? words(id) >= 5 && words(id) <= 8 : words(id) >= 8);
    return pool.length >= 20 ? pool : all;
  }
  function heardScreen(S) {
    const code = S.code, l = L(code);
    if (S.i >= S.ids.length) return heardEnd(S);
    const id = S.ids[S.i], it = item(code, id), me = plainHe(C[id].he);
    const others = shuffle(S.pool.filter(x => x !== id && plainHe(C[x].he) !== me)).slice(0, 3);
    const opts = shuffle([id].concat(others));
    let done = false;
    const say = rate => { LH.hush(); sayItem(code, it, rate); };
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="tbar" style="flex:1;margin:0 12px"><i style="width:${Math.round(100 * S.i / S.ids.length)}%;background:#4f8cff"></i></div><div class="pill">${S.i + 1}/${S.ids.length}</div></div>
      <div class="ttl" style="text-align:center;margin:14px 0 4px;font-size:24px">מה הוא אמר?</div>
      <div class="mut" style="text-align:center;margin-bottom:16px">${G('הקשב', 'הקשיבי')} ו${G('בחר', 'בחרי')} מה הפירוש בעברית</div>
      <div style="display:flex;gap:14px;justify-content:center;margin-bottom:22px">
        <button class="ib" data-on="hear" style="width:84px;height:84px;font-size:38px;border-radius:24px;background:#4f8cff">${P('🔊')}</button>
        <button class="ib" data-on="slow" style="width:84px;height:84px;font-size:34px;border-radius:24px">${P('🐢')}</button></div>
      <div class="opts one">${opts.map((x, i) => `<button class="opt" data-on="a" data-arg="${i}">${esc(plainHe(C[x].he))}</button>`).join('')}</div>
      <div id="hdShow" style="text-align:center;font-size:20px;font-weight:700;margin-top:16px;color:${l.color}"></div>
    </div>`, {
      quit: () => { LH.hush(); LH.back(); },
      hear: () => say(0.95), slow: () => say(0.7),
      a: i => {
        if (done) return; done = true;
        const good = opts[+i] === id;
        document.querySelectorAll('.opts .opt').forEach((b, j) => b.classList.add(opts[j] === id ? 'ok' : j === +i ? 'no' : 'dim'));
        // the sentence + word by word in Hebrew (tap a word to hear it), then "next"
        const box = document.getElementById('hdShow');
        box.innerHTML = `<div class="${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${esc(it.t)}</div>${glossHtml(code, it)}
          <button class="btn b1" id="hdNext" style="margin-top:14px;background:linear-gradient(90deg,#4f8cff,#7b5cff)">הבא ←</button>`;
        box.querySelectorAll('[data-on=pword]').forEach(b => b.onclick = () => { LH.hush(); sayT(code, b.dataset.arg, 0.85); });
        document.getElementById('hdNext').onclick = () => { LH.hush(); S.i++; swap(heardScreen, S); };
        if (good) S.ok++;
        say(0.9);
      }
    });
    LH.wait(350).then(() => say(0.95));
  }
  function heardEnd(S) {
    const n = S.ids.length, all = S.ok === n;
    render(`<div class="scr nonav" style="text-align:center">
      <div class="top"><button class="ib" data-on="back">✕</button><div class="ttl">${P('👂')} מה הוא אמר?</div><div style="width:40px"></div></div>
      <div style="margin:40px 0 10px">${P(all ? '🏆' : '⭐', 'onbpic')}</div>
      <div class="ttl">${S.ok} מתוך ${n} הבנת</div>
      <div class="mut" style="margin:8px 0 24px">${esc(L(S.code).name)} · ${LEVELS[levelOf(S.code) || 1].he}</div>
      <button class="btn b1" style="background:linear-gradient(90deg,#4f8cff,#7b5cff);margin-bottom:10px" data-on="again">${P('👂')} עוד סיבוב</button>
      <button class="btn b2" data-on="back">חזרה למשחקונים</button>
    </div>`, { back: LH.back, again: () => swap(heardScreen, heardNew(S.code)) });
    sayHe(all ? 'מושלם!' : 'כל הכבוד!', true);
  }
  const heardNew = code => { const pool = heardPool(code); return { code, pool, i: 0, ok: 0, ids: shuffle(pool).slice(0, 10) }; };

  // ---------- PAIRS: 4 Hebrew words, 4 words in the language, tap two that belong together. 5 rounds.
  function pairsScreen(G) {
    const code = G.code, l = L(code);
    if (G.round >= G.rounds) return pairsEnd(G);
    // 4 words with different Hebrew and different text, not used in an earlier round
    const pool = shuffle(gamePool(code).filter(id => id[0] === 'w' && !G.used[id])), pick = [], he = {}, tt = {};
    for (const id of pool) {
      const it = item(code, id), h = plainHe(it.he);
      if (!it.t || he[h] || tt[it.t] || h.length > 18 || it.t.length > 22) continue;
      he[h] = tt[it.t] = 1; pick.push(id); G.used[id] = 1;
      if (pick.length === 4) break;
    }
    if (pick.length < 4) return pairsEnd(G);
    const left = shuffle(pick), right = shuffle(pick);
    let sel = null, done = 0;
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="tbar" style="flex:1;margin:0 12px"><i style="width:${Math.round(100 * G.round / G.rounds)}%;background:${l.color}"></i></div><div class="pill">${G.round + 1}/${G.rounds}</div></div>
      <div class="ttl" style="margin:18px 0 26px;text-align:right;font-size:26px">חבר את הזוגות</div>
      <div class="pairs">${left.map((id, i) => `<button class="pr he" data-on="tap" data-arg="h:${id}">${esc(plainHe(item(code, id).he))}</button><button class="pr ${l.dir === 'rtl' ? 'rtl' : 'ltr'}" data-on="tap" data-arg="t:${right[i]}">${esc(item(code, right[i]).t)}</button>`).join('')}</div>
    </div>`, {
      quit: LH.back,
      tap: arg => {
        const [side, id] = arg.split(':'), btn = document.querySelector(`.pr[data-arg="${arg}"]`);
        if (!btn || btn.classList.contains('ok')) return;
        if (side === 't') { LH.hush(); sayItem(code, item(code, id)); }
        if (!sel || sel.side === side) {
          if (sel) sel.btn.classList.remove('sel');
          sel = { side, id, btn }; btn.classList.add('sel'); return;
        }
        const a = sel; sel = null; a.btn.classList.remove('sel');
        if (a.id === id) {
          [a.btn, btn].forEach(b => b.classList.add('ok'));
          if (++done === 4) setTimeout(() => { G.round++; swap(pairsScreen, G); }, 650);
        } else {
          G.miss++;
          [a.btn, btn].forEach(b => { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); });
        }
      }
    });
  }
  function pairsEnd(G) {
    const l = L(G.code), n = G.round * 4;
    render(`<div class="scr nonav" style="text-align:center">
      <div class="top"><button class="ib" data-on="back">✕</button><div class="ttl">${P('🧩')} חבר את הזוגות</div><div style="width:40px"></div></div>
      <div style="margin:40px 0 10px">${P(G.miss === 0 ? '🏆' : '⭐', 'onbpic')}</div>
      <div class="ttl">${G.miss === 0 ? 'מושלם!' : 'כל הכבוד!'}</div>
      <div class="mut" style="margin:8px 0 24px">${esc(l.name)} · ${n} זוגות · ${G.miss ? G.miss + ' טעויות' : 'בלי טעויות'}</div>
      <button class="btn b1" style="background:${l.color};margin-bottom:10px" data-on="again">${P('🧩')} עוד סיבוב</button>
      <button class="btn b2" data-on="back">חזרה למשחקונים</button>
    </div>`, { back: LH.back, again: () => swap(pairsScreen, { code: G.code, round: 0, rounds: 5, miss: 0, used: {} }) });
    if (n) sayHe(G.miss === 0 ? 'מושלם!' : 'כל הכבוד!', true);
  }

  // ---------- SAY THE PICTURE: a picture + the word (no Hebrew), the app says it, the learner says it into the mic. 10 pictures.
  // The words follow the learner's level: beginner = level-1 words, intermediate = level-2 words,
  // advanced = the longer words of both levels (two words or more, or long ones).
  function picSayPool(code) {
    // only things a picture really shows
    const THINGS = /^(food|drink|animals|body|clothes|home|transport|nature|city|colors|people|w2_kitchen|w2_sport|w2_house|w2_nature|w2_health|w2_jobs|w2_shop|w2_travel|w2_n_food|w2_n_tech)$/;
    const good = id => THINGS.test(C[id].cat) && (C[id].cat !== 'colors' || /^w_(?!x_|y_)/.test(id)) &&(C[id].pic || (/^w_|^w2_/.test(id) && !PIC_UNCLEAR.has(id))) && LH.emojiParts(C[id].e).length === 1 && item(code, id).t.length <= 24;
    const lv = levelOf(code) || 1;
    const l1 = conceptIds('w', null, 1, code).filter(good), l2 = conceptIds('w', null, 2, code).filter(good);
    const hard = l1.concat(l2).filter(id => { const t = item(code, id).t.replace(/^(the|a|an) /i, ''); return / /.test(t) || t.length >= 8; });
    const pool = lv === 3 ? hard : lv === 2 ? l2 : l1;
    return pool.length >= 10 ? pool : l1;
  }
  function picSayScreen(S) {
    const code = S.code, l = L(code);
    if (S.i >= S.ids.length) return picSayEnd(S);
    const it = item(code, S.ids[S.i]);
    let busy = false;
    render(`<div class="scr nonav" style="text-align:center">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="tbar" style="flex:1;margin:0 12px"><i style="width:${Math.round(100 * S.i / S.ids.length)}%;background:${l.color}"></i></div><div class="pill">${S.i + 1}/${S.ids.length}</div></div>
      <div class="ttl" style="margin:14px 0 6px;font-size:24px">${G('אמור', 'אמרי')} בקול מה בתמונה</div>
      <div class="psimg" style="margin:10px 0">${P(it.e, 'psimg')}</div>
      <div class="${l.dir === 'rtl' ? 'rtl' : 'ltr'}" style="font-size:34px;font-weight:800;color:${l.color}">${esc(it.t)}</div>
      <button class="ib" data-on="hear" style="margin:14px auto 6px;width:60px;height:60px;font-size:26px">${P('🔊')}</button>
      <div id="psHeard" class="mut" style="min-height:24px;margin:6px 0"></div>
      <button class="btn b1" id="psMic" style="background:${l.color};margin-bottom:10px" data-on="mic">${P('🎤')} ${G('לחץ', 'לחצי')} ו${G('אמור', 'אמרי')} את המילה</button>
      <button class="btn b2" data-on="skip">דלג</button>
    </div>`, {
      quit: LH.back,
      hear: () => { LH.hush(); sayItem(code, it, 0.85); },
      skip: () => { LH.hush(); S.i++; swap(picSayScreen, S); },
      mic: () => {
        if (busy) return; busy = true; LH.hush();
        const btn = document.getElementById('psMic'), hd = document.getElementById('psHeard');
        btn.innerHTML = `${P('🎤')} ${G('מקשיב', 'מקשיבה')}... ${G('דבר', 'דברי')} עכשיו`;
        LH.listen(asrLang(code), p => { hd.textContent = '🎤 ' + p; }).then(r => {
          busy = false;
          btn.innerHTML = `${P('🎤')} ${G('נסה', 'נסי')} שוב`;
          if (r.st !== 'ok') { hd.textContent = r.st === 'nomatch' ? 'לא שמעתי, אפשר לנסות שוב' : 'הזיהוי הקולי לא זמין כאן. אפשר לדלג'; return; }
          const m = LH.matchSpeech(r.alts, [it.t], code, r.conf);
          if (m.ok) {
            S.ok++; hd.innerHTML = `<b style="color:#20c997">✔ מצוין! "${esc(m.heard)}"</b>`;
            sayHe('מצוין!', true).then(() => { S.i++; swap(picSayScreen, S); });
          } else {
            S.miss++; hd.innerHTML = `שמעתי "${esc(m.heard)}". ${G('נסה', 'נסי')} שוב`;
            sayItem(code, it, 0.8);
          }
        });
      }
    });
    LH.wait(300).then(() => sayItem(code, it));
  }
  function picSayEnd(S) {
    const l = L(S.code);
    render(`<div class="scr nonav" style="text-align:center">
      <div class="top"><button class="ib" data-on="back">✕</button><div class="ttl">${P('🗣️')} אמור את התמונה</div><div style="width:40px"></div></div>
      <div style="margin:40px 0 10px">${P(S.ok === S.ids.length ? '🏆' : '⭐', 'onbpic')}</div>
      <div class="ttl">${S.ok} מתוך ${S.ids.length} נאמרו נכון</div>
      <div class="mut" style="margin:8px 0 24px">${esc(l.name)}</div>
      <button class="btn b1" style="background:${l.color};margin-bottom:10px" data-on="again">${P('🗣️')} עוד סיבוב</button>
      <button class="btn b2" data-on="back">חזרה למשחקונים</button>
    </div>`, { back: LH.back, again: () => swap(picSayScreen, picSayNew(S.code)) });
  }
  const picSayNew = code => ({ code, i: 0, ok: 0, miss: 0, ids: shuffle(picSayPool(code)).slice(0, 10) });

  // ---------- SPEED GAME (a countdown on every question)
  function bestAll() { const b = LH.S.best || {}; const v = Object.keys(b).map(k => b[k]); return v.length ? Math.max(...v) : 0; }
  function gamePool(code) {
    let ids = conceptIds(null, null, 1, code).filter(id => LH.learned(itemKey(code, id)));
    if (ids.length < 16) ids = ids.concat(conceptIds(null, 'greet', null, code), conceptIds(null, 'food', null, code), conceptIds(null, 'num', null, code), conceptIds(null, 'colors', null, code), conceptIds(null, 'polite', null, code));
    return [...new Set(ids)];
  }
  let speedLang = null, speedSecs = 10;
  function screenSpeedSetup() {
    speedLang = speedLang && L(speedLang) ? speedLang : dailyLang();
    const b = LH.S.best || {};
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${P('⏱️')} משחק מהירות</div><div style="width:40px"></div></div>
      <div class="gamehero">${P('⏱️', 'gh1')}${P('⚡', 'gh2')}<div class="t">תענה לפני שהזמן נגמר!</div><div class="d">שומעים מילה ובוחרים מה היא אומרת. ככל שעונים מהר יותר מקבלים יותר נקודות, ורצף של תשובות נכונות מכפיל.</div></div>
      <div class="sec">שפה</div><div class="chips">${codes().map(c => `<button class="chip ${c === speedLang ? 'on' : ''}" data-on="lang" data-arg="${c}">${esc(L(c).name)}${b[c] ? ' · ' + b[c] : ''}</button>`).join('')}</div>
      <div class="sec">זמן לכל שאלה</div><div class="chips">${[5, 10, 15].map(s => `<button class="chip ${s === speedSecs ? 'on' : ''}" data-on="secs" data-arg="${s}">${s} שניות</button>`).join('')}</div>
      <div class="note">${P('🏆')} השיא שלך ב${esc(L(speedLang).name)}: <b>${b[speedLang] || 0}</b> נקודות · 15 שאלות · 3 ${P('❤️')}</div>
      <button class="btn b1" style="background:var(--gold);color:#2a1d00" data-on="go">▶ התחל!</button>
    </div>`, {
      back: LH.back, lang: c => { speedLang = c; setGameLang(c); swap(screenSpeedSetup); }, secs: s => { speedSecs = +s; swap(screenSpeedSetup); },
      go: () => { const pool = shuffle(gamePool(speedLang)); go(speedScreen, { code: speedLang, pool, i: 0, n: 15, score: 0, combo: 0, lives: 3, right: 0, wrongs: [] }); }
    });
  }
  let speedTimer = null;
  function stopTimer() { if (speedTimer) { clearInterval(speedTimer); speedTimer = null; } }
  function speedScreen(G) {
    stopTimer();
    const code = G.code, l = L(code);
    if (G.i >= G.n || G.lives <= 0 || G.i >= G.pool.length) return speedEnd(G);
    const id = G.pool[G.i], it = item(code, id);
    const opts = shuffle([id].concat(distract(code, id, 3)));
    const mode = G.i % 3 === 2 ? 'read' : 'listen'; // every third question: read instead of listen
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="quit">✕</button><div class="pill">${P('❤️'.repeat(G.lives))}${'🤍'.repeat(3 - G.lives)}</div><div class="pill">${P('⭐')} ${G.score}</div></div>
      <div class="timer"><div class="tnum" id="tnum">${speedSecs}</div><div class="tbar"><i id="tbar" style="background:${l.color}"></i></div></div>
      <div class="q" style="text-align:center">${G.i + 1}/${G.n}${G.combo >= 2 ? ` · ${P('🔥')} רצף ${G.combo} (x${Math.min(3, 1 + Math.floor(G.combo / 2) * 0.5)})` : ''}</div>
      ${mode === 'listen' ? `<div class="say"><button class="orb talk" data-on="replay" style="background:radial-gradient(circle,${l.color}ee,${l.color}88)">${P('🔊')}</button><div class="hid">מה שמעת?</div></div>`
        : `<div class="reveal" style="margin-top:0"><div class="lb">${P('📖')} מה כתוב?</div><div class="tg" style="color:${l.color}">${tx(code, it.t)}</div></div>`}
      <div class="opts" style="margin-top:16px">${opts.map(o => `<button class="opt" data-on="ans" data-arg="${o}"><span class="op">${P(C[o].e)}</span>${esc(C[o].he)}</button>`).join('')}</div>
    </div><div id="dock"></div>`, {
      quit: () => { stopTimer(); LH.back(); },
      replay: () => { LH.hush(); sayItem(code, it); },
      ans: (o, el) => finish(o === id, el)
    });
    onLeave = stopTimer;
    if (mode === 'listen') sayItem(code, it);
    const t0 = Date.now(), total = speedSecs * 1000;
    let last = speedSecs, over = false;
    speedTimer = setInterval(() => {
      const left = Math.max(0, total - (Date.now() - t0));
      const b = document.getElementById('tbar'), n = document.getElementById('tnum');
      if (b) b.style.width = (100 * left / total) + '%';
      const s = Math.ceil(left / 1000);
      if (n && s !== last) { last = s; n.textContent = s; n.className = 'tnum' + (s <= 3 ? ' hot' : ''); if (s <= 3 && s > 0) tick(); }
      if (left <= 0) finish(false, null);
    }, 50);
    function finish(ok, el) {
      if (over) return; over = true; stopTimer();
      const left = Math.max(0, total - (Date.now() - t0));
      document.querySelectorAll('.opt').forEach(b => { b.classList.add(b.dataset.arg === id ? 'ok' : (b === el ? 'no' : 'dim')); });
      tone(ok);
      LH.mark(itemKey(code, id), ok);
      let gain = 0;
      if (ok) {
        G.combo++; G.right++;
        gain = Math.round((100 + 100 * left / total) * Math.min(3, 1 + Math.floor(G.combo / 2) * 0.5));
        G.score += gain;
      } else { G.combo = 0; G.lives--; G.wrongs.push(id); LH.missAdd(code, id); }
      const nice = left > total * 0.6 ? (G.combo >= 4 ? 'מהיר ומצוין!' : 'מהיר!') : (G.combo >= 4 ? 'מצוין!' : 'נכון!');
      const dock = document.getElementById('dock');
      dock.innerHTML = `<div class="dock ${ok ? 'okd' : 'badd'}"><div class="msg">${ok ? '✔ ' + nice : el ? '✖ זה: ' + esc(it.he) : '⏰ נגמר הזמן! זה: ' + esc(it.he)}</div>
        <div class="mut" style="margin:-4px 0 6px">${tx(code, it.t)} · ${esc(it.tr)}</div></div>`;
      (ok ? sayHe(nice) : sayItem(code, it)).then(() => LH.wait(ok ? 350 : 700)).then(() => {
        if (stack.length && stack[stack.length - 1][0] === speedScreen && stack[stack.length - 1][1][0] === G) { G.i++; swap(speedScreen, G); }
      });
    }
  }
  function tick() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 1200; g.gain.setValueAtTime(0.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.06);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.07);
    } catch (e) {}
  }
  function speedEnd(G) {
    stopTimer();
    const code = G.code, l = L(code);
    LH.S.best = LH.S.best || {};
    const record = G.score > (LH.S.best[code] || 0);
    if (record) LH.S.best[code] = G.score;
    LH.save();
    checkMedals();
    render(`<div class="scr nonav"><div class="end">
      <div class="e">${P(record ? '🏆' : G.right >= 10 ? '🎉' : '💪', 'endpic')}</div>
      <div class="gradebig ${record ? 'great' : 'good'}">${record ? 'שיא חדש!' : 'סוף המשחק'}</div>
      <div class="mut">${esc(l.name)} · משחק מהירות · ${speedSecs} שניות</div>
      <div class="stats" style="margin-top:14px"><div>${P('⭐', 'sp')}<b>${G.score}</b><span>נקודות</span></div><div>${P('✅', 'sp')}<b>${G.right}</b><span>נכונות</span></div><div>${P('🏆', 'sp')}<b>${LH.S.best[code]}</b><span>השיא</span></div></div></div>
      ${G.wrongs.length ? `<div class="sec">${P('📌')} לעבוד עליהן</div><div class="list">${G.wrongs.map(id => { const it = item(code, id); return `<button class="it bad" data-on="say" data-arg="${id}"><span class="e">${P(it.e)}</span><span class="g"><span class="a" style="display:block">${tx(code, it.t)}</span><span class="b">${esc(it.tr)} — ${esc(it.he)}</span></span><span class="sp">${P('🔊')}</span></button>`; }).join('')}</div>` : ''}
      <button class="btn b1" style="background:var(--gold);color:#2a1d00;margin:12px 0 10px" data-on="again">▶ עוד משחק</button>
      <button class="btn b2" data-on="done">חזרה</button></div>`, {
      again: () => { const pool = shuffle(gamePool(code)); swap(speedScreen, { code, pool, i: 0, n: 15, score: 0, combo: 0, lives: 3, right: 0, wrongs: [] }); },
      done: () => LH.back(), say: id => { LH.hush(); sayItem(code, item(code, id)); }
    });
    sayHe(record ? `שיא חדש! ${G.score} נקודות` : `סוף המשחק. ${G.score} נקודות`, true);
  }

  // ---------- BATTLE: two players on one phone, first right tap wins the point, first to 10
  let battle = { lang: null, names: ['שחקן 1', 'שחקן 2'], to: 10 };
  function screenBattleSetup() {
    battle.lang = battle.lang && L(battle.lang) ? battle.lang : dailyLang();
    render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${P('⚔️')} קרב חברים</div><div style="width:40px"></div></div>
      <div class="gamehero" style="background:linear-gradient(135deg,#ff5d7355,#4f8cff33)">${P('🧑‍🤝‍🧑', 'gh1')}${P('⚔️', 'gh2')}<div class="t">מי יותר מהיר?</div>
        <div class="d">שימו את הטלפון על השולחן בין שניכם. האפליקציה אומרת מילה, ויש לכם 10 שניות. מי שלוחץ ראשון על הפירוש הנכון מקבל נקודה. טעות = חוסמת אותך לשאלה הזו. אף אחד לא ענה נכון בזמן = אין נקודה.</div></div>
      <div class="sec">שפה</div><div class="chips">${codes().map(c => `<button class="chip ${c === battle.lang ? 'on' : ''}" data-on="lang" data-arg="${c}">${esc(L(c).name)}</button>`).join('')}</div>
      <div class="sec">שמות</div>
      <input class="search" id="n1" value="${esc(battle.names[0])}" maxlength="14"><input class="search" id="n2" value="${esc(battle.names[1])}" maxlength="14">
      <div class="sec">משחקים עד</div><div class="chips">${[5, 10, 15].map(n => `<button class="chip ${n === battle.to ? 'on' : ''}" data-on="to" data-arg="${n}">${n} נקודות</button>`).join('')}</div>
      <button class="btn" style="background:var(--bad);color:#fff;margin-top:8px" data-on="go">⚔️ מתחילים!</button>
    </div>`, {
      back: LH.back,
      lang: c => { keepNames(); battle.lang = c; setGameLang(c); swap(screenBattleSetup); },
      to: n => { keepNames(); battle.to = +n; swap(screenBattleSetup); },
      go: () => { keepNames(); go(battleScreen, { code: battle.lang, pool: shuffle(gamePool(battle.lang)), i: 0, sc: [0, 0] }); }
    });
    function keepNames() { battle.names = [document.getElementById('n1').value.trim() || 'שחקן 1', document.getElementById('n2').value.trim() || 'שחקן 2']; }
  }
  function battleScreen(B) {
    const code = B.code, l = L(code);
    if (B.sc[0] >= battle.to || B.sc[1] >= battle.to) return battleEnd(B);
    if (B.i >= B.pool.length) { B.pool = shuffle(B.pool); B.i = 0; }
    const id = B.pool[B.i], it = item(code, id);
    const opts = shuffle([id].concat(distract(code, id, 3)));
    const side = p => `<div class="bside p${p}">
      <div class="bhead"><span class="bn">${esc(battle.names[p])}</span><span class="bs">${B.sc[p]}</span></div>
      <div class="bword"><span style="color:${l.color}">${tx(code, it.t)}</span></div>
      <div class="opts">${shuffle(opts).map(o => `<button class="opt" data-p="${p}" data-o="${o}"><span class="op">${P(C[o].e)}</span>${esc(C[o].he)}</button>`).join('')}</div></div>`;
    $app.innerHTML = `<div class="battle">${side(1)}<div class="bmid"><button class="ib" id="bq">✕</button><button class="pill" id="bsay">${P('🔊')} שוב</button><span class="pill btime" id="btime">⏱ 10</span><span class="pill">עד ${battle.to}</span></div>${side(0)}</div>`;
    document.getElementById('bq').onclick = () => LH.back();
    document.getElementById('bsay').onclick = () => { LH.hush(); sayItem(code, it); };
    const locked = [false, false];
    let over = false, secs = 10, tmr = null;
    const stopT = () => { if (tmr) clearInterval(tmr); tmr = null; };
    // pointerdown, not click: both players tap at the same time and the faster finger has to win
    $app.querySelectorAll('.battle .opt').forEach(b => b.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      const p = +b.dataset.p;
      if (over || locked[p]) return;
      if (b.dataset.o === id) {
        over = true; stopT(); B.sc[p]++;
        tone(true);
        b.classList.add('ok');
        $app.querySelectorAll(`.battle .opt[data-o="${id}"]`).forEach(x => x.classList.add('ok'));
        $app.querySelector('.bside.p' + p).classList.add('win');
        $app.querySelectorAll('.bs').forEach((s, k) => { s.textContent = B.sc[k === 0 ? 1 : 0]; });
        LH.hush();
        sayHe('נקודה ל' + battle.names[p], true).then(() => LH.wait(500)).then(next);
      } else {
        locked[p] = true; tone(false);
        b.classList.add('no');
        $app.querySelector('.bside.p' + p).classList.add('locked');
        if (locked[0] && locked[1]) {
          over = true; stopT();
          $app.querySelectorAll(`.battle .opt[data-o="${id}"]`).forEach(x => x.classList.add('ok'));
          LH.hush(); sayHe('אף אחד. זה ' + plainHe(it.he), true).then(() => LH.wait(500)).then(next);
        }
      }
    }));
    function next() { if (stack.length && stack[stack.length - 1][1][0] === B) { B.i++; swap(battleScreen, B); } }
    // 10 seconds for both players; nobody right in time = no point
    LH.wait(350).then(() => {
      if (over) return;
      sayItem(code, it);
      const el = document.getElementById('btime');
      tmr = setInterval(() => {
        if (!document.body.contains(el)) return stopT();
        secs--; el.textContent = '⏱ ' + secs; el.classList.toggle('hot', secs <= 3);
        if (secs > 0 || over) return;
        over = true; stopT(); tone(false);
        $app.querySelectorAll(`.battle .opt[data-o="${id}"]`).forEach(x => x.classList.add('ok'));
        LH.hush(); sayHe('נגמר הזמן, אין נקודה. זה ' + plainHe(it.he), true).then(() => LH.wait(500)).then(next);
      }, 1000);
    });
  }
  function battleEnd(B) {
    const w = B.sc[0] > B.sc[1] ? 0 : 1;
    render(`<div class="scr nonav"><div class="end">
      <div class="e">${P('🏆', 'endpic')}</div>
      <div class="gradebig great">${esc(battle.names[w])} ניצח!</div>
      <div class="stats" style="margin-top:14px"><div><b>${B.sc[0]}</b><span>${esc(battle.names[0])}</span></div><div><b>${B.sc[1]}</b><span>${esc(battle.names[1])}</span></div></div>
      <button class="btn" style="background:var(--bad);color:#fff;margin:12px 0 10px" data-on="again">⚔️ עוד קרב</button>
      <button class="btn b2" data-on="done">חזרה</button></div></div>`, {
      again: () => swap(battleScreen, { code: B.code, pool: shuffle(gamePool(B.code)), i: 0, sc: [0, 0] }),
      done: () => LH.back()
    });
    sayHe(`${battle.names[w]} ניצח! ${B.sc[w]} נגד ${B.sc[1 - w]}`, true);
    count('battles');
  }

  // ---------- ACHIEVEMENTS (medals)
  function count(k) { LH.S.cnt = LH.S.cnt || {}; LH.S.cnt[k] = (LH.S.cnt[k] || 0) + 1; LH.save(); checkMedals(); }
  const learnedAll = () => Object.keys(LH.S.srs).filter(k => LH.learned(k)).length;
  const MEDALS = [
    { id: 'first', e: '🌱', t: 'צעד ראשון', d: 'לסיים שיעור ראשון', ok: c => (c.lessons || 0) >= 1 },
    { id: 'perfect', e: '💯', t: 'מושלם', d: 'שיעור בלי אף טעות', ok: c => (c.perfect || 0) >= 1 },
    { id: 'perfect10', e: '🎯', t: 'צלף', d: '10 שיעורים מושלמים', ok: c => (c.perfect || 0) >= 10 },
    { id: 'streak3', e: '🔥', t: 'מתחמם', d: '3 ימים ברצף', ok: () => LH.streak() >= 3 },
    { id: 'streak7', e: '📅', t: 'שבוע שלם', d: '7 ימים ברצף', ok: () => LH.streak() >= 7 },
    { id: 'streak30', e: '🏆', t: 'חודש של התמדה', d: '30 ימים ברצף', ok: () => LH.streak() >= 30 },
    { id: 'w50', e: '📚', t: '50 מילים', d: 'ללמוד 50 מילים וביטויים', ok: () => learnedAll() >= 50 },
    { id: 'w200', e: '🧠', t: '200 מילים', d: 'ללמוד 200 מילים וביטויים', ok: () => learnedAll() >= 200 },
    { id: 'w500', e: '🎓', t: '500 מילים', d: 'ללמוד 500 מילים וביטויים', ok: () => learnedAll() >= 500 },
    { id: 'daily7', e: '☀️', t: 'תלמיד מסור', d: 'לסיים 7 שיעורים יומיים', ok: c => (c.daily || 0) >= 7 },
    { id: 'said10', e: '🎤', t: 'מדבר אמיץ', d: '10 תשובות נכונות בקול', ok: c => (c.said || 0) >= 10 },
    { id: 'speed1000', e: '⚡', t: 'זריז', d: '1000 נקודות במשחק מהירות', ok: () => bestAll() >= 1000 },
    { id: 'speed3000', e: '🚀', t: 'ברק', d: '3000 נקודות במשחק מהירות', ok: () => bestAll() >= 3000 },
    { id: 'battle', e: '⚔️', t: 'לוחם', d: 'לשחק קרב חברים', ok: c => (c.battles || 0) >= 1 },
    { id: 'poly', e: '🌍', t: 'פוליגלוט', d: 'ללמוד ב-3 שפות שונות', ok: () => codes().filter(x => Object.keys(LH.S.srs).some(k => k.indexOf(x + ':') === 0 && LH.learned(k))).length >= 3 },
    { id: 'letters', e: '🔤', t: 'אלוף האותיות', d: 'כל האותיות בשפה אחת', ok: () => codes().some(x => lettersDone(x) === L(x).letters.length) },
  ];
  function checkMedals() {
    LH.S.medals = LH.S.medals || {};
    const c = LH.S.cnt || {}, got = [];
    MEDALS.forEach(m => { if (!LH.S.medals[m.id] && m.ok(c)) { LH.S.medals[m.id] = dayStr(); got.push(m); } });
    if (!got.length) return;
    LH.save();
    const m = got[0];
    setTimeout(() => { toast(`🏅 הישג חדש: ${m.t}!`); sayHe('כל הכבוד! קיבלת מדליה חדשה: ' + m.t, true); }, 1200);
  }
  function screenMedals() {
    checkMedals();
    const have = LH.S.medals || {}, n = MEDALS.filter(m => have[m.id]).length;
    const c = LH.S.cnt || {};
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${P('📊')} ההתקדמות שלי</div><div class="pill">${n}/${MEDALS.length}</div></div>
      <div class="stats"><div>${P('🔥', 'sp')}<b>${LH.streak()}</b><span>ימים ברצף</span></div><div>${P('📚', 'sp')}<b>${learnedAll()}</b><span>נלמדו</span></div><div>${P('⭐', 'sp')}<b>${LH.S.stats.xp}</b><span>נקודות</span></div></div>
      <div class="stats"><div>${P('✅', 'sp')}<b>${c.lessons || 0}</b><span>שיעורים</span></div><div>${P('💯', 'sp')}<b>${c.perfect || 0}</b><span>מושלמים</span></div><div>${P('⚡', 'sp')}<b>${bestAll()}</b><span>שיא מהירות</span></div></div>
      ${weekChart()}
      <div class="sec">${P('🏅')} מדליות</div>
      <div class="medals">${MEDALS.map(m => `<div class="medal ${have[m.id] ? 'got' : ''}">${P(m.e, 'mp')}<div class="t">${esc(m.t)}</div><div class="d">${esc(m.d)}</div></div>`).join('')}</div>
    </div>${nav('home')}`, Object.assign({ back: LH.back }, NAV));
  }

  // ---------- ONLINE CHALLENGE: two phones, one code, the same questions, live scores.
  // Messages go through the free public relay ntfy.sh (no account): topic = "lhstudio-ch-<code>".
  // Only names, scores and progress are sent.
  const NTFY = 'https://ntfy.sh/';
  const ON_N = 15, ON_SECS = 10;
  let ON = null; // the running challenge: { code, topic, lang, pid, me, opp, es, ... }
  const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const seededShuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // both phones build exactly the same 15 questions (and answer order) from the code
  function onQuestions(code, lang) {
    const rnd = rngOf(+code);
    const pool = conceptIds(null, null, 1).filter(id => item(lang, id).t).sort();
    return seededShuffle(pool, rnd).slice(0, ON_N).map(id => {
      const me = item(lang, id);
      const others = seededShuffle(conceptIds(id[0], me.cat, null, lang).filter(x => x !== id && item(lang, x).t !== me.t && plainHe(C[x].he) !== plainHe(me.he)).sort(), rnd).slice(0, 3);
      return { id, opts: seededShuffle([id].concat(others), rnd) };
    });
  }
  function onSend(msg) {
    if (!ON) return;
    fetch(NTFY + ON.topic, { method: 'POST', body: JSON.stringify(Object.assign({ pid: ON.pid, name: ON.me }, msg)) }).catch(() => {});
  }
  function onListen(handler) {
    if (ON.es) ON.es.close();
    ON.es = new EventSource(NTFY + ON.topic + '/sse');
    ON.es.onmessage = ev => {
      let m; try { m = JSON.parse(JSON.parse(ev.data).message); } catch (e) { return; }
      if (!m || m.pid === ON.pid) return;
      handler(m);
    };
  }
  function onClose() { if (ON && ON.es) ON.es.close(); if (ON && ON.timer) clearInterval(ON.timer); ON = null; }

  function screenOnline() {
    const p = prefs();
    let lang = gameLang();
    const draw = () => render(`<div class="scr nonav">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${P('🌍')} אתגר חבר ברשת</div><div style="width:40px"></div></div>
      <div class="gamehero" style="background:linear-gradient(135deg,#4f8cff55,#20c99722)">${P('🌍', 'gh1')}${P('⚔️', 'gh2')}<div class="t">משחקים יחד, כל אחד מהבית</div>
        <div class="d">אחד פותח אתגר ושולח את הקוד בוואטסאפ, השני מקליד אותו. שניכם מקבלים את אותן ${ON_N} שאלות, ורואים את הנקודות של השני בזמן אמת. צריך אינטרנט.</div></div>
      <div class="sec">השם שלי</div><input class="search" id="myname" maxlength="14" value="${esc(p.myName || '')}" placeholder="למשל: דני">
      <div class="sec">שפה</div><div class="chips">${codes().map(c => `<button class="chip ${c === lang ? 'on' : ''}" data-on="lang" data-arg="${c}">${esc(L(c).name)}</button>`).join('')}</div>
      <button class="btn b1" style="background:#4f8cff;color:#fff;margin:6px 0 14px" data-on="host">${P('➕')} פתח אתגר חדש</button>
      <div class="sec">יש לך קוד מחבר?</div>
      <div class="srow"><input class="search" id="jcode" inputmode="numeric" maxlength="6" placeholder="קוד בן 6 ספרות"><button class="btn b2" style="width:auto;padding:12px 18px" data-on="join">הצטרף</button></div>
      <div class="mut" style="font-size:12.5px;margin-top:14px;text-align:center">${P('🔒')} נשלחים רק השם והנקודות, דרך שירות ההודעות החינמי ntfy.sh.</div>
    </div>`, {
      back: LH.back,
      lang: c => { keep(); lang = c; setGameLang(c); draw(); },
      host: () => { if (!keep()) return; onHost(lang); },
      join: () => { if (!keep()) return; const c = (document.getElementById('jcode').value || '').replace(/\D/g, ''); if (c.length !== 6) { toast('הקוד צריך להיות 6 ספרות'); return; } onJoin(c); }
    });
    const keep = () => {
      const n = (document.getElementById('myname').value || '').trim();
      if (!n) { toast('מה השם שלך? הוא יופיע אצל החבר'); document.getElementById('myname').focus(); return false; }
      p.myName = n; LH.save(); return true;
    };
    draw();
  }
  function onHost(lang) {
    onClose();
    const code = String(100000 + Math.floor(Math.random() * 900000));
    ON = { code, topic: 'lhstudio-ch-' + code, lang, pid: Math.random().toString(36).slice(2), me: prefs().myName, host: true };
    go(onLobby);
    onListen(m => {
      if (m.t === 'join' && !ON.opp) {
        ON.opp = m.name; onSend({ t: 'start', lang: ON.lang, opp: m.pid, at: Date.now() + 4000 }); onCountdown(4000);
      }
    });
    // the joiner may miss a live message: the settings are repeated until somebody joins
    onSend({ t: 'cfg', lang });
    ON.timer = setInterval(() => { if (ON && !ON.opp) onSend({ t: 'cfg', lang: ON.lang }); else if (ON) clearInterval(ON.timer); }, 4000);
  }
  function onJoin(code) {
    onClose();
    ON = { code, topic: 'lhstudio-ch-' + code, pid: Math.random().toString(36).slice(2), me: prefs().myName, host: false };
    go(onLobby);
    onListen(m => {
      if (m.t === 'cfg' && !ON.lang) { ON.lang = m.lang; ON.opp = m.name; onSend({ t: 'join' }); onLobbyDraw(); }
      if (m.t === 'start' && m.opp === ON.pid && !ON.started) { ON.lang = m.lang; ON.opp = ON.opp || m.name; onCountdown(Math.max(1500, m.at - Date.now())); }
    });
    onSend({ t: 'join' });
  }
  function onLobby() { onLobbyDraw(); onLeave = () => { if (ON && !ON.started) onClose(); }; }
  function onLobbyDraw() {
    if (!ON) return;
    const share = `בוא נתחרה ב-LH! 🌍 הקוד שלי: ${ON.code}\nפותחים את LH ← אתגר חבר ברשת ← מקלידים את הקוד.`;
    render(`<div class="scr nonav"><div class="top"><button class="ib" data-on="back">✕</button><div class="ttl">${P('🌍')} אתגר חבר</div><div style="width:40px"></div></div>
      ${ON.host ? `<div class="note" style="text-align:center">שלח לחבר את הקוד:</div><div class="bigcode">${ON.code}</div>
        <a class="btn" style="background:#25d366;color:#062b20;display:block;text-decoration:none;margin-bottom:12px" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank">${P('💬')} שלח בוואטסאפ</a>`
        : `<div class="bigcode small">${ON.code}</div>`}
      <div class="hfnow"><div class="st">${ON.opp ? '✔ ' + esc(ON.opp) + ' מחובר!' : (ON.host ? 'מחכים שהחבר יצטרף...' : 'מתחברים לאתגר...')}</div>
        <div class="he" id="cd">${ON.opp ? 'מתחילים עוד רגע' : P('⏳')}</div>${ON.lang ? `<div class="mut">${esc(L(ON.lang).name)} · ${ON_N} שאלות · ${ON_SECS} שניות לשאלה</div>` : ''}</div>
    </div>`, { back: LH.back });
  }
  function onCountdown(ms) {
    if (!ON || ON.started) return;
    ON.started = true;
    onLobbyDraw();
    const end = Date.now() + ms;
    const t = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000), el = document.getElementById('cd');
      if (el) el.textContent = left > 0 ? left : 'יאללה!';
      if (left <= 0) { clearInterval(t); onGame(); }
    }, 200);
  }
  function onGame() {
    if (!ON) return;
    const qs = onQuestions(ON.code, ON.lang);
    Object.assign(ON, { qs, i: 0, score: 0, right: 0, oScore: 0, oI: 0, oDone: false, done: false });
    onListen(m => {
      if (m.t === 'score') { ON.oScore = m.s; ON.oI = m.i; ON.oDone = !!m.done; onOpp(); if (ON.done && ON.oDone) onEnd(); }
    });
    swap(onQ);
  }
  // leaving in the middle (✕ or the phone's back button): tell the friend, stop everything
  function onQuit() { if (ON && !ON.done) onSend({ t: 'score', s: ON.score, i: ON_N, done: true, quit: true }); onClose(); }
  const onQShown = () => stack.length && stack[stack.length - 1][0] === onQ;
  function onOpp() {
    const b = document.getElementById('oppbar'); if (!b || !ON) return;
    b.innerHTML = `<span>${P('🧑')} ${esc(ON.opp || 'חבר')}</span><b>${ON.oScore}</b><span class="mut">${ON.oDone ? 'סיים' : (ON.oI + '/' + ON_N)}</span>`;
  }
  function onQ() {
    if (!ON) return;
    if (ON.i >= ON_N) { ON.done = true; onSend({ t: 'score', s: ON.score, i: ON_N, done: true }); return onEnd(); }
    const code = ON.lang, l = L(code), q = ON.qs[ON.i], it = item(code, q.id);
    render(`<div class="scr nonav">
      <div class="top" style="margin-bottom:8px"><button class="ib" data-on="quit">✕</button><div class="ttl" style="font-size:16px">${P('🌍')} נגד ${esc(ON.opp || 'חבר')}</div><div style="width:40px"></div></div>
      <div class="duel"><div class="mebar"><span>${P('🙋')} ${esc(ON.me)}</span><b>${ON.score}</b><span class="mut">${ON.i + 1}/${ON_N}</span></div><div class="oppbar" id="oppbar"></div></div>
      <div class="timer"><div class="tnum" id="tnum">${ON_SECS}</div><div class="tbar"><i id="tbar" style="background:${l.color}"></i></div></div>
      <div class="say"><button class="orb talk" data-on="replay" style="background:radial-gradient(circle,${l.color}ee,${l.color}88)">${P('🔊')}</button><div class="hid">מה שמעת?</div></div>
      <div class="opts" style="margin-top:14px">${q.opts.map(o => `<button class="opt" data-on="ans" data-arg="${o}"><span class="op">${P(C[o].e)}</span>${esc(C[o].he)}</button>`).join('')}</div>
    </div><div id="dock"></div>`, { quit: () => { onQuit(); LH.back(); }, replay: () => { LH.hush(); sayItem(code, it); }, ans: (o, el) => fin(o === q.id, el) });
    onOpp();
    sayItem(code, it);
    const t0 = Date.now(), total = ON_SECS * 1000; let over = false, last = ON_SECS;
    if (ON.timer) clearInterval(ON.timer);
    ON.timer = setInterval(() => {
      const left = Math.max(0, total - (Date.now() - t0)), s = Math.ceil(left / 1000);
      const b = document.getElementById('tbar'), n = document.getElementById('tnum');
      if (!onQShown()) { onQuit(); return; } // the screen was left with the back button
      if (b) b.style.width = (100 * left / total) + '%';
      if (n && s !== last) { last = s; n.textContent = s; n.className = 'tnum' + (s <= 3 ? ' hot' : ''); if (s <= 3 && s > 0) tick(); }
      if (left <= 0) fin(false, null);
    }, 50);
    function fin(ok, el) {
      if (over || !ON || !onQShown()) return; over = true; clearInterval(ON.timer);
      const left = Math.max(0, total - (Date.now() - t0));
      document.querySelectorAll('.opt').forEach(b => b.classList.add(b.dataset.arg === q.id ? 'ok' : (b === el ? 'no' : 'dim')));
      tone(ok);
      LH.mark(itemKey(code, q.id), ok);
      if (ok) { ON.right++; ON.score += Math.round(100 + 100 * left / total); } else LH.missAdd(code, q.id);
      onSend({ t: 'score', s: ON.score, i: ON.i + 1 });
      document.getElementById('dock').innerHTML = `<div class="dock ${ok ? 'okd' : 'badd'}"><div class="msg">${ok ? '✔ נכון!' : '✖ זה: ' + esc(it.he)}</div><div class="mut" style="margin:-4px 0 6px">${tx(code, it.t)} · ${esc(it.tr)}</div></div>`;
      (ok ? Promise.resolve() : sayItem(code, it)).then(() => LH.wait(ok ? 600 : 900)).then(() => { if (ON && onQShown()) { ON.i++; swap(onQ); } });
    }
  }
  function onEnd() {
    if (!ON) return;
    const me = ON.score, op = ON.oScore, wait = !ON.oDone;
    const res = wait ? 'מחכים ש' + esc(ON.opp || 'החבר') + ' יסיים...' : me > op ? 'ניצחת! 🏆' : me < op ? esc(ON.opp) + ' ניצח הפעם' : 'תיקו!';
    const share = `שיחקתי מול ${ON.opp || 'חבר'} ב-LH: אני ${me}, ${ON.opp || 'החבר'} ${op}. ${me > op ? 'ניצחתי! 🏆' : me < op ? 'בפעם הבאה אני מנצח 💪' : 'תיקו!'}`;
    render(`<div class="scr nonav"><div class="end">
      <div class="e">${P(wait ? '⏳' : me >= op ? '🏆' : '💪', 'endpic')}</div>
      <div class="gradebig ${wait ? 'good' : me >= op ? 'great' : 'weak'}">${res}</div>
      <div class="stats" style="margin-top:14px"><div><b>${me}</b><span>${esc(ON.me)}</span></div><div><b>${op}</b><span>${esc(ON.opp || 'חבר')}${wait ? ' (עדיין משחק)' : ''}</span></div></div></div>
      ${wait ? '' : `<a class="btn" style="background:#25d366;color:#062b20;display:block;text-decoration:none;margin-bottom:10px" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank">${P('💬')} שתף את התוצאה</a>`}
      <button class="btn b2" data-on="done">חזרה</button></div>`, { done: () => { onClose(); home(); } });
    if (!wait) { sayHe(me > op ? 'ניצחת! כל הכבוד' : me < op ? 'הפעם ' + (ON.opp || 'החבר') + ' ניצח. בפעם הבאה!' : 'תיקו!', true); count('online'); }
  }

  // ---------- PRONUNCIATION COACH ("דייק אותי"): say any word or phrase, the app finds it in the dictionary,
  // checks it word by word, says exactly how it is said, slowly, and gives the sound tips of that language
  const coachIdx = {};
  function coachIndex(code) {
    if (coachIdx[code]) return coachIdx[code];
    const out = [], seen = {};
    LH.CONCEPTS.forEach(r => {
      const it = item(code, r[0]);
      if (it.t && !seen[it.t]) { seen[it.t] = 1; out.push({ t: it.t, tr: it.tr || '', he: plainHe(it.he), e: it.e, id: it.id, say: it.say }); }
    });
    return (coachIdx[code] = out);
  }
  // the entries that best match what was heard (best first); the same words said exactly win
  function coachFind(code, alts, conf) {
    const n = s => LH.normSpeech(s, code);
    const heard = alts.map(n);
    return coachIndex(code).map(x => {
      const m = LH.matchSpeech(alts, [x.t], code, conf);
      const exact = heard.indexOf(n(x.t)) >= 0;
      // a whole sentence said should find a sentence, not one word of it ("im allergic to milk" -> not "milk")
      const a = n(x.t).length, b = (heard[m.alt] || '').length, fit = Math.min(a, b) / Math.max(a, b, 1);
      return { x, m, s: m.score * (0.6 + 0.4 * fit) + (exact ? 1 : 0) };
    }).filter(o => o.m.score >= 0.6).sort((a, b) => (b.s - a.s) || (a.x.t.length - b.x.t.length)).slice(0, 4);
  }
  // the sound tips for this text: the ones inside the words that came out wrong first
  function coachTips(code, text, weak) {
    const S = (LH.SOUNDS || {})[code];
    if (!S) return [];
    const low = s => (code === 'tr' ? String(s).toLocaleLowerCase('tr-TR') : String(s).toLowerCase());
    const res = S.rules.map(r => [new RegExp(r[0], 'u'), r[1]]);
    const out = [];
    const add = tip => { if (out.indexOf(tip) < 0) out.push(tip); };
    (weak || []).forEach(w => res.forEach(r => { if (r[0].test(low(w))) add(r[1]); }));
    res.forEach(r => { if (r[0].test(low(text))) add(r[1]); });
    if (out.length < 3 && S.always) out.push(S.always);
    return out.slice(0, 4);
  }
  // the transliteration word under each written word, when the two line up
  function coachTr(t, tr) {
    const tw = String(t).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)), hw = String(tr).split(/\s+/).filter(w => /[א-ת]/.test(w));
    return tw.length === hw.length ? hw : null;
  }

  function screenCoach(code) {
    const l = L(code), mic = LH.canListen();
    const ex = item(code, 'p_thanks_lot').t || item(code, 'p_thanks').t;
    const S = { target: null };
    render(`<div class="scr">
      <div class="top"><button class="ib" data-on="back">→</button><div class="ttl">${P('🎯')} דייק אותי · ${esc(l.name)}</div><span style="width:40px"></span></div>
      <div class="note">${G('אמור', 'אמרי')} בקול כל מילה או משפט ב${esc(l.name)}, למשל <b>${tx(code, ex)}</b>. אני אמצא את זה במילון, אבדוק כל מילה, ואשמיע לך בדיוק איך אומרים, רגיל ולאט, עם טיפים לצלילים.</div>
      <div class="say" style="margin-top:4px">
        <button class="orb mic" id="cmic" data-on="mic" style="background:radial-gradient(circle,${l.color}ee 0%,${l.color} 50%,${l.color}88 100%)">🎤</button>
        <div class="hid" id="cst">${mic ? G('לחץ', 'לחצי') + ' על המיקרופון ו' + G('דבר', 'דברי') : 'אין זיהוי דיבור במכשיר הזה. אפשר להקליד מילה למטה ולשמוע איך אומרים.'}</div>
        <div class="heard" id="cheard"></div>
      </div>
      <div class="row2" style="margin-top:12px"><input class="search" id="cq" style="margin:0;flex:1" placeholder="או ${G('הקלד', 'הקלידי')} מילה (גם בעברית)"><button data-on="find">${P('🔍')}</button></div>
      <div id="cres"></div>
      <div style="height:90px"></div>
    </div>${nav('talk')}`, Object.assign({
      back: LH.back,
      mic: () => { if (!mic) return toast('אין זיהוי דיבור במכשיר הזה'); LH.hush(); listen(); },
      find: () => typed()
    }, NAV));
    const q = document.getElementById('cq');
    q.addEventListener('keydown', e => { if (e.key === 'Enter') typed(); });

    const status = m => { const e = document.getElementById('cst'); if (e) e.textContent = m; };
    const setMic = c => { const m = document.getElementById('cmic'); if (m) m.className = 'orb mic' + (c ? ' ' + c : ''); };
    const alive = () => !!document.getElementById('cmic');

    // typing chooses the phrase to practise (target language or Hebrew meaning)
    function typed() {
      const v = q.value.trim(); if (!v) return;
      const all = coachIndex(code), lv = v.toLowerCase(), n = s => LH.normSpeech(s, code);
      // exact, then contained, then the same tolerant match the microphone uses ("where is the gate" -> "Where's my gate?")
      const near = () => { const f = coachFind(code, [v]); return f.length ? f[0].x : null; };
      const hit = all.find(x => n(x.t) === n(v)) || all.find(x => x.he === v) || all.find(x => n(x.t).indexOf(n(v)) >= 0) || all.find(x => x.he.indexOf(v) >= 0) || near();
      if (!hit) { S.target = null; document.getElementById('cres').innerHTML = ''; status('לא מצאתי את זה במילון. ' + G('נסה', 'נסי') + ' מילה אחרת'); return; }
      S.target = hit;
      showTarget(hit, null, null, []);
      LH.hush();
      sayItem(code, hit).then(() => alive() && LH.wait(250)).then(() => alive() && sayItem(code, hit, 0.6))
        .then(() => alive() && sayHe('עכשיו ' + G('אתה', 'את'), true)).then(() => { if (alive() && mic) listen(); });
    }

    function listen() {
      setMic('on'); status(`🎤 ${G('דבר', 'דברי')} עכשיו...`);
      const h = document.getElementById('cheard'); if (h) h.textContent = '';
      LH.listen(asrLang(code), p => { const e = document.getElementById('cheard'); if (e) e.textContent = p; }).then(r => {
        if (!alive()) return;
        setMic('');
        if (r.st !== 'ok') {
          status({ nomatch: 'לא שמעתי. ' + G('לחץ', 'לחצי') + ' על 🎤 ו' + G('דבר', 'דברי') + ' קרוב יותר לטלפון', stopped: G('לחץ', 'לחצי') + ' על 🎤', denied: 'אין הרשאה למיקרופון', network: 'זיהוי הדיבור צריך אינטרנט', lang: `אין זיהוי דיבור ל${l.name} במכשיר` }[r.st] || 'משהו השתבש, ' + G('נסה', 'נסי') + ' שוב');
          return;
        }
        document.getElementById('cheard').textContent = '"' + r.alts[0] + '"';
        if (S.target) return judge(S.target, LH.matchSpeech(r.alts, [S.target.t], code, r.conf), r, []);
        const found = coachFind(code, r.alts, r.conf);
        if (!found.length) {
          status('שמעתי, אבל זה לא במילון שלי');
          document.getElementById('cres').innerHTML = `<div class="note">${P('🔎')} שמעתי <b>${tx(code, r.alts[0])}</b>, ואין לי את זה במילון. ${G('נסה', 'נסי')} מילה או ביטוי אחר, או ${G('הקלד', 'הקלידי')} אותו למעלה.</div>`;
          sayHe('שמעתי, אבל זה לא במילון שלי. ' + G('נסה', 'נסי') + ' מילה אחרת', true);
          return;
        }
        S.target = found[0].x;
        judge(found[0].x, found[0].m, r, found.slice(1).map(o => o.x));
      });
    }

    // grade it: every word, the recognizer's confidence, then say it exactly, normal and slow
    function judge(x, m, r, others) {
      // the matcher already lowered "great" to "good" when the recognizer was unsure (m.unsure)
      const grade = m.grade, unsure = !!m.unsure;
      tone(grade !== 'weak');
      if (grade === 'great') LH.workDone(code, x.t); else LH.workAdd(code, x.t, x.he, x.tr);
      status(grade === 'great' ? 'הבנתי כל מילה!' : grade === 'good' ? 'כמעט מושלם' : 'בוא נדייק את זה');
      showTarget(x, m, grade, others, unsure);
      const weak = (m.weak || [])[0];
      const tips = coachTips(code, x.t, m.weak);
      const live = () => alive() && S.target === x;
      let p;
      if (grade === 'great') p = sayHe(praiseHe() + ' ככה בדיוק אומרים', true).then(() => live() && sayItem(code, x));
      else p = sayHe(grade === 'good' ? (unsure ? 'הבנתי, אבל לא הייתי בטוח. ככה אומרים' : 'כמעט. ככה אומרים בדיוק') : 'בוא נדייק. ככה אומרים', true)
        .then(() => live() && sayItem(code, x)).then(() => live() && LH.wait(300)).then(() => live() && sayItem(code, x, 0.6))
        .then(() => live() && weak && sayHe('שים לב למילה', true).then(() => live() && sayT(code, weak, 0.55)))
        .then(() => live() && tips[0] && LH.wait(200).then(() => live() && sayHe(tips[0], true)));
      return p;
    }

    function showTarget(x, m, grade, others, unsure) {
      const box = document.getElementById('cres'); if (!box) return;
      const words = m ? m.words : String(x.t).split(/\s+/).map(w => ({ w: w.replace(/^[¡¿"'«(]+|[!?.,،؟;:"'»)]+$/g, ''), st: '' }));
      const trw = coachTr(x.t, x.tr);
      const tips = coachTips(code, x.t, m ? m.weak : []);
      const gtx = { great: 'מצוין! ככה בדיוק', good: 'טוב, כמעט מושלם', weak: 'טעון שיפור' };
      box.innerHTML = `<div class="reveal coach">
        ${grade ? `<div class="gradebig ${grade}">${gtx[grade]}</div>${unsure ? `<div class="mut" style="font-size:13px;margin-top:4px">הבנתי אותך, אבל מזהה הדיבור לא היה בטוח. ${G('נסה', 'נסי')} לבטא כל צליל ברור.</div>` : ''}` : `<div class="lb">${G('אמור', 'אמרי')} את זה בקול</div>`}
        <div class="he" style="margin-top:8px">${P(x.e || '💬')} ${esc(x.he)}</div>
        <div class="cws ${l.dir === 'rtl' ? 'rtl' : 'ltr'}">${words.map((w, i) => `<button class="cw ${w.st}" data-on="cw" data-arg="${esc(w.w)}"><b>${esc(w.w)}</b>${trw && trw[i] ? `<small>${esc(trw[i])}</small>` : ''}</button>`).join('')}</div>
        ${trw ? '' : `<div class="tr">${esc(x.tr)}</div>`}
        ${m ? `<div class="spleg" style="margin-top:6px"><span class="sok">ירוק = מדויק</span> <span class="shint">צהוב = כמעט</span> <span class="ssub">אדום = לא נשמע</span></div>` : ''}
        <div class="row2"><button data-on="say">${P('🔊')} ככה אומרים</button><button data-on="slow">${P('🐢')} לאט</button><button data-on="again">${P('🎤')} ${G('נסה', 'נסי')} שוב</button></div>
        ${tips.length ? `<div class="card tips">${tips.map(t => `<div class="cl"><span class="k">${P('🗣️')}</span><span class="v">${heMix(t.replace(/"/g, '״'))}</span><button class="sp" data-on="tip" data-arg="${esc(t)}">${P('🔊')}</button></div>`).join('')}</div>` : ''}
        <div class="row2"><button data-on="other">${P('🔁')} מילה אחרת</button><button data-on="keep">${P('📌')} לרשימת התרגול</button></div>
        ${others && others.length ? `<div class="sec" style="margin:14px 4px 6px">אולי ${G('התכוונת', 'התכוונת')} ל:</div><div class="chips" style="flex-wrap:wrap">${others.map(o => `<button class="chip" data-on="pick" data-arg="${esc(o.t)}">${tx(code, o.t)} · ${esc(o.he)}</button>`).join('')}</div>` : ''}
      </div>`;
      bind(box, {
        say: () => { LH.hush(); sayItem(code, x); },
        slow: () => { LH.hush(); sayItem(code, x, 0.6); },
        cw: w => { LH.hush(); sayT(code, w, 0.55); },
        again: () => { S.target = x; LH.hush(); listen(); },
        tip: t => { LH.hush(); sayHe(t, true); },
        other: () => { S.target = null; LH.hush(); box.innerHTML = ''; status(G('לחץ', 'לחצי') + ' על 🎤 ו' + G('אמור', 'אמרי') + ' מילה אחרת'); },
        keep: () => { LH.workAdd(code, x.t, x.he, x.tr); toast('נוסף לרשימת "מילים לעבוד עליהן"'); },
        pick: t => { const o = coachIndex(code).find(y => y.t === t); if (!o) return; S.target = o; showTarget(o, null, null, []); LH.hush(); sayItem(code, o).then(() => alive() && LH.wait(200)).then(() => alive() && sayItem(code, o, 0.6)); }
      });
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ---------- SETTINGS
  function screenSettings() {
    const p = prefs();
    const tog = (k, t, d) => `<div class="set"><div class="g"><div class="t">${t}</div><div class="d">${d}</div></div><button class="tog ${p[k] ? 'on' : ''}" data-on="tog" data-arg="${k}"></button></div>`;
    const vrow = (c, name) => `<div class="set"><div class="g"><div class="t">${esc(name)}</div><div class="d" id="vs_${c}">${esc(LH.voiceLabel(langsFor(c), c) || '✖ אין קול במכשיר')}</div></div>
      <button class="pill" data-on="vtest" data-arg="${c}">🔊</button><button class="pill" data-on="vpick" data-arg="${c}">החלף</button></div>`;
    const voices = vrow('he', 'עברית (הסברים ו"מצוין!")') + codes().map(c => vrow(c, L(c).name)).join('');
    const g = p.gender || 'f';
    render(`<div class="scr"><div class="top"><div class="ttl">⚙️ הגדרות</div></div>
      <div class="set"><div class="g"><div class="t">${P('📅')} זמן לימוד ביום</div><div class="d">${p.minutes ? (p.minutes === 60 ? 'שעה' : p.minutes + ' דקות') + ' · כ-' + p.goal + ' שאלות בשיעור היומי' : 'לא נבחר'}</div></div><button class="pill" data-on="mins">שנה</button></div>
      <div class="set"><div class="g"><div class="t">${P('❤️')} נושאים שמעניינים אותי</div><div class="d">${(p.topics || []).length ? TOPICS.filter(t => p.topics.includes(t.id)).map(t => t.he).join(' · ') : 'הכל'}</div></div><button class="pill" data-on="topics">שנה</button></div>
      ${tog('translit', 'תעתיק בעברית', 'להציג איך קוראים את המילה באותיות עבריות')}
      <div class="set"><div class="g"><div class="t">פנייה אליי</div><div class="d">איך האפליקציה מדברת אליך בעברית</div></div>
        <button class="chip ${p.me !== 'f' ? 'on' : ''}" data-on="me" data-arg="m">אתה</button><button class="chip ${p.me === 'f' ? 'on' : ''}" data-on="me" data-arg="f">את</button></div>
      ${tog('heVoice', 'האפליקציה מדברת בעברית', '"מצוין!", שאלות והסברים בקול')}
      <div class="set"><div class="g"><div class="t">מהירות הקול בעברית</div><div class="d" id="hrv">${Math.round((p.heRate || 1) * 100)}%</div></div><input type="range" id="herate" min="0.7" max="1.2" step="0.05" value="${p.heRate || 1}"></div>
      ${tog('readCard', 'הקראת הסבר אוטומטית', 'בכל מילה חדשה: מתי אומרים, איך עונים וטיפ')}
      <div class="set"><div class="g"><div class="t">מהירות דיבור</div><div class="d" id="rv">${Math.round(p.rate * 100)}%</div></div><input type="range" id="rate" min="0.6" max="1.2" step="0.05" value="${p.rate}"></div>
      <div class="sec">🔊 קולות</div>
      ${LH.isAndroid ? '' : `<div class="set"><div class="g"><div class="t">קול של</div><div class="d">לכל השפות שלא בחרת להן קול מסוים</div></div>
        <button class="chip ${g === 'f' ? 'on' : ''}" data-on="gender" data-arg="f">👩 אישה</button><button class="chip ${g === 'm' ? 'on' : ''}" data-on="gender" data-arg="m">👨 גבר</button></div>`}
      <div class="note">${LH.isAndroid ? 'בכל שפה אפשר לבחור קול (לחץ "החלף" ושמע כל אחד). אם שפה לא נשמעת: הגדרות הטלפון ← הקראת טקסט (Google) ← התקנת נתוני קול, ומורידים את השפה.' : 'הקולות הטבעיים הם הכי ברורים. הם עובדים כשיש אינטרנט; בלי אינטרנט המחשב עובר לקול פשוט יותר.'}</div>
      ${voices}
      ${LH.isAndroid ? '<button class="btn b2" style="margin:6px 0 12px" data-on="ttsset">פתח הגדרות קול של הטלפון</button>' : ''}
      <div class="sec">פרטיות</div>
      <div class="set"><div class="g"><div class="t">שליחת נתוני שימוש אנונימיים</div><div class="d">כמה זמן לומדים, באילו שפות ובאילו משחקונים. בלי שם ובלי פרטים אישיים, רק כדי לשפר את האפליקציה</div></div><button class="tog ${p.noStats ? '' : 'on'}" data-on="stats"></button></div>
      <div class="sec">התקדמות</div>
      <button class="btn b2" data-on="reset">🗑️ איפוס כל ההתקדמות</button>
      <div class="mut" style="text-align:center;font-size:13px;margin-top:18px">LH · גרסה 1.1 · L.H Studio<br>איורים: Twemoji © Twitter / jdecked, רישיון CC-BY 4.0</div>
    </div>${nav('set')}`, Object.assign({
      tog: k => { p[k] = !p[k]; LH.save(); swap(screenSettings); },
      stats: () => { p.noStats = !p.noStats; LH.save(); swap(screenSettings); },
      vtest: c => {
        LH.hush();
        const el = document.getElementById('vs_' + c);
        sample(c).then(st => { if (el && st === 'missing') el.textContent = '✖ אין קול לשפה הזו במכשיר'; });
      },
      gender: v => { p.gender = v; LH.save(); swap(screenSettings); },
      mins: () => onboarding(true),
      topics: () => topicsPicker(true),
      me: v => { p.me = v; LH.save(); swap(screenSettings); sayHe(v === 'f' ? 'מעכשיו אני פונה אלייך בלשון נקבה' : 'מעכשיו אני פונה אליך בלשון זכר', true); },
      vpick: c => voicePicker(c),
      ttsset: () => { try { LHAndroid.openTtsSettings(); } catch (e) {} },
      reset: () => {
        modal(`<div class="ttl" style="margin:10px 0 14px">למחוק את כל ההתקדמות?</div><div class="note">הנקודות, הרצף והחזרות יימחקו. ההגדרות יישארו.</div>
          <button class="btn" style="background:var(--bad);margin-bottom:10px" data-on="yes">כן, למחוק</button><button class="btn b2" data-on="close">ביטול</button>`,
          { yes: () => { LH.resetAll(); closeModal(); toast('ההתקדמות אופסה'); home(); } });
      }
    }, NAV));
    const r = document.getElementById('rate');
    r.addEventListener('input', () => { p.rate = +r.value; document.getElementById('rv').textContent = Math.round(p.rate * 100) + '%'; LH.save(); });
    const hr = document.getElementById('herate');
    hr.addEventListener('input', () => { p.heRate = +hr.value; document.getElementById('hrv').textContent = Math.round(p.heRate * 100) + '%'; LH.save(); });
    hr.addEventListener('change', () => { LH.hush(); sayHe('ככה אני נשמע במהירות הזו', true); });
  }

  const langsFor = c => c === 'he' ? HE : voiceOf(c);
  function sample(c) {
    if (c === 'he') return LH.say('שלום! ככה אני נשמע. מצוין, כל הכבוד!', HE, 1, 'he');
    return sayT(c, item(c, 'p_hello').t + '. ' + item(c, 'p_good_morning').t + '. ' + item(c, 'p_how_are_you').t);
  }
  function voicePicker(c) {
    const p = prefs();
    p.voice = p.voice || {};
    LH.voiceList(langsFor(c)).then(list => {
      const cur = LH.currentVoice(langsFor(c), c);
      const rows = list.map(v => `<button class="it" data-on="sel" data-arg="${esc(v.id)}" style="${v.id === cur ? 'border:2px solid var(--gold)' : ''}">
          <span class="e">${v.gender === 'm' ? '👨' : v.gender === 'f' ? '👩' : '🔊'}</span><span class="g"><span class="a" style="display:block">${esc(v.label)}</span>${v.good ? '<span class="b">⭐ ברור במיוחד</span>' : ''}</span>
          <span class="sp" data-on="try" data-arg="${esc(v.id)}" data-stop="1">▶</span></button>`).join('');
      modal(`<div class="ttl" style="margin:6px 0 12px">קול ל${c === 'he' ? 'עברית' : esc(L(c).name)}</div>
        <div class="note">▶ שומעים · לחיצה על השורה בוחרת</div>
        <div class="list">${rows || '<div class="note">לא נמצאו קולות לשפה הזו במכשיר.</div>'}</div>
        <button class="btn b2" style="margin-top:8px" data-on="auto">בחירה אוטומטית (הכי טוב)</button>`, {
        try: id => { LH.hush(); const old = p.voice[c]; p.voice[c] = id; sample(c); p.voice[c] = old; },
        sel: id => { LH.hush(); p.voice[c] = id; LH.save(); closeModal(); swap(screenSettings); sample(c); },
        auto: () => { delete p.voice[c]; LH.save(); closeModal(); swap(screenSettings); }
      });
    });
  }

  // ---------- start
  window.addEventListener('keydown', e => { if (e.key === 'Escape') LH.back(); });
  home();
})();
