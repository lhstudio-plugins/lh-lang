// Text-to-speech for phone (Android bridge "LHAndroid") and PC (browser speechSynthesis).
// LH.say(text, langList, rate, vkey) -> Promise that resolves when speaking ends (or fails).
// vkey ('en', 'ar', 'he'...) selects the voice the learner chose in settings (LH.S.prefs.voice[vkey]).
(function () {
  var A = window.LHAndroid || null;
  var pending = {}, seq = 0, token = 0;
  var synth = window.speechSynthesis || null;
  var voices = [];

  // PC: sound cards and headphones go to sleep in silence and wake up only after a sound starts, so the start of
  // every word was lost ("O" came out as only its end). A practically silent tone keeps the output awake while
  // the app is open and visible (started on the first tap, because browsers allow audio only after one).
  var keep = null;
  // iPhone / iPad: Web Audio and speech share one audio session there, and the keep-awake tone cut words short
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function keepAwake() {
    if (A || IOS) return;
    try {
      if (!keep) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        var ctx = new AC(), osc = ctx.createOscillator(), g = ctx.createGain();
        osc.frequency.value = 40; g.gain.value = 0.0008;
        osc.connect(g); g.connect(ctx.destination); osc.start();
        keep = ctx;
        document.addEventListener('visibilitychange', function () { if (document.hidden) keep.suspend(); else keep.resume(); });
      } else if (keep.state === 'suspended' && !document.hidden) keep.resume();
    } catch (e) {}
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, keepAwake, true); });
  var lastCancel = 0;

  function loadVoices() { if (synth) voices = synth.getVoices() || []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  function norm(l) { return String(l || '').replace('_', '-').toLowerCase(); }

  // Edge's natural voices do not report gender: known male names (the rest are female)
  var MALE = /\b(Andrew|Brian|Guy|Christopher|Eric|Roger|Steffan|Ryan|Thomas|Liam|William|Connor|Mitchell|Prabhat|Sam|James|Wayne|Luke|Abeo|Elimu|Chilemba|David|Mark|Álvaro|Alvaro|Henri|Rémy|Remy|Gerard|Fabrice|Jean|Antoine|Thierry|Ahmet|Asaf|Jorge|Tomas|Lorenzo|Gonzalo|Dmitry|Dmitri)\b|אברי|אסף|تيم|رامي|ليث|شاكر|حامد|حمدان|علي|باسل|فهد|أحمد|جمال|عبدالله|معاذ|هادي|صالح|إسماعيل/;
  function genderOf(name) { return MALE.test(name || '') ? 'm' : 'f'; }
  // Apple devices also list joke and robot voices (Bubbles, Zarvox, Grandma...): they garble the words, never use them.
  // Their good voices are marked premium / enhanced in voiceURI; the plain ones are the clear system defaults.
  var JOKE = /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Fred|Junior|Ralph|Kathy|Princess|Deranged|Hysterical|Pipe Organ)\b/i;
  var GOOD_APPLE = /\b(Samantha|Ava|Allison|Susan|Zoe|Evan|Nathan|Tom|Aaron|Nicky|Joelle|Noelle|M[oó]nica|Paulina|Jorge|Thomas|Am[eé]lie|Audrey|Luciana|Felipe|Joana|Maged|Majed|Tarik|Laila|Milena|Yuri|Katya|Yelda|Cem|Carmit)\b/i;
  function score(v) {
    var n = v.name || '', u = v.voiceURI || '';
    return (/natural/i.test(n) ? 8 : 0) + (/online/i.test(n) ? 2 : 0) + (/multiling/i.test(n) ? -1 : 0)
      + (/premium/i.test(u) ? 7 : /enhanced/i.test(u) ? 5 : 0) + (/siri/i.test(n + u) ? 4 : 0) + (IOS && GOOD_APPLE.test(n) ? 3 : 0);
  }
  function short(name) { return String(name).replace(/^Microsoft\s+/, '').replace(/\s+Online.*$/, '').replace(/\s+-\s+.*$/, ''); }

  // all browser voices for the language list, best first; locale order of the list is kept
  function browserVoices(list) {
    if (!voices.length) loadVoices();
    var out = [];
    list.forEach(function (tag, rank) {
      var want = norm(tag);
      voices.forEach(function (v) {
        var vl = norm(v.lang);
        if ((vl === want || (want.length === 2 && vl.indexOf(want + '-') === 0)) && out.indexOf(v) < 0 && !JOKE.test(v.name || '')) { v._rank = rank; out.push(v); }
      });
    });
    out.sort(function (a, b) { return (a._rank - b._rank) || (score(b) - score(a)); });
    // Hebrew has only two natural voices: Edge's "Multilingual" voices also speak Hebrew, so they are
    // offered as extra choices (ranked last, so they are never picked automatically)
    if (norm(list[0]).indexOf('he') === 0) {
      voices.forEach(function (v) { if (/multiling/i.test(v.name) && /natural/i.test(v.name) && out.indexOf(v) < 0) { v._rank = 99; v._multi = true; out.push(v); } });
    }
    return out;
  }

  function prefs() { return (LH.S && LH.S.prefs) || {}; }

  function pickVoice(list, vkey) {
    var all = browserVoices(list);
    if (!all.length) return null;
    var chosen = vkey && prefs().voice && prefs().voice[vkey];
    if (chosen) for (var i = 0; i < all.length; i++) if (all[i].name === chosen) return all[i];
    var g = prefs().gender || 'f';
    all = all.filter(function (v) { return !v._multi; }).concat(all.filter(function (v) { return v._multi; }));
    var top = all.filter(function (v) { return v._rank === all[0]._rank && score(v) === score(all[0]); });
    for (var j = 0; j < top.length; j++) if (genderOf(top[j].name) === g) return top[j];
    for (var k = 0; k < all.length; k++) if (score(all[k]) === score(all[0]) && genderOf(all[k].name) === g) return all[k];
    return all[0];
  }

  // voice choices for the settings screen: Promise of [{id, label, gender, lang, good}]
  LH.voiceList = function (langs) {
    langs = Array.isArray(langs) ? langs : [langs];
    if (A) {
      var r = [];
      try { r = JSON.parse(A.voices(langs.join(',')) || '[]'); } catch (e) {}
      return Promise.resolve(r.map(function (v, i) {
        return { id: v.name, label: 'קול ' + (i + 1) + (v.network ? ' · איכות גבוהה (צריך אינטרנט)' : ' · עובד בלי אינטרנט'), gender: '', lang: v.locale, good: v.quality >= 400 };
      }));
    }
    return Promise.resolve(browserVoices(langs).map(function (v) {
      return { id: v.name, label: short(v.name).replace(/ Multilingu?e?/i, '') + (v._multi ? ' · קול רב-לשוני (מבטא קל)' : ' · ' + v.lang + (/natural/i.test(v.name) ? ' · טבעי' : '')), gender: genderOf(v.name), lang: v.lang, good: /natural/i.test(v.name) && !v._multi };
    }));
  };
  LH.currentVoice = function (langs, vkey) {
    if (A) return (prefs().voice && prefs().voice[vkey]) || '';
    var v = pickVoice(Array.isArray(langs) ? langs : [langs], vkey);
    return v ? v.name : '';
  };
  LH.voiceLabel = function (langs, vkey) {
    if (A) { var c = prefs().voice && prefs().voice[vkey]; return c ? 'קול שבחרת' : 'קול ברירת המחדל של הטלפון'; }
    var v = pickVoice(Array.isArray(langs) ? langs : [langs], vkey);
    return v ? (genderOf(v.name) === 'm' ? '👨 ' : '👩 ') + short(v.name) + ' · ' + v.lang : '';
  };

  LH.speechDone = function (id, status) {
    var p = pending[id]; if (!p) return;
    delete pending[id]; p(status || 'ok');
  };

  LH.voiceStatus = {}; // lang -> 'ok' | 'missing'

  LH.say = function (text, langs, rate, vkey) {
    if (!text) return Promise.resolve('empty');
    langs = Array.isArray(langs) ? langs : [langs];
    rate = rate || 1;
    // iPhone voices speak the course languages too fast to follow: normal there = what "slow" is elsewhere
    // (the 🐢 button then goes slower still). Hebrew explanations keep their speed.
    if (IOS && vkey !== 'he') rate = Math.max(0.4, rate * 0.6);
    // Arabic voices read spoken Arabic as formal Arabic, with case endings: "بكرا" came out "bukran", "تمام" "tamamun".
    // Spoken Arabic has none, so every word ends in a sukun (unless it ends in a long vowel or already has a mark)
    // (a final ة with a sukun is read as "t", so it becomes ه, the way it sounds at the end of a word: "bukra")
    if (/^ar/i.test(langs[0] || '')) text = String(text).replace(/بكرا/g, 'بُكره')
      .replace(/ة(?=$|[\s،؟!?.,؛:])/g, 'ه')
      .replace(/([ء-يٱ-ۓ])(?=$|[\s،؟!?.,؛:])/g, function (m, ch) { return /[اىوي]/.test(ch) ? ch : ch + 'ْ'; });
    var my = token;
    return new Promise(function (resolve) {
      var done = false;
      function fin(st) { if (done) return; done = true; if (st === 'missing') LH.voiceStatus[langs[0]] = 'missing'; resolve(my === token ? st : 'stopped'); }
      // safety net: never hang the lesson if the engine forgets to report
      var guard = setTimeout(function () { fin('timeout'); }, 4000 + text.length * 160 / rate);
      if (A) {
        var id = 's' + (++seq);
        pending[id] = function (st) { clearTimeout(guard); fin(st); };
        var vname = (vkey && prefs().voice && prefs().voice[vkey]) || '';
        try { A.speak(id, String(text), langs.join(','), rate, vname); } catch (e) { delete pending[id]; clearTimeout(guard); fin('error'); }
        return;
      }
      if (!synth) { clearTimeout(guard); fin('missing'); return; }
      var v = pickVoice(langs, vkey);
      // no voice of this language: the browser would read it with its default (English) voice and garble every
      // word, so say nothing and report it (the app then tells the learner to add the language's voice)
      if (!v && voices.length) { clearTimeout(guard); fin('missing'); return; }
      var u = new SpeechSynthesisUtterance(String(text));
      // a multilingual voice speaks the language of the text: tell it which one
      if (v) { u.voice = v; u.lang = v._multi ? langs[0] : v.lang; } else { u.lang = langs[0]; LH.voiceStatus[langs[0]] = 'missing'; }
      u.rate = rate;
      u.onend = function () { clearTimeout(guard); fin('ok'); };
      u.onerror = function () { clearTimeout(guard); fin('error'); };
      keepAwake();
      // speaking right after cancel() also clips the start: give the engine a moment
      var gap = 160 - (Date.now() - lastCancel);
      if (gap > 0) setTimeout(function () { if (!done) synth.speak(u); }, gap); else synth.speak(u);
    });
  };

  // speak a list of {text, langs, rate, vkey} parts one after another; stops when LH.hush() is called
  LH.sayAll = function (parts, rate) {
    var my = token;
    return parts.reduce(function (p, part) {
      return p.then(function () {
        if (my !== token || !part || !part.text) return;
        return LH.say(part.text, part.langs, part.rate || rate, part.vkey).then(function () { return wait(part.pause || 120); });
      });
    }, Promise.resolve());
  };

  LH.hush = function () {
    token++;
    if (LH.stopListen) LH.stopListen();
    if (A) { try { A.stop(); } catch (e) {} }
    if (synth) { synth.cancel(); lastCancel = Date.now(); }
    Object.keys(pending).forEach(function (id) { LH.speechDone(id, 'stopped'); });
  };

  // live() -> a check that stays true until the next LH.hush(); guards speech chains across screen changes
  LH.live = function () { var my = token; return function () { return my === token; }; };

  LH.hasBrowserVoice = function (langs) { return !!pickVoice(Array.isArray(langs) ? langs : [langs]); };
  LH.isAndroid = !!A;

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  LH.wait = wait;
})();
