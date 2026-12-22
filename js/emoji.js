// Emoji -> bundled Twemoji illustrations (web/img/tw/*.svg, CC-BY 4.0, https://github.com/jdecked/twemoji).
// LH.pic('🍎', 'cls') returns an <img> that falls back to the plain emoji if the file is missing.
(function () {
  window.LH = window.LH || {};
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  var EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[#*0-9]️?⃣/u;

  // split a string into its emoji (one entry per picture)
  LH.emojiParts = function (s) {
    s = String(s || '');
    var parts = seg ? Array.from(seg.segment(s), function (x) { return x.segment; }) : Array.from(s);
    return parts.filter(function (p) { return EMOJI.test(p); });
  };

  // Twemoji file name: code points in hex joined by '-', FE0F dropped unless the emoji has a ZWJ
  LH.twName = function (e) {
    var cps = Array.from(e).map(function (c) { return c.codePointAt(0).toString(16); });
    if (cps.indexOf('200d') < 0) cps = cps.filter(function (c) { return c !== 'fe0f'; });
    return cps.join('-');
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  // the screens are dark: black signs are shown light (tw-ink), dark drawings get a thin white outline (tw-edge)
  var INK = ' 2797 2795 2796 2716 2714 27b0 3030 1f51d 1f51b 1f519 1f51c 1f51a a9 ae 2122 1f4b2 1f7f0 1f4b1 1f3b5 1f3b6 ';
  var EDGE = ' 1f9a8 2712 1f579 2b1b 1f4ff 1f393 1f3f4-200d-2620-fe0f 26ab 1f463 1f403 1f573 1f41c 1f43e 1f3a9 265f 1fab3 1f576 1f3c8 1f5a4 1f577 1f4fc 1f4fd 1f50c 1f3ae 1f4a3 1f977 1f58a 1f58b 1f3a5 1f98d 1f987 1f578 1f3bc 1f3b1 ';
  function tone(n) { return INK.indexOf(' ' + n + ' ') >= 0 ? 'tw-ink ' : EDGE.indexOf(' ' + n + ' ') >= 0 ? 'tw-edge ' : ''; }

  LH.pic = function (s, cls) {
    var parts = LH.emojiParts(s);
    if (!parts.length) return '<span class="' + (cls || '') + '">' + esc(s || '') + '</span>';
    var html = parts.map(function (e) {
      return '<img class="tw ' + tone(LH.twName(e)) + (cls || '') + '" alt="' + esc(e) + '" src="img/tw/' + LH.twName(e) + '.svg" onerror="this.outerHTML=this.alt">';
    }).join('');
    // several pictures (5️⃣0️⃣ = 50, flags...) are read left to right: on the Hebrew (right-to-left) screen they
    // came out reversed ("05" for fifty), so they keep their own left-to-right order
    return parts.length > 1 ? '<span dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">' + html + '</span>' : html;
  };

  // pictures used by the screens themselves (not by the data files)
  LH.EXTRA_EMOJI = ['🏆', '🎉', '💪', '⭐', '🔥', '🎯', '📈', '📊', '🥇', '🥈', '🥉', '🎓', '🇺🇸', '🇪🇸', '🇹🇷', '🇫🇷', '🇧🇷', '🇲🇦', '🇷🇺', '🕌', '🌍',
    '🔊', '👋', '📖', '🧠', '⚠️', '💡', '🕐', '🚫', '💬', '👥', '🎬', '✨', '🎧', '📚', '🔁', '⚙️', '🏠', '👨', '👩', '❌', '✔️', '✅',
    '🌅', '🌙', '☀️', '🌆', '🐢', '🎤', '🗣️', '📝', '🖼️', '🔤', '🔒', '▶️', '⏸️', '👂', '😊', '🙂', '😕', '🤔', '👏', '🌟', '💯', '📌', '🎙️', '🧑', '🙈', '⏭️', '👁️', '⏱️', '⚔️', '🎮', '📅', '⚡', '❤️', '☕', '🧑‍🤝‍🧑', '🏁', '🥳', '🧩', '🌱', '🎓', '🏅', '🚀', '❓', '➕', '🙋', '⏳', '✍️', '📊'];
})();
