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

  LH.pic = function (s, cls) {
    var parts = LH.emojiParts(s);
    if (!parts.length) return '<span class="' + (cls || '') + '">' + esc(s || '') + '</span>';
    var html = parts.map(function (e) {
      return '<img class="tw ' + (cls || '') + '" alt="' + esc(e) + '" src="img/tw/' + LH.twName(e) + '.svg" onerror="this.outerHTML=this.alt">';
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
