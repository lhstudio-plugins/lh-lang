// Progress, spaced repetition and settings, saved in localStorage.
(function () {
  var KEY = 'lh.v1';
  var DAY = 86400000;
  var BOX_DAYS = [0, 1, 3, 7, 16, 35]; // box n is due again after BOX_DAYS[n] days

  function fresh() {
    return {
      prefs: { rate: 0.9, translit: true, heVoice: true, readCard: true, goal: 20, gender: 'f', voice: {} },
      stats: { xp: 0, streak: 0, lastDay: '', today: '', todayN: 0, week: {} },
      srs: {},     // "ar:p_good_morning" -> { b: box, due: ms, ok, bad }
      lessons: {}, // "ar:greet:0" -> { stars }
      work: {},    // pronunciation to practise, per language: "ar" -> { "<text>": { t, he, tr, n: misses, at: ms } }
      miss: {},    // lesson mistakes per language: "ar" -> { "p_good_morning": { n: misses, at: ms } } (cleared by a first-try right answer)
      active: null, // the lesson in progress, so the app can resume it: { code, title, steps, i, right, wrong, res, again }
      last: {}     // per language: last screen key
    };
  }

  // PC, once: progress handed over from the old file:// copy (see index.html); never overwrites progress already here
  if (/^#import=/.test(location.hash)) {
    try {
      var imp = decodeURIComponent(location.hash.slice(8));
      if (imp && !localStorage.getItem(KEY) && JSON.parse(imp)) localStorage.setItem(KEY, imp);
    } catch (e) {}
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  // PC local address: tell LH.ps1 the window is still open, so its little server keeps running
  if (location.protocol === 'http:' && location.hostname === 'localhost') {
    var alive = function () { try { fetch('/__alive', { cache: 'no-store' }).catch(function () {}); } catch (e) {} };
    setInterval(alive, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) alive(); });
  }

  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S) S = fresh();
  var F = fresh();
  for (var k in F) if (!S[k]) S[k] = F[k];
  for (var p in F.prefs) if (S.prefs[p] === undefined) S.prefs[p] = F.prefs[p];

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  LH.S = S;
  LH.save = save;

  // a correct or wrong answer on an item ("ar:w_apple" or "ar:L:5" for letters)
  LH.mark = function (key, ok) {
    var r = S.srs[key] || { b: 0, due: 0, ok: 0, bad: 0 };
    if (ok) { r.ok++; r.b = Math.min(r.b + 1, BOX_DAYS.length - 1); }
    else { r.bad++; r.b = Math.max(1, r.b - 1); if (!r.ok) r.b = 0; }
    r.due = Date.now() + BOX_DAYS[r.b] * DAY;
    S.srs[key] = r;
    // the weekly graph: answers, right answers, minutes of practice and languages, per day
    var dk = today(), now = Date.now();
    S.days = S.days || {};
    var d = S.days[dk] = S.days[dk] || { n: 0, ok: 0, ms: 0, l: {} };
    d.n++; if (ok) d.ok++;
    var lang = String(key).split(':')[0]; d.l[lang] = (d.l[lang] || 0) + 1;
    if (S.lastAct && now - S.lastAct < 120000) d.ms += now - S.lastAct; // gaps over 2 minutes are breaks
    S.lastAct = now;
    if (ok) {
      var t = today();
      if (S.stats.today !== t) {
        var y = new Date(Date.now() - DAY), ys = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
        S.stats.streak = S.stats.lastDay === ys ? S.stats.streak + 1 : 1;
        S.stats.today = t; S.stats.todayN = 0; S.stats.lastDay = t;
      }
      S.stats.todayN++;
      S.stats.xp += 10;
    }
    save();
  };

  // "מילים לעבוד עליהן": a phrase the recognizer did not understand goes on the list; a clear ("great") answer takes it off
  LH.workAdd = function (code, t, he, tr) {
    var w = S.work[code] = S.work[code] || {};
    var r = w[t] || { t: t, he: he || '', tr: tr || '', n: 0 };
    r.n++; r.at = Date.now(); w[t] = r;
    save();
  };
  LH.workDone = function (code, t) { if (S.work[code] && S.work[code][t]) { delete S.work[code][t]; save(); } };
  // most missed first
  LH.workList = function (code) {
    var w = S.work[code] || {};
    return Object.keys(w).map(function (k) { return w[k]; }).sort(function (a, b) { return (b.n - a.n) || (b.at - a.at); });
  };

  // "מילים שטעית בהן": a wrong answer in a lesson adds the item, a right first answer later removes it
  LH.missAdd = function (code, id) {
    var m = S.miss[code] = S.miss[code] || {};
    var r = m[id] || { n: 0 }; r.n++; r.at = Date.now(); m[id] = r; save();
  };
  LH.missDone = function (code, id) { if (S.miss[code] && S.miss[code][id]) { delete S.miss[code][id]; save(); } };
  LH.missList = function (code) {
    var m = S.miss[code] || {};
    return Object.keys(m).sort(function (a, b) { return (m[b].n - m[a].n) || (m[b].at - m[a].at); });
  };

  LH.learned = function (key) { var r = S.srs[key]; return !!(r && r.b >= 1); };
  LH.isDue = function (key) { var r = S.srs[key]; return !!(r && r.b >= 1 && r.due <= Date.now()); };
  LH.todayCount = function () { return S.stats.today === today() ? S.stats.todayN : 0; };
  LH.streak = function () {
    var y = new Date(Date.now() - DAY), ys = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    return (S.stats.lastDay === today() || S.stats.lastDay === ys) ? S.stats.streak : 0;
  };
  LH.resetAll = function () { var p = S.prefs; S = fresh(); S.prefs = p; LH.S = S; save(); };
})();
