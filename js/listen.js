// Speech recognition for the guided dialogue: phone (Android bridge "LHAndroid") and PC (Edge webkitSpeechRecognition).
// LH.listen(lang, onPartial) -> Promise {st, alts}. st: 'ok' | 'nomatch' | 'denied' | 'nomic' | 'network' | 'lang'
//   | 'busy' | 'unavailable' | 'error' | 'stopped'. alts: what the recognizer heard, best first.
// LH.matchSpeech(alts, expected, code) -> {ok, heard, score, idx}: tolerant comparison with the expected answers.
(function () {
  var A = window.LHAndroid || null;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var pending = {}, seq = 0, cur = null;

  LH.canListen = function () {
    if (A) { try { return !!A.canListen && A.canListen() === 'yes'; } catch (e) { return false; } }
    return !!SR;
  };

  LH.listenDone = function (id, st, json) {
    var p = pending[id]; if (!p) return;
    delete pending[id];
    // the phone sends [texts] or {alts: [texts], conf: [0..1 or -1 = unknown]}
    var alts = [], conf = [];
    try { var j = JSON.parse(json || '[]'); if (Array.isArray(j)) alts = j; else if (j) { alts = j.alts || []; conf = j.conf || []; } } catch (e) {}
    p.done(st, alts, conf);
  };
  LH.listenPartial = function (id, text) { var p = pending[id]; if (p && p.partial) p.partial(text); };

  LH.listen = function (lang, onPartial) {
    LH.stopListen();
    return new Promise(function (resolve) {
      var id = 'r' + (++seq), fin = false;
      function done(st, alts, conf) {
        if (fin) return; fin = true; clearTimeout(guard); if (cur && cur.id === id) cur = null;
        // conf[i]: how sure the recognizer was of alts[i] (0..1), or -1 when it does not say
        var pairs = (alts || []).map(function (a, i) { return [String(a || '').trim(), conf && conf[i] != null ? +conf[i] : -1]; }).filter(function (x) { return x[0]; });
        alts = pairs.map(function (x) { return x[0]; });
        resolve({ st: st === 'ok' && !alts.length ? 'nomatch' : st, alts: alts, conf: pairs.map(function (x) { return x[1]; }) });
      }
      var guard = setTimeout(function () { LH.stopListen(); done('nomatch', []); }, 20000);
      pending[id] = { done: done, partial: onPartial };
      if (A) {
        cur = { id: id, stop: function () { try { A.stopListen(); } catch (e) {} } };
        try { A.listen(id, lang); } catch (e) { delete pending[id]; done('unavailable', []); }
        return;
      }
      if (!SR) { delete pending[id]; done('unavailable', []); return; }
      var r = new SR(), got = [], gotC = [];
      r.lang = lang; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
      r.onresult = function (ev) {
        var interim = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          if (res.isFinal) { for (var j = 0; j < res.length; j++) { got.push(res[j].transcript); gotC.push(res[j].confidence > 0 ? res[j].confidence : -1); } }
          else interim += res[0].transcript;
        }
        if (interim && onPartial) onPartial(interim);
      };
      // 'aborted' from Edge itself (e.g. while the mic permission prompt is open) = just ask again;
      // our own stop resolves earlier through LH.stopListen
      var map = { 'no-speech': 'nomatch', 'aborted': 'nomatch', 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'network': 'network', 'audio-capture': 'nomic', 'language-not-supported': 'lang' };
      var err = null;
      r.onerror = function (ev) { err = map[ev.error] || 'error'; };
      r.onend = function () {
        delete pending[id];
        var any = got.some(function (s) { return String(s || '').trim(); });
        done(any ? 'ok' : (err || 'nomatch'), got, gotC);
      };
      cur = { id: id, stop: function () { try { r.abort(); } catch (e) {} } };
      try { r.start(); } catch (e) { delete pending[id]; done('error', []); }
    });
  };

  LH.stopListen = function () {
    var c = cur; cur = null;
    if (!c) return;
    c.stop();
    LH.listenDone(c.id, 'stopped', '[]');
  };

  // ---------- tolerant matching
  // number words -> digits, since recognizers often write "20" for "twenty"
  var NUM = {
    en: { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 },
    es: { cero: 0, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, veinte: 20 },
    fr: { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, vingt: 20 },
    tr: { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20 },
    // Moroccan Darija (after the folding below: ة -> ه)
    it: { zero: 0, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, venti: 20 },
    de: { null: 0, eins: 1, ein: 1, eine: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwanzig: 20 },
    el: { 'μηδεν': 0, 'ενα': 1, 'ενας': 1, 'μια': 1, 'δυο': 2, 'τρια': 3, 'τρεις': 3, 'τεσσερα': 4, 'τεσσερις': 4, 'πεντε': 5, 'εξι': 6, 'εφτα': 7, 'επτα': 7, 'οχτω': 8, 'οκτω': 8, 'εννια': 9, 'εννεα': 9, 'δεκα': 10, 'εικοσι': 20 },
    ru: { 'ноль': 0, 'один': 1, 'одна': 1, 'два': 2, 'две': 2, 'три': 3, 'четыре': 4, 'пять': 5, 'шесть': 6, 'семь': 7, 'восемь': 8, 'девять': 9, 'десять': 10, 'двадцать': 20 },
    ma: { 'واحد': 1, 'جوج': 2, 'تلاته': 3, 'ربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمنيه': 8, 'تسعود': 9, 'تسعه': 9, 'عشره': 10, 'عشرين': 20 },
    ar: { 'واحد': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'ثمانيه': 8, 'تسعه': 9, 'عشره': 10, 'عشرين': 20 }
  };
  // the name in p_my_name_is is "Dani": recognizers spell it many ways
  var DANI = /\b(danny|dany|dannie|danni|deni|dani|dhani)\b/g;

  function norm(s, code) {
    s = String(s || '');
    s = code === 'tr' ? s.toLocaleLowerCase('tr-TR') : s.toLowerCase();
    // Arabic: drop diacritics and tatweel, unify letter variants, Arabic-Indic digits
    s = s.replace(/[ً-ٰٟۖ-ۭـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); });
    // Latin: drop accents (é→e, ñ→n, ş→s, ı→i...)
    s = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/œ/g, 'oe');
    s = s.replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    s = s.replace(DANI, 'dani').replace(/داني|دني|داناي/g, 'dani');
    var nm = NUM[code];
    if (nm) s = s.split(' ').map(function (w) { return nm[w] != null ? String(nm[w]) : w; }).join(' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  LH.normSpeech = norm;

  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, prev = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      var row = [i];
      for (j = 1; j <= n; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row;
    }
    return prev[n];
  }
  function sim(a, b) { var L = Math.max(a.length, b.length); return L ? 1 - lev(a, b) / L : 1; }

  // two words are "the same" when only a letter differs (two in long words); "bonsoir" is not "bonjour"
  function near(a, b) { var n = b.length; return lev(a, b) <= (n <= 3 ? 0 : n <= 9 ? 1 : 2); }

  // 0..1: how well the heard text matches the expected text. Words count by their length, so the key word
  // ("carta" vs "cuenta") decides, not the small ones ("la", "por").
  function score(heard, exp) {
    if (!heard || !exp) return 0;
    if (heard === exp) return 1;
    // the whole string, also without spaces ("gün aydın" = "günaydın"); only a close spelling counts
    var whole = Math.max(sim(heard, exp), sim(heard.replace(/ /g, ''), exp.replace(/ /g, '')));
    if (whole < 0.88) whole = 0;
    var hw = heard.split(' '), ew = exp.split(' ');
    var len = function (ws) { return ws.reduce(function (n, w) { return n + w.length; }, 0); };
    var found = ew.filter(function (w) { return hw.some(function (h) { return near(h, w); }); });
    var used = hw.filter(function (h) { return ew.some(function (w) { return near(h, w); }); });
    var recall = len(found) / len(ew), precision = len(used) / len(hw);
    var words = recall >= 0.8 ? 0.8 + 0.2 * recall : recall * 0.85;
    // mostly other words around one match ("وإنت من أهله" for "أهلا") is not the answer
    if (precision <= 0.5) words *= 0.7;
    return Math.max(whole, words);
  }

  // per expected word (as written, e.g. "días"): how close the closest heard word was (0..1)
  function wordReport(heard, part, code) {
    var hw = heard ? heard.split(' ') : [];
    var out = [];
    part.split(/\s+/).forEach(function (raw) {
      var w = norm(raw, code); if (!w) return;
      raw = raw.replace(/^[¡¿"'«(]+|[!?.,،؟;:"'»)]+$/g, '');
      w.split(' ').forEach(function (p) {
        var best = 0;
        hw.forEach(function (h) { best = Math.max(best, sim(h, p)); });
        out.push({ w: raw, n: p, sim: best, near: hw.some(function (h) { return near(h, p); }) });
      });
    });
    return out;
  }

  // expected: list of target-language strings ("¡Hola! ¿Qué tal?"; "a / b" means either)
  // -> {ok, score, heard, alt (index into alts), ans (index into expected), part (the variant matched), grade, weak, words}
  //    grade: 'great' (every word clear) | 'good' (understood, a word was a bit off) | 'weak' (not understood)
  //    weak: the written words to work on, worst first
  //    words: every written word of part in order, {w, st: 'ok' | 'near' (a letter off) | 'miss' (not heard)}
  // conf (optional, from LH.listen): when the recognizer was unsure (< 0.6) of the text it gave, 'great' becomes 'good' (unsure: true)
  LH.matchSpeech = function (alts, expected, code, conf) {
    var exps = [];
    expected.forEach(function (e, ai) {
      String(e || '').replace(/\([^)]*\)/g, ' ').split(/\s+\/\s+/).forEach(function (part) {
        var n = norm(part, code); if (n) exps.push({ n: n, part: part.trim(), ans: ai });
      });
    });
    var best = { ok: false, score: 0, heard: alts[0] || '', alt: 0, ans: 0, part: exps.length ? exps[0].part : '', hn: alts.length ? norm(alts[0], code) : '' };
    alts.forEach(function (a, ai) {
      var h = norm(a, code);
      exps.forEach(function (e) {
        var sc = score(h, e.n);
        if (sc > best.score) best = { ok: false, score: sc, heard: a, alt: ai, ans: e.ans, part: e.part, hn: h };
      });
    });
    best.ok = best.score >= 0.75;
    var rep = wordReport(best.hn, best.part, code);
    // the same letters split differently ("gün aydın" = "günaydın") is clean
    var same = best.hn.replace(/ /g, '') === norm(best.part, code).replace(/ /g, '');
    best.weak = rep.filter(function (r) { return best.ok ? r.sim < 1 && !same : !r.near; })
      .sort(function (a, b) { return a.sim - b.sim; }).map(function (r) { return r.w; });
    // great = every word came through exactly; good = understood, but a word was a bit off
    best.grade = !best.ok ? 'weak' : best.weak.length ? 'good' : 'great';
    var c = conf && conf[best.alt];
    if (best.grade === 'great' && c != null && c >= 0 && c < 0.6) { best.grade = 'good'; best.unsure = true; }
    best.words = rep.map(function (r) { return { w: r.w, st: same || r.sim === 1 ? 'ok' : r.near ? 'near' : 'miss' }; });
    delete best.hn;
    return best;
  };
})();
