// Guided dialogues (דו-שיח מודרך): language-independent, built from the concept ids in concepts.js.
// The app speaks a line, the learner answers out loud, speech recognition checks the answer.
// Turn fields (format: docs/DATA_SPEC.md):
//   say: concept the partner says (spoken in the target language). Optional.
//   cue: Hebrew instruction shown and read aloud ("בקש תפריט"). Optional, but a turn needs say or cue.
//   ans: accepted answers, in hint order. Concept ids, or 'reply' = the card.reply of the `say` concept.
//        The first one this language has is the hint.
//   alt: { <code>: ["extra accepted text", ...] } optional per-language variants.
// After a cue turn, if the first answer concept has a card.reply, the partner says that reply.
LH.DIALOGS = [
  { id: 'meet', he: 'היכרות ראשונה', icon: '🤝', intro: 'פגשת מישהו חדש. הוא פותח בשיחה, ואתה עונה לו.', turns: [
    { say: 'p_hello', ans: ['reply', 'p_hello', 'p_hi'] },
    { say: 'p_how_are_you', ans: ['p_good_thanks', 'p_fine', 'reply'] },
    { say: 'p_whats_your_name', ans: ['reply', 'p_my_name_is'], alt: { en: ['My name is Dani', "I'm Dani"] } },
    { say: 'p_nice_to_meet', ans: ['reply', 'p_nice_to_meet'], alt: { en: ['You too', 'Nice to meet you too'] } },
    { say: 'p_where_from', ans: ['p_from_israel', 'reply'] },
    { say: 'p_how_old', ans: ['p_im_twenty', 'reply'] },
    { say: 'p_bye', ans: ['reply', 'p_bye', 'p_bye_friends'] }
  ] },
  { id: 'cafe', he: 'בבית הקפה', icon: '☕', intro: 'בוקר בבית קפה. המלצר מדבר איתך, ופעמים אחרות אתה מבקש.', turns: [
    { say: 'p_good_morning', ans: ['reply', 'p_good_morning'] },
    { cue: 'בקש את התפריט', ans: ['p_menu'] },
    { say: 'p_what_drinking', ans: ['p_coffee_milk', 'p_glass_water', 'reply'] },
    { say: 'p_here_you_go', ans: ['p_thanks', 'p_thanks_lot', 'reply'] },
    { say: 'p_bon_appetit', ans: ['reply', 'p_thanks'] },
    { cue: 'סיימת לאכול. אמור שהיה טעים מאוד', ans: ['p_very_tasty', 'p_its_tasty'] },
    { cue: 'בקש את החשבון', ans: ['p_bill'] },
    { say: 'p_nice_day', ans: ['reply', 'p_thanks'] }
  ] },
  { id: 'shop', he: 'בחנות', icon: '🛒', intro: 'נכנסת לחנות קטנה. המוכר שואל, ואתה קונה.', turns: [
    { say: 'p_hello', ans: ['p_hello', 'reply', 'p_hi'] },
    { say: 'p_what_want', ans: ['p_want_this', 'p_do_you_have', 'reply'] },
    { cue: 'שאל כמה זה עולה', ans: ['p_how_much'] },
    { cue: 'זה יקר! אמור שזה יקר מדי', ans: ['p_too_expensive'] },
    { say: 'p_ok_deal', ans: ['p_thanks', 'p_ok_deal', 'reply'] },
    { cue: 'שאל אם אפשר לשלם בכרטיס', ans: ['p_pay_card'] },
    { cue: 'בקש שקית', ans: ['p_bag'] },
    { say: 'p_here_you_go', ans: ['p_thanks_lot', 'p_thanks'] },
    { say: 'p_bye', ans: ['reply', 'p_bye'] }
  ] },
  { id: 'way', he: 'בדרכים', icon: '🧭', intro: 'אתה ברחוב בעיר זרה ומחפש את התחנה.', turns: [
    { cue: 'פנה בנימוס לאדם ברחוב', ans: ['p_excuse_me'] },
    { cue: 'שאל איפה התחנה', ans: ['p_where_station'] },
    { say: 'p_straight', cue: 'שאל אם זה רחוק מפה', ans: ['p_is_it_far'] },
    { say: 'p_right', cue: 'לא הבנת. בקש שידבר לאט', ans: ['p_speak_slowly', 'p_repeat'] },
    { say: 'p_right', ans: ['p_thanks_lot', 'p_thanks'] },
    { say: 'p_nice_day', ans: ['reply', 'p_thanks'] }
  ] },
  { id: 'friend', he: 'עם חבר', icon: '📱', intro: 'חבר טוב מתקשר אליך בערב.', turns: [
    { say: 'p_hi', ans: ['reply', 'p_hi'] },
    { say: 'p_whats_up', ans: ['reply', 'p_fine', 'p_good_thanks'] },
    { say: 'p_where_are_you', ans: ['p_im_home', 'p_im_at_work', 'reply'] },
    { say: 'p_what_doing', ans: ['reply', 'p_dont_know'] },
    { say: 'p_im_hungry', ans: ['p_lets_go', 'p_ok_deal'] },
    { say: 'p_good_night', ans: ['reply', 'p_good_night'] }
  ] },
  { id: 'polite', he: 'נימוס בקטנה', icon: '🙏', intro: 'משפטים קצרים של נימוס: שומעים, ועונים כמו מקומי.', turns: [
    { say: 'p_thanks', ans: ['reply', 'p_youre_welcome'] },
    { say: 'p_sorry', ans: ['reply', 'p_no_problem'] },
    { say: 'p_congrats', ans: ['reply', 'p_thanks'] },
    { say: 'p_bless_you', ans: ['reply', 'p_thanks'] },
    { say: 'p_cheers', ans: ['reply', 'p_cheers'] },
    { say: 'p_good_weekend', ans: ['reply', 'p_thanks'] },
    { say: 'p_welcome', ans: ['reply', 'p_thanks'] }
  ] }
];
