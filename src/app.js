(function () {
  'use strict';
  var DATA = JSON.parse(document.getElementById('plan-data').textContent);
  ENG.init(DATA);
  var META = DATA.meta, SWD = DATA.sw, ING = DATA.ing;
  var LS_STATE = 'seifcut.state.v1', LS_PREFS = 'seifcut.prefs.v1';
  var DAYMS = 86400000, YMD = /^\d{4}-\d{2}-\d{2}$/;
  // food eaten on top of the plan (Dec 9): how one is named in the saved state, and the most calories one can have
  var XT_ID = /^x[a-z0-9]{4,14}$/, XT_MAX = 5000;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function tagList(t) { return t ? (Array.isArray(t) ? t : [t]) : []; }
  function arN(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n <= 10 ? n + ' ' + few : n + ' ' + many; }
  // what can fall short in a workout done in part (Nov 27): the bike's minutes, RPM, resistance; the circuit's rounds, exercises, reps
  var EXWHY = { b: ['time', 'rpm', 'res'], s: ['rounds', 'skip', 'reps'] };
  // a workout done at another time of its day (Dec 15): before breakfast, after breakfast, after lunch, after dinner
  var TM_SLOTS = ['wake', 'brk', 'lun', 'din'];

  var ICON_SWAP = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4 3 8l4 4"/><path d="M3 8h13"/><path d="m17 20 4-4-4-4"/><path d="M21 16H8"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_CAL = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/></svg>';
  function halfN(x) { return x % 1 ? (Math.floor(x) || '') + '½' : String(x); }
  function arWeeks(n) { return n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? n + ' أسابيع' : n + ' أسبوع'; }
  // times, halves included: مرة، مرتين، 3 مرات، نص مرة، مرة ونص، مرتين ونص
  function arTimes(x) { var w = Math.floor(x), h = x % 1 ? ' ونص' : ''; return w === 0 ? (h ? 'نص مرة' : '0 مرة') : (w === 1 ? 'مرة' : w === 2 ? 'مرتين' : w <= 10 ? w + ' مرات' : w + ' مرة') + h; }
  var ICON_PART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/></svg>';
  var ICON_MEAL = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3v5a2.5 2.5 0 0 0 5 0V3"/><path d="M7.5 3v18"/><path d="M18 21V3c-2.2 1.2-3.5 3.8-3.5 7v3H18"/></svg>';
  var ICON_UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.28 5.28l1.56 1.56M17.16 17.16l1.56 1.56M5.28 18.72l1.56-1.56M17.16 6.84l1.56-1.56"/></svg>';
  var ICON_PLAY = '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
  var ICON_SCALE = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M8 9.5a5.2 5.2 0 0 1 8 0"/><path d="M12 9.5l1.6-2"/></svg>';
  var ICON_MOON ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  var T = {
    en: {
      brand: "Seif's Cut", madeBy: 'Built by',
      tabs: { start: 'Start here', plan: 'Plan', groc: 'Groceries', out: 'Eating out', prog: 'Progress' },
      settings: 'Settings', views: 'Views', days: 'Days', language: 'Language', setGen: 'Plan and page',
      theme: 'Dark or light', themeSub: 'Auto follows your device or app setting.', themeOpt: { auto: 'Auto', light: 'Light', dark: 'Dark' }, toDark: 'Switch to dark mode', toLight: 'Switch to light mode',
      wk: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      wkLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      mon: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      today: 'Today', day: function (n) { return 'Day ' + n; }, week: function (n) { return 'Week ' + n; },
      now: 'Now', next: 'Next', done: "That's everything for today.", tomorrow: function (s) { return 'Tomorrow starts with: ' + s; },
      backToday: 'Back to today',
      navComing: 'Coming days', navThis: 'This week', navLast: 'Last week', navWeekOf: function (d) { return 'Week of ' + d; },
      navAria: 'Which days', navPrev: 'Earlier', navNext: 'Later', navPrevAria: 'Earlier days', navNextAria: 'Later days', pastDay: 'past',
      pastNote: "This day is over, but you can still mark what happened: the exercise, how each meal went, a line you didn't have, another meal or a replacement. Meals you've already had stay as they were; any difference is made up in the meals still ahead.",
      pastOld: "This day is over, but you can still mark the exercise and how each meal went. It's too far back for anything to be made up, so its meals stay as they are.",
      showWake: 'Wake-up and bed', showEx: 'Exercise', showWater: 'Water', simple: 'Simple view',
      waterHideAria: 'Hide the water times', waterHidden: 'Water times hidden. The Water switch above the day brings them back.',
      cat: { wake: 'Wake-up', prep: 'Prep', exercise: 'Exercise', meal: 'Meal', sleep: 'Bedtime' },
      ing: 'Ingredients', items: 'What you need', steps: 'Steps', thisWeek: function (n) { return 'This week (week ' + n + ')'; }, allWeeks: 'All weeks',
      bkFirst: function (m) { return 'First ' + m + ' minutes'; }, bkMain: function (a, b) { return 'Minutes ' + a + ' to ' + b; }, bkLast: function (m) { return 'Last ' + m + ' minutes'; },
      bkEasy: function (l) { return 'Level ' + l + ', easy'; }, bkRide: function (l, r) { return 'Level ' + l + ' at ' + r + ' RPM'; },
      bkHardAt: function (a) { return 'At minutes ' + (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]); }, bkHard: function (l) { return '1 minute on level ' + l + ', as fast as you can hold'; },
      bkTotal: 'Whole ride', mins: function (m) { return m + ' minutes'; }, bkSum: function (m, l, r) { return m + ' minutes · level ' + l + ' · ' + r + ' RPM'; },
      bkAdjQ: function (l) { return 'Is level ' + l + ' too easy or too hard?'; }, bkEasier: 'Easier', bkHarder: 'Harder',
      bkAdjHint: 'The right level: you can still say a full sentence, but you could not sing. The page keeps your change for every ride from now on.',
      bkAdjNow: function (n) { return n > 0 ? 'You set it ' + n + ' above the plan.' : 'You set it ' + (-n) + ' below the plan.'; },
      bkTop: 'You are on the top level, so the extra goes into speed.',
      buyHow: 'How you buy', buyHowSub: 'You can switch at any time.', buyWeek: 'All at once', buyDayM: 'Day by day',
      buyLead: 'Delivery takes', buyLeadSub: 'The page tells you to order at least this long before each meal.',
      buyLeadOpt: function (h) { return h === 1 ? '1 hour' : h + ' hours'; },
      buyLede: 'Each thing shows up here the day before you need it. Order it, then tick it. Whatever is still not ticked, the Plan tab reminds you about in time for the delivery.',
      buyNowH: 'Order now', buyTodayH: 'Buy today', buyTodaySub: 'For the rest of today and for tomorrow.',
      buyNothing: 'Nothing to buy today.', buyLaterH: 'Later this week',
      buyThings: function (n) { return n === 1 ? '1 thing' : n + ' things'; }, buyAllDone: 'all bought',
      buyAllBtn: 'Tick all of these', buyWholeWeek: 'for the whole week', buyToday: 'Today', buyTomorrow: 'Tomorrow',
      buyForDays: function (a) { return 'for ' + (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]); },
      buyForCooler: 'for the cooler bag', buyCoolerAt: function (tm) { return 'Cooler bag, ' + tm; },
      buyBeach: 'Beach house, taking the food', buyBeachOn: "Friday's and Saturday's food is on the shopping list for tonight's cooler bag.", buyBeachOff: 'Not going',
      cookH: 'Cooking', cookRow: "Monday's and Wednesday's dinner",
      cookSub: "Same day: the rice goes on when you get home, and the rest is cooked after the bike. The evening before: Sunday's and Tuesday's 7:00 PM card cooks it too, and after the bike you only heat it (the rice is still cooked fresh). Either way, those cards can switch just one week.",
      cookSame: 'Same day', cookAhead: 'Evening before',
      cookOnce: function (d, a) { return d + ': ' + (a ? 'the evening before, this time' : 'the same day, this time'); },
      cookSw7Same: function (day) { return day + "'s dinner is cooked on " + day + ', after the bike. Want it cooked tonight instead, so tomorrow you only heat it?'; },
      cookSw7SameBtn: function (day) { return 'Cook ' + day + "'s dinner tonight"; },
      cookSw7Ahead: function (day) { return 'Tonight you also cook ' + day + "'s dinner. Rather cook it on " + day + ', after the bike?'; },
      cookSw7AheadBtn: function (day) { return 'Cook it on ' + day + ' instead'; },
      cookSwDinSame: function (prev) { return 'Rather cook this on ' + prev + ' at 7:00 PM, and only heat it tonight?'; },
      cookSwDinSameBtn: function (prev) { return 'Cook it ' + prev + ' evening'; },
      cookSwDinAhead: "Didn't cook it last night? Cook it now instead.", cookSwDinAheadBtn: 'Cook it now',
      cookUntick: 'The shopping list changed: a line that got bigger is unticked again.',
      cookSwDinAheadEarly: function (prev, day) { return 'This is cooked on ' + prev + ' at 7:00 PM, and heated tonight. Rather cook it on ' + day + ', after the bike?'; },
      cookToastAhead: function (day, prev) { return day + "'s dinner: cooked " + prev + ' evening, this time.'; },
      cookToastSame: function (day) { return day + "'s dinner: cooked on " + day + ', this time.'; },
      cookDefToast: function (a) { return a ? "Monday's and Wednesday's dinner: cooked the evening before, from now on." : "Monday's and Wednesday's dinner: cooked the same day, from now on."; },
      awayH: 'Days away',
      beachRow: function (w) { return 'Beach house ' + w + ', taking the food'; },
      beachThis: 'this weekend', beachNext: 'next weekend',
      beachSub: "Thursday night you pack Friday's and Saturday's food in the cooler bag, and the packing card shows on Thursday. Buying day by day, that food comes on Thursday too.",
      beachOnWk: "You're taking Friday's and Saturday's food to the beach house: pack it tonight.",
      offRow: "Days you won't follow the plan",
      offSub: "Away and can't take the food, a wedding, a family visit: open that day in the plan and tap \u201cNot following the plan\u201d at the top. You get a few rules that keep the damage small, and the plan doesn't try to make that day up.",
      offNone: 'None coming up.',
      offBtnToday: 'Not following the plan today', offBtnDay: 'Not following the plan this day',
      offBack: 'Back on the plan', offOn: function (d) { return 'Not following the plan: ' + d; },
      offT: 'Not following the plan today', offTDay: 'Not following the plan this day',
      offIntro: "No plan today, so a few rules that keep the damage small. Tomorrow you're back on the plan as written.",
      offRules: ['Protein first, at every meal: grilled chicken or fish, eggs, ful, tuna, or grilled meat (kofta or kebab). About the size of your palm, cooked.',
        'Half the plate vegetables or salad. Then one portion of rice or one loaf of bread, not both, and no second plate.',
        'Grilled or boiled, not fried. No tahini, toum or mayo, and none of the oil poured on top. Lemon, vinegar and spices are free.',
        'Water as on a plan day: 3,000 g, your big bottle filled twice (12 cups of 250 g). No juice and no sugary drinks; diet soda, and tea or coffee without sugar, are fine.',
        'Fruit is the sweet: one or two pieces. If you want a dessert, one small portion, once.',
        "Eat slowly and stop when you're comfortable, not full. No picking at food between meals.",
        'Move: a 30-minute walk or a swim counts as the day\u2019s exercise.',
        "The next morning the scale will be 1\u20132 kg up from salt and water. That isn't fat, and it comes off after 2\u20133 days on the plan. Don't eat less to make up for it."],
      offToast: "This day is off the plan: the rules are at the top, and the plan won't make it up.", offUndone: 'Back on the plan for this day.',
      buyShopT: 'Check the kitchen basics', buyNo: 'No', buyYes: 'Yes',
      chkCountNote: function (c, leg) { return "That's " + c + (leg ? ' (thigh and drumstick each).' : ' (one side of a chicken each).'); },
      cupNote: function (c) { return "That's " + c + ' of 170 g.'; },
      buyWkBtn: "Bought the whole week's", buyWkRest: "Bought the rest of the week's", buyWkDone: function (n) { return n + ': ticked for the rest of the week.'; },
      buyWkUndo: function (n) { return n + ': unticked for the rest of the week.'; },
      buyBy: function (time, day) { return 'Order by ' + time + ' ' + day; }, buyByNow: 'Order it now',
      buyDayToday: 'today', buyDayTonight: 'tonight', buyDayTomorrow: 'tomorrow', buyDayOn: function (w) { return 'on ' + w; },
      buyFrz: 'It has to freeze overnight: the plan cooks it from frozen.',
      buyCut: function (list, place) { return 'When it arrives: cut it into ' + list + ', each in its own bag, in the ' + place + '.'; },
      buyCutMix: function (all, fr, fz) { return 'When it arrives: cut it into ' + all + ', each in its own bag. In the fridge: ' + fr + '. In the freezer: ' + fz + '.'; },
      buyBag1: function (place) { return 'When it arrives: in a bag, in the ' + place + '.'; },
      buyFishBag: 'When it arrives: in its own bag, in the freezer.',
      buyShr: function (g) { return 'When it arrives: split it into bags of ' + g + ' g, in the freezer.'; },
      buyMol: 'When it arrives: straight into the freezer.', buyBrd: 'When it arrives: in a bag, in the freezer.',
      fridge: 'fridge', freezer: 'freezer',
      buyBanH: 'To buy', buyBanNow: function (names) { return 'Order now: ' + names + '.'; },
      buyBanSoon: function (n, by) { return (n === 1 ? '1 thing' : n + ' things') + ' to buy for the rest of today and tomorrow. ' + by + '.'; },
      buyOpen: 'Open the list', buyMore: function (n) { return '+' + n + ' more'; },
      buyChip: function (n) { return n + ' to buy'; }, buyCard: function (names, by) { return 'Not bought yet: ' + names + '. ' + by + '.'; },
      buyOnceH: 'Before Day 1: buy these once',
      buyShopCard: 'You buy day by day, so there is no big shop today. Check the kitchen basics and buy what is running low: the rice is cooked today.',
      buyRiceT: "Cook next week's rice", buyRiceT0: 'Cook the rice', buyRiceN: 'about 5 minutes of work',
      buyStart: 'Buy the kitchen basics today. The food comes day by day: the list tells you what to order, and when.',
      buyOpenList: 'Open the shopping list',
      aboutMin: function (m) { return 'about ' + m + ' minutes'; },
      notStarted: function (d1) { return 'Your plan starts on ' + d1 + '. Get ready in Start here.'; },
      groc: 'Groceries', grocFor: function (d) { return 'Shopping for ' + d + '.'; },
      grocFirst: function (d) { return 'Your first week. Buy all of it on ' + d + ', the day before Day 1.'; },
      bought: function (a, b) { return a + ' of ' + b + ' bought'; },
      clearAll: 'Uncheck all', clearConfirm: 'Tap again to uncheck everything',
      waiting: 'Loading your ticks…',
      outReplaces: 'Replaces',
      startTitle: 'Before Day 1',
      startBanner: function (d1, sat) { return 'Day 1 is <b>' + d1 + '</b>. Do all of this on <b>' + sat + '</b>, the day before.'; },
      openList: 'Open the first-week list', moveDay1: 'Move Day 1', earlier: 'A week earlier', later: 'A week later',
      welcomeTitle: 'Welcome to your plan', ok: 'OK',
      day1Is: function (rel, date) { return 'Day 1 is ' + rel + (date ? ', ' + date : '') + '. Until then, Start here has your first-week list and the prep.'; },
      day1Today: function (date) { return 'Day 1 is today, ' + date + '.'; }, already: "I've already started",
      day1Set: function (d) { return 'Day 1: ' + d + '. Change it any time in Settings.'; },
      whichWeek: 'Which week of the plan are you in?', weekStarted: function (n, d) { return 'Week ' + n + ' started on ' + d + '.'; },
      done2: 'Done', freshInfo: function (d1, sat) { return 'Day 1 will be ' + d1 + '. Start here has your first-week shopping list and the prep for ' + sat + '.'; },
      showMe: 'Show me', back: 'Back',
      planWeek: 'Plan week', weekInfo: function (d) { return 'Day 1 of week 1 was ' + d + '.'; }, notSet: 'Not set yet',
      day1: 'Day 1', setWeek: 'Set it',
      restart: 'First-week setup', restartSub: 'Shows the first-week shopping list and the Saturday prep again.', restartBtn: 'Show it again', restartConfirm: 'Tap again to confirm',
      clearWeek: 'Grocery ticks', clearWeekSub: "Unticks everything on this week's list.", clearWeekBtn: "Clear this week's",
      syncDb: 'Saved to your Claude account, so your phone and laptop show the same ticks, week, swaps and replacements.',
      syncLocal: 'Saved in this browser only.', syncPending: 'Connecting to your account…',
      // where progress is kept: the header chip, the banner and the Settings section
      sv: { saved: 'Saved', saving: 'Saving…', pending: 'Connecting…', slow: 'Not connected yet', retry: 'Not saved yet', local: 'This device only', none: 'Not saving' },
      svAria: function (s) { return 'Your progress: ' + s + '. Open the details.'; },
      svH: 'Your progress',
      svT: {
        saved: function (tm) { return 'Saved to your Claude account' + (tm ? ' at ' + tm : '') + '. Your phone and laptop show the same ticks, weigh-ins, exercise, swaps and replacements.'; },
        saving: function () { return 'Saving to your Claude account…'; },
        pending: function () { return 'Waiting for your Claude account to answer. Until it does, your changes are kept on this device.'; },
        slow: function () { return "Your Claude account hasn't answered yet. Your changes are kept on this device for now and go to your account as soon as it answers."; },
        retry: function () { return "Your last changes haven't reached your Claude account yet. They're on this device, and the page keeps trying."; },
        local: function () { return "This page isn't connected to your Claude account here, so only this device keeps your progress, and it's gone if this app or browser clears its data. Open the plan from your Claude account (claude.ai while signed in, or the Claude app) and it saves there."; },
        none: function () { return "This app or browser doesn't let the page keep anything, so nothing you tick is kept after you close it. Open the plan from your Claude account (claude.ai while signed in, or the Claude app) and it saves there."; }
      },
      svWhy: function (acct, dev) { return 'Details: account ' + acct + ' · this device ' + (dev ? 'keeps data' : "can't keep data"); },
      svAcct: { connected: 'connected', none: 'not in this page', nodb: 'not available in this view', nouser: 'not signed in', noid: 'not signed in', waiting: 'not answering yet', off: 'off', error: 'error' },
      riskH: { slow: "Can't reach your account yet", retry: "Your last changes haven't reached your account", local: 'Saved on this device only', none: "This page can't save here", fresh: "Your progress isn't on this page" },
      riskP: {
        slow: 'Your changes are kept on this device for now and go to your account as soon as it answers. If this stays, copy a backup.',
        retry: "They're on this device, and the page keeps trying. Keep it open for a moment; if this stays, copy a backup.",
        local: "This page isn't connected to your Claude account here. If this app or browser clears its data, your progress goes with it. Open the plan from your Claude account (claude.ai while signed in, or the Claude app) and it saves there. Until then, copy a backup now and then.",
        fresh: "Your weigh-ins, ticks and swaps are kept in your Claude account, and this page can't reach it here: this browser isn't signed in to Claude, or it's someone else's. What you see is a fresh copy. Open the plan in the Claude app, or sign in at claude.ai in this browser with your account, and everything is back. A backup code from Settings also works.",
        none: "This app or browser doesn't let the page keep anything: every tick is gone once you close it. Open the plan from your Claude account (claude.ai while signed in, or the Claude app). Before you close this one, copy a backup."
      },
      riskHide: 'Hide for today',
      bkH: 'Backup', bkSub: 'One code with all of it: ticks, weigh-ins, exercise days, swaps and replacements. Paste it into a WhatsApp chat with yourself; paste it back here to get it all back.',
      bkCopy: 'Copy a backup', bkCopied: 'Backup copied. Paste it into a WhatsApp chat with yourself.',
      bkManual: "Copying didn't work here. Press and hold the code, select all, and copy it.",
      bkInH: 'Restore from a backup', bkInSub: "Paste a backup code (it starts with SEIFCUT1:). Its swaps and replacements are used; ticks, weigh-ins and exercise days from both are kept.",
      bkInPh: 'Paste the backup code here', bkRestore: 'Restore', bkBad: "That isn't a backup code from this page. Paste the whole thing, starting with SEIFCUT1:",
      bkDone: function (w, e) { return 'Restored: ' + w + (w === 1 ? ' weigh-in' : ' weigh-ins') + ' and ' + e + (e === 1 ? ' exercise day' : ' exercise days') + '.'; },
      dec: 'One week less', inc: 'One week more',
      // swaps
      slot: { B: 'breakfast', L: 'lunch', D: 'dinner', S: 'snack', O: 'dinner' },
      slotDay: function (slot, d) { return T.en.wkLong[d] + ' ' + T.en.slot[slot]; },
      swapBtn: 'Swap with another day',
      swapTitle: function (slot, d) { return 'Swap ' + T.en.wkLong[d] + "'s " + T.en.slot[slot]; },
      swapWith: 'Swap it with',
      backTag: 'puts it back',
      noPartner: 'There is no other day to swap with.',
      passedNext: function (slot) { return "Today's " + T.en.slot[slot] + ' has passed, so this swap is for next week.'; },
      howLong: 'For how long?',
      onlyOn: function (a, b) { return 'Only on ' + a + ' and ' + b; },
      everyFrom: function (dt) { return 'Every week, starting ' + dt; },
      notThisWeek: function (slot, d) { return T.en.wkLong[d] + "'s " + T.en.slot[slot] + ' has already passed this week, so this is for next week.'; },
      movedFrom: function (d) { return 'Moved from ' + T.en.wkLong[d]; },
      updatedChip: 'Updated',
      swapped: 'Swapped.',
      alsoUpdated: function (list) { return 'Also updated to match: ' + list + '.'; },
      nothingElse: 'Nothing else in the plan needed changing.',
      doNow: 'Do this now', gotIt: 'Done',
      // another meal, just this once
      altBtn: 'Another meal', altChange: 'Pick another meal',
      altTitle: function (slot, d) { return 'Another ' + T.en.slot[slot] + ' on ' + T.en.wkLong[d]; },
      altLedePast: "Whatever it gave more or less of than the plan's meal is made up in the meals still ahead, this week or next week. Meals you've had since stay as they were.",
      altLede: "Just this once. Whatever it gives more or less of than the plan's meal is made up in your other meals, later this week or next week. What it needs that isn't on your shopping list is on the Groceries page.",
      altHeld: function (list) { return "Not offered this week, so the week doesn't get too much of it: " + list.join('; ') + '. To have it today anyway, swap days instead.'; },
      altWhy: function (n, cap) { return n === 'fish' ? 'this week already has ' + cap + ' fish meals, as many as the plan gives a week' : n === 'tun' ? 'already ' + cap + ' cans of tuna this week' : 'red meat already ' + (cap === 2 ? 'twice' : cap + ' times') + ' this week'; },
      altBuyH: 'For the other meals you picked', altBuyTo: 'Also buy:', altBuyNo: "No need to buy for it, the plan's meal needed it:",
      altPlan: "The plan's meal",
      altNeeds: function (list) { return 'Not on your shopping list: ' + list + '.'; },
      altNeedsH: 'Not on your shopping list',
      altAllIn: 'Everything for it is already on your shopping list.',
      altChip: 'Another meal',
      altH: 'Another meal, just this once',
      altWas: function (title) { return "In place of the plan's meal: " + title + '.'; },
      altKeep: "It's on the Groceries page too, with what the plan's meal needed that this one doesn't.",
      altMade: 'The difference is made up in your other meals, later this week or next week.',
      altBack: "Back to the plan's meal",
      altDone: function (slot, d, title) { return T.en.wkLong[d] + "'s " + T.en.slot[slot] + ': ' + title + ', just this once.'; },
      altUndone: function (slot, d) { return T.en.wkLong[d] + "'s " + T.en.slot[slot] + " is the plan's meal again."; },
      becauseAlt: function (slot, d) { return 'another ' + T.en.slot[slot] + ' on ' + T.en.wkLong[d]; },
      altKcal: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + " kcal against the plan's meal"; },
      garN: function (n) { return n + (n === 1 ? ' clove' : ' cloves'); },
      // replacements
      repAria: function (n) { return 'Replace ' + n; },
      repTitle: function (n) { return 'Replace ' + n; },
      repTitleMany: 'Replace an ingredient',
      planChoice: "The plan's choice",
      nowTag: 'Now',
      scopeMeal: 'Just this meal', scopeWeek: 'This week', scopeAll: 'Every week', fromNowOn: 'From now on',
      scopeOnlyNote: 'The other meals and the shopping lists stay as they are.', scopeWeekNote: 'every meal, and the shopping lists',
      scopeShop: 'This time only', mealsOf: function (r) { return 'For the meals of ' + r; },
      scopeLine: function (a) { return 'Just for ' + (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]); },
      pickFirst: 'Pick one above first.',
      insteadOf: function (n) { return 'instead of ' + n; },
      replacedH: 'Replaced here',
      kcalDelta: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' kcal'; },
      amtHere: function (a, b) { return a + ' g becomes ' + b + ' g in this meal'; },
      useHere: function (a) { return 'This meal: ' + a; }, weekNeed: function (a) { return "The week's list: " + a; }, restNeed: function (a) { return 'The rest of this week: ' + a; },
      partHere: function (a) { return a + ', half of it yours'; }, plusHere: function (g) { return ' · lean beef ' + g + ' g'; },
      scopeOne: 'Red meat is picked one meal at a time: a couple of red-meat meals a week is plenty.',
      kcalHere: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' kcal in this meal'; },
      repHint: "Couldn't find something? Tap the arrows next to it and pick what you got instead. The amounts in the plan adjust to it.",
      repDone: function (what, scope, n) { return what + ' · ' + scope + '.' + (n ? ' Updated in ' + n + (n === 1 ? ' place.' : ' places.') : ''); },
      listNow: function (rng) { return 'Pick one and it is used at once: in every meal of ' + rng + ', and on both shopping lists.'; },
      repList: function (what, rng, n) { return what + ' in every meal of ' + rng + ', and on the lists.' + (n ? ' Updated in ' + n + (n === 1 ? ' place.' : ' places.') : ''); },
      repEvery: 'Every week', repEveryDone: function (what, n) { return what + ' every week from now on.' + (n ? ' Updated in ' + n + (n === 1 ? ' place.' : ' places.') : ''); },
      // the week's make-up
      mkChip: 'Adjusted',
      mkHead: 'Adjusted to make up for replacements',
      mkBecause: function (list) { return 'Because of: ' + list + '.'; },
      mkSheet: "Pick any of them. Whatever it gives less of (protein, vitamins, minerals) is made up in your other home meals that week. When that takes a little more food (an egg, a can of tuna), the option says how many calories it adds.",
      mkKcal: function (n) { return 'Made up in other meals: about +' + n + ' kcal a day'; },
      mkShort: function (list) { return 'Not fully made up by the other meals: ' + list + '.'; },
      mkNext: 'The rest is made up next week.',
      mkO3: 'Omega-3 is only in oily fish (sardines or mackerel), so no other meal can make it up. Now and then is fine; not week after week.',
      nut: { prot: 'protein', fat: 'fat', fib: 'fibre', ca: 'calcium', mg: 'magnesium', k: 'potassium', fe: 'iron', zn: 'zinc', vc: 'vitamin C', ve: 'vitamin E', va: 'vitamin A', fol: 'folate', b12: 'vitamin B12', o3: 'omega-3',
        b1: 'vitamin B1', b2: 'vitamin B2', b3: 'vitamin B3', b6: 'vitamin B6', se: 'selenium', vk: 'vitamin K' },
      tickChanged: 'Changed since you ticked it: check you have this much.',
      // "I didn't have it"
      skipAria: function (n) { return "I didn't have " + n; },
      unskipAria: function (n) { return 'I had ' + n + ' after all'; },
      skipRow: "Didn't have it",
      skipH: "Didn't have it here",
      skipWhy: 'What it would have given is made up in the meals after it.',
      skipDone: function (n, k) { return n + ": marked as didn't have it." + (k ? ' Made up in ' + k + (k === 1 ? ' place.' : ' places.') : ''); },
      skipUndone: function (n) { return n + ': back in the meal.'; },
      // Nov 23: not getting something this week, and getting back what was cancelled while there's still time
      nbAria: function (n) { return "I'm not getting " + n + ' this week'; },
      nbRow: 'Not getting it this week', nbRowCard: "Not bought this week", nbBack: 'Got it after all',
      nbPart: function (n) { return 'without the ' + n; },
      nbTitle: function (n) { return 'Not getting ' + n + ' this week?'; },
      nbOff: function (list) { return 'It comes off ' + list + ', and the shopping list.'; }, nbOffNone: 'No meal left this week has it.',
      nbOk: function (n) { return n ? 'The other meals this week make up for it: ' + n + (n === 1 ? ' meal changes' : ' meals change') + ', and each card says how.' : 'Nothing else needs to change for it.'; },
      nbNext: function (list) { return "This week can't make all of it up (" + list + '), so next week makes up the rest.'; },
      nbShort: function (list) { return "Not all of it can be made up: the week ends up a little short of " + list + '. For one week that does no harm. A replacement keeps more of it, if you can get one.'; },
      nbKcal: function (n) { return 'The week ends up about ' + n + ' kcal a day under the plan: a slightly bigger deficit, nothing to make up with exercise.'; },
      nbDo: "I'm not getting it", nbRep: 'Pick a replacement instead', nbCancel: 'Keep it',
      nbDone: function (n) { return n + ': off the rest of this week.'; }, nbUndone: function (n) { return n + ': back in the rest of the week.'; },
      becauseDrop: function (n) { return 'not getting ' + n + ' this week'; },
      mkMore: function (n) { return 'Made up in ' + n + (n === 1 ? ' place.' : ' places.'); },
      cancH: 'Cancelled, still in time', cancLede: "Had it after all, or got it after all? Tap it while there's still time; after that it drops off this list and the rest of the week makes up for it.",
      cancSkip: function (meal, until) { return meal + ': you can still have it until ' + until; },
      cancNb: function (last) { return "not getting it this week: if you get it, it's back in every meal from then on, the last one being " + last; },
      cancHad: 'Had it later', cancGot: 'Got it after all', skipHad: 'Had it later',
      restH: 'The rest of this week', restLede: function (from, below) { return 'You switched to buying all at once on ' + from + ": this is what the rest of this week still needs, less what you already have from the days before. " + (below ? "Next week's list is below it." : "Next week's list shows here on Saturday, the shopping day."); },
      restLeft: function (a) { return 'you still have ' + a + ' from earlier days'; }, restNone: 'Nothing left to buy for this week.', restAll: 'Bought them all',
      becauseSkip: function (n, day) { return 'no ' + n + ' on ' + day; },
      kind: { egg: 'eggs', ful: 'ful', soup: 'lentil soup', oni: 'onion', lem: 'lemon', gar: 'garlic', salad: 'salad',
        'x-tom': 'extra tomato', 'x-yog': 'extra yogurt', 'x-alm': 'almonds', 'x-ora': 'extra fruit' },
      mkSpill: "The meals left this week can't take all of it, so next week makes up the rest.",
      mkHoldOn: 'Make it all up this week instead',
      mkHeld: 'Made up within this week, with bigger changes to the meals left.',
      mkHoldOff: 'Let next week share it',
      mkHoldDone: 'Made up within this week.', mkHoldUndone: 'Next week shares it again.',
      changesH: 'Swaps and replacements',
      permSwaps: 'Every-week swaps', noneSwaps: 'None: every meal is on its usual day.',
      resetPerm: 'Back to the usual days', confirm: 'Tap again to confirm',
      permSubs: 'Every-week replacements', noneSubs: 'None.',
      undo: 'Undo', everyUndone: 'Undone: everything is back to how it was.',
      oneOff: 'One-off replacements', oneOffN: function (n) { return n + ' active right now'; }, clearOneOff: 'Undo them all',
      backUsual: 'Back to the usual days.',
      // progress
      kg: 'kg', wkMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
      wtTitle: 'Weight', wtSub: 'Sunday weigh-ins, in kg',
      wtEmpty: 'No weigh-ins yet. On Sunday morning, after the toilet and before you eat or drink, step on the scale and enter the number here. The page then shows how fast you are losing and tells you when you cross a line.',
      wtDate: 'Day', wtKg: 'Weight, kg', wtToday: "Today's weight, kg", wtThatDay: 'Weight that day, kg', wtSave: 'Save', seeChart: 'See the chart',
      wtSaved: function (kg, date) { return 'Saved: ' + kg + ' kg on ' + date + '.'; },
      // when the weigh-in was (Nov 29)
      wtWhen: 'When', wtAm: 'Morning, after the toilet', wtPm: 'Later in the day', wtAmS: 'Morning', wtPmS: 'Later', wtPmD: 'later in the day',
      wtPmHint: function (g) { return g ? "Later in the day the scale reads a little higher (the day's food and water). Going by your own weigh-ins that's about " + g + ' for now, so this counts as ' + g + ' less. A morning weigh-in in the same week counts instead.' : 'Going by your own weigh-ins, later in the day reads no higher than your mornings for now, so this counts as it is. A morning weigh-in in the same week counts instead.'; },
      wtSavedPm: function (kg, date, adj) { return 'Saved: ' + kg + ' kg on ' + date + ', later in the day.' + (adj ? ' It counts as ' + adj + ' kg.' : ''); },
      wtMarked: function (pm, date, adj) { return pm ? date + ': later in the day' + (adj ? ', so it counts as ' + adj + ' kg.' : '.') : date + ': in the morning.'; },
      wtLate: function (raw) { return 'later in the day: ' + raw + ' on the scale'; },
      wtScale: function (raw) { return raw + ' on the scale'; },
      wtWhenAria: function (d, pm) { return d + ': ' + (pm ? 'later in the day' : 'in the morning') + '. Tap to change.'; },
      chkPm: function (g) { return 'It was later in the day' + (g ? ', so it counts as about ' + g + ' less' : '') + '. Weigh tomorrow morning after the toilet and enter it under Progress: that one counts for this week instead.'; },
      wtBad: 'Enter your weight in kg, for example 104.6.', wtBadDate: 'Pick the day you weighed yourself. It cannot be in the future.',
      wtNow: 'Now', wtLost: 'Lost so far', wtGained: 'Up so far', wtSince: function (d) { return 'since ' + d; },
      wtPace: function (w) { return 'Last ' + w + ' weeks'; }, perWeekLost: 'lost a week', perWeekGained: 'gained a week', wtPaceNeed: 'shows on your 4th Sunday weigh-in',
      wtExpect: function (x) { return 'the plan expects ' + x; },
      wtNext: function (line, left) { return 'Next line: ' + line + ' kg, ' + left + ' kg to go.'; },
      wtAll: 'All weigh-ins', colDate: 'Day', colKg: 'kg', colChg: 'Change', del: 'Delete',
      delAria: function (d) { return 'Delete the weigh-in of ' + d; },
      lineLbl: function (l) { return l + ' kg line'; },
      tipChange: function (x) { return x + ' kg since the one before'; },
      chartAria: function (a, b, w1, w2) { return 'Weight from ' + a + ' to ' + b + ': ' + w1 + ' kg to ' + w2 + ' kg. Every value is in the list of weigh-ins below.'; },
      noteH: 'From your weigh-ins',
      crossedPre: function (w) { return 'You crossed ' + w + ' kg.'; },
      stallWhy: function (lost, w) { return (lost > 0 ? 'only ' + lost.toFixed(1) + ' kg down' : lost < 0 ? lost.toFixed(1).slice(1) + ' kg up' : 'no change') + ' in the last ' + w + ' weeks'; },
      weighWeek: function (n, why) { return 'Weighing week, day ' + n + ' of 7: weigh every ingredient to the gram today. Your weight has stalled: ' + why + '.'; },
      weighCardWeek: function (n) { return 'Weighing week, day ' + n + ' of 7: weigh every ingredient here to the gram.'; },
      weighCardDay: function (l) { return 'You crossed ' + l + ' kg: today you weigh every ingredient to the gram.'; }, weighChip: 'Weigh to the gram',
      chkEarly: 'The page starts comparing on your 4th Sunday weigh-in. Nothing to work out, nothing to change.',
      chkOk: function (lost, w, pw) { return 'Checked against ' + w + ' Sundays ago: ' + lost + ' kg down, ' + pw + ' kg a week. Nothing to change.'; },
      chkStall: function (why) { return 'Checked: ' + why + '. Your weight has stalled, so this is a weighing week. The page reminds you on every meal for 7 days.'; },
      chkStall2: 'Checked: still stalled. Do what the note at the top of the plan says.',
      plat2: 'Still stalled after a week of weighing everything. From today, ride one resistance notch higher for the whole ride, apart from the easy start and the easy finish. Already on the top notch: pedal faster. The bike never goes over 60 minutes.',
      exSecT: 'Workouts and diet', exSub: 'Tap a box to mark it: a workout done, partly done or not done, and the diet meal by meal. Days off the plan show –.',
      exDoneT: 'Done', exNoBtn: "Didn't do it", exNoT: "Didn't do it",
      dietRow: 'Diet', logH: 'How today went', logHDay: 'How that day went',
      dietNo: "Didn't quite follow the diet", exNoAll: 'No workout', exNoBike: 'No bike', exNoStr: 'No strength circuit',
      dietNoToast: "Marked: diet not quite followed. Progress shows it next to your weigh-ins, so a bad week isn't blamed on the plan.",
      dietBackToast: 'Diet followed, as planned.', exNoToast: 'Marked as not done. Progress shows it next to your weigh-ins.', exClearToast: 'Cleared.',
      dietAria: function (date, st) { return 'Diet, ' + date + ': ' + (st === 'part' ? "didn't quite follow it" : st === 'off' ? 'off the plan' : 'followed'); },
      lgOff: 'Off the plan', lgPart: "Diet not quite followed", lgMiss: 'Workout not done',
      since: function (parts) { return 'Before it: ' + parts.join(' · '); },
      nOff: function (n) { return n + (n === 1 ? ' day' : ' days') + ' off the plan'; },
      nPart: function (n) { return n + (n === 1 ? ' day' : ' days') + ' diet not quite followed'; },
      nMiss: function (n) { return n + (n === 1 ? ' workout' : ' workouts') + ' not done'; },
      nMealOff: function (n) { return n + (n === 1 ? ' meal' : ' meals') + ' not followed'; },
      nMealPart: function (n) { return n + (n === 1 ? ' meal' : ' meals') + ' partly followed'; },
      prevMealH: function (date, yest, title) { return (yest ? 'Yesterday, ' : '') + date + (title ? ' (' + title + ')' : '') + ': how it went'; }, nextWkChip: 'next week',
      mealH: 'How this meal went', mealPart: 'Partly followed', mealOff: "Didn't follow", mealPartT: 'Partly followed', mealOffT: "Didn't follow",
      dpGo: 'Left part of a meal out, or had another meal? Open the day and change it on its card; the meals still ahead make up the difference.',
      mealHint: "Partly followed: you ate it with other food that isn't one of its swaps. Didn't follow: you ate something else.",
      logMealHint: 'Only one meal was off? Mark it on its own card.',
      logMeals: function (off, part) { return 'Marked on the cards: ' + [off ? T.en.nMealOff(off) : '', part ? T.en.nMealPart(part) : ''].filter(Boolean).join(', ') + '.'; },
      dietAriaM: function (date, off, part) { return 'Diet, ' + date + ': ' + [off ? T.en.nMealOff(off) : '', part ? T.en.nMealPart(part) : ''].filter(Boolean).join(', '); },
      mealPartToast: 'Marked: this meal partly followed.', mealOffToast: "Marked: you didn't follow this meal.", mealClearToast: 'Mark taken off.',
      stick: function (from, parts) { return parts.length ? 'Since ' + from + ': ' + parts.join(', ') + '. The marked days on the chart are those.' : 'Since ' + from + ': every day on the plan and no workout marked as missed.'; },
      exBike: 'Bike', exStr: 'Strength', exThis: 'This week', exLast: 'Last week', exEarlier: 'Earlier weeks',
      exMark: 'Mark as done', exDoneToday: 'Done today', exOffDay: 'Off the plan: no workout that day',
      exOffCard: "You're not following the plan today, so there's no bike or strength circuit to do. If you do move, a walk counts.",
      watch: 'Watch a video of it', watchOf: function (n) { return 'Video: ' + n; },
      exSwapAria: function (n) { return 'Other exercises instead of ' + n; }, exTitle: function (n) { return 'Instead of: ' + n; },
      exPlan: "The plan's own.", exNote: "What you pick is used on every strength day from now on, until you change it here.",
      exDone: function (n) { return n + ' on every strength day from now on.'; }, exBack: function (n) { return "Back to the plan's " + n.charAt(0).toLowerCase() + n.slice(1) + '.'; },
      exSwapsH: 'Exercises swapped', exProg: ' Swapped exercises: each one\u2019s own step says how to make it harder.',
      exNeed: { chair: 'a sturdy chair', counter: 'the kitchen counter', rug: 'a rug or mat', wall: 'a bare wall', stair: 'the stairs', bag: 'a backpack with a few books', sofa: 'a sofa that won\u2019t slide' },
      exCount: function (b, s) { return 'Bike ' + b + ' of 7 · Strength ' + s + ' of 3'; },
      exAria: function (kind, date, st, why) { return kind + ', ' + date + ': ' + (st === 'done' ? 'done' : st === 'no' ? "didn't do it" : st === 'part' ? 'partly done' + (why ? ' (' + why + ')' : '') : st === 'auto' ? 'not marked, counted as done' : 'not marked'); },
      // Nov 27: a workout done in part, and what fell short; what each day had, on Progress
      exPartBtn: 'Partly done', exPartT: 'Partly done', exWhyH: 'What fell short',
      exWhy: { time: 'Fewer minutes', rpm: 'Under the RPM', res: 'Lower resistance', rounds: 'Fewer rounds', skip: 'Skipped exercises', reps: 'Fewer reps' },
      exPartToast: 'Marked as partly done. Tick what fell short.',
      exSt: { done: 'done', no: "didn't do it", part: 'partly done' },
      nHalf: function (n) { return n + (n === 1 ? ' workout' : ' workouts') + ' partly done'; },
      lgNo: 'A meal not followed', lgHalf: 'Workout partly done', dayDiet: 'Diet not quite followed (the whole day)',
      dayListH: 'Day by day', dayListN: function (n) { return n + (n === 1 ? ' day' : ' days'); }, tipNone: 'Nothing marked',
      openDay: 'Open the day', wholeHint: "Which meals isn't marked: open the day and mark them on their cards.",
      wkEmpty: function (days) { return 'Nothing marked on ' + days + ', so the workouts count as done. Tap a box to change one; a Diet box opens that day\u2019s meals.'; },
      exAutoNote: 'Not marked, so it counts as done.', exAutoT: 'Counted as done',
      weekOf: function (d) { return 'Week of ' + d; },
      thisWeekT: function (n, cal) { return 'Week ' + n + "'s numbers (plan week " + cal + ')'; },
      trainRule: function (kind, per, more, next) {
        return 'These go up a week for every ' + per + (kind === 'b' ? ' rides' : ' strength circuits') + ' you do: ' + halfN(more) + ' more to week ' + next + "'s numbers.";
      },
      // gap: the days without one (Dec 15: a week back can come after 7 days, so under two weeks it says the days)
      trainBack: function (n, gap, kind) { return 'Brought back ' + (n === 1 ? 'a week' : n + ' weeks') + ' after ' + (gap < 14 ? gap + ' days' : Math.floor(gap / 7) + ' weeks') + ' without ' + (kind === 'b' ? 'a ride.' : 'a strength circuit.'); },
      trainNow: function (tr) {
        var n = tr.more, what = tr.kind === 'b' ? (n > 1 ? 'rides' : 'ride') : (n > 1 ? 'circuits' : 'circuit');
        return 'week ' + tr.tw + "'s numbers" + (tr.back ? ', brought back ' + (tr.back === 1 ? 'a week' : tr.back + ' weeks') + ' after ' + (tr.gap < 14 ? tr.gap + ' days' : tr.run + ' weeks') + ' without ' + (tr.kind === 'b' ? 'a ride' : 'a circuit') : '') +
          (tr.top ? ', the last step up.' : '. ' + halfN(n) + ' more ' + what + ' to week ' + (tr.tw + 1) + "'s.");
      },
      // (Dec 15) several days marked at once
      mmBtn: 'Mark several days', mmTitle: 'Mark several days',
      mmLede: 'Tap the days, then what to mark on all of them. Whatever you leave alone stays as it is.',
      mmDaysAria: 'Days to mark', mmWeekAria: function (d) { return 'Every day of the week of ' + d; },
      mmPicked: function (n) { return n === 1 ? '1 day picked' : n + ' days picked'; }, mmUnpick: 'Clear the days',
      mmStrH: 'Strength circuit', mmClr: 'No mark',
      mmOnly: function (n) { return n === 0 ? 'None of these days has one.' : 'Only ' + n + (n === 1 ? ' of these days has one.' : ' of these days have one.'); },
      mmDietH: 'Diet, the whole day', mmDietPart: "Didn't quite follow it", mmDietOk: 'Followed it',
      mmDietNote: '“Followed it” also takes the meals’ marks off those days.',
      mmMealH: 'One meal', mmMeal: { B: 'Breakfast', L: 'Lunch', S: 'Snack at the office', D: 'Dinner' },
      mmGo: function (n) { return n ? 'Mark ' + (n === 1 ? '1 day' : n + ' days') : 'Mark the days'; },
      mmNeedDays: 'Pick at least one day.', mmNeedWhat: 'Pick what to mark.',
      mmDone: function (n) { return 'Marked ' + (n === 1 ? '1 day' : n + ' days') + '.'; },
      // (Dec 15) a workout at another time of its day
      tmBtn: 'Another time', tmChange: 'Change the time', tmChip: 'Another time',
      tmTitle: function (kind) { return (kind === 'b' ? 'Bike' : 'Strength circuit') + ': another time'; },
      tmLede: function (day) { return day + ', this day only. The food stays the same: only the timing around it changes.'; },
      tmOpt: { usual: 'Its usual time', wake: 'Before breakfast', brk: 'After breakfast', lun: 'After lunch', din: 'After dinner' },
      tmHint: { wake: 'Drink a cup of water (about 250 g) first. Breakfast can come straight after.', brk: '1½ to 2 hours after breakfast.', lun: '1½ to 2 hours after lunch.', din: '1½ to 2 hours after dinner, and at least 1 hour before lights out.' },
      tmUsualAfter: 'Straight after the strength circuit',
      tmDone: function (kind, sl, day) { return (kind === 'b' ? 'Bike' : 'Strength circuit') + ' moved to ' + T.en.tmOpt[sl].toLowerCase() + ' on ' + day + '. The meals stay as they are.'; },
      tmBack: function (kind, day) { return (kind === 'b' ? 'Bike' : 'Strength circuit') + ' back at its usual time on ' + day + '.'; },
      // (Dec 9) food eaten on top of the plan
      xtBtn: 'Extra food', xtTitle: 'Something extra', xtNoName: 'Extra food',
      xtLede: function (day, today) { return (today ? 'Today' : day) + ': food or drink that is on none of the cards.'; },
      xtKcalL: 'Its calories (kcal)', xtNameL: 'What it is (if you want)', xtSave: 'Add it', xtSee: 'See what it changes',
      xtHow: 'Next you see what it would change in the plan. Nothing is saved until you choose. No meal gets marked as not followed, and Progress shows it next to your weigh-ins.',
      // the step before it is added: the meals that would change for it, and the choice (with them, without them, not at all)
      xtPvTitle: 'What it would change', xtPvHead: 'Meals that would change', xtPvNone: 'No meal would change.', xtPvNext: 'Next week',
      xtPvCut: function (l) { return 'No longer: ' + l; }, xtPvDay: / today\b/g, xtOkPv: 'That makes up for all of it.',
      xtDelta: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' kcal'; },
      xtGo: 'Add it and adjust the meals', xtHoldBtn: 'Add it, leave the meals as they are', xtNo: 'Not eating it', xtNoPast: "Don't add it", xtBack: 'Change the number',
      xtNoDone: 'Nothing added. The plan stays as it is.',
      xtHeld: function (n, part) { return part ? 'For another ' + n + ' kcal you chose to leave the meals as they are, so those stay on top.' : 'You chose to leave the meals as they are, so these ' + n + ' kcal stay on top.'; },
      xtBad: function (max) { return 'Enter its calories: a number from 1 to ' + max + '.'; },
      xtKcal: function (n) { return '+' + n + ' kcal'; },
      xtDel: 'Remove', xtDelAria: function (n, k) { return 'Remove ' + n + ', ' + k + ' kcal'; },
      xtDone: function (n, today) { return 'Added: ' + n + ' kcal on top of ' + (today ? "today's" : "that day's") + ' plan.'; },
      xtGone: function (n) { return 'Removed: those ' + n + ' kcal no longer count.'; },
      xtWeekTot: function (n, last) { return (last ? "Last week's" : "This week's") + ' extra food comes to ' + n + ' kcal.'; },
      xtSmall: 'Too little to change a meal: the week stays within a few dozen calories of the plan.',
      xtOk: function (last) { return last ? 'Made up within last week.' : 'Made up: the meals still ahead this week give that much less (their cards say Adjusted).'; },
      // none: nothing of it could come out of its own week (no meal left that can give less)
      xtNext: function (n, last, none) { return last ? 'Last week could not take all of it: about ' + n + ' kcal came over, and this week’s meals give that much less.' : (none ? 'No meal left this week can give less for it' : 'The meals left this week can’t take all of it') + ': about ' + n + ' kcal goes to next week, whose meals give that much less.'; },
      // last: what last week passed on meets only the meals left this week, so too few meals may be the reason (not said why)
      xtPart: function (n, r, last, none) { return last ? 'Last week could not take all of it, and the meals left this week can take only part of the ' + n + ' kcal that came over: about ' + r + ' kcal stays on top.' : (none ? 'No meal left this week can give less for it' : 'The meals left this week can’t take all of it') + ', and next week can take only part of the ' + n + ' kcal that goes over: about ' + r + ' kcal stays. Taking more out would cut into the protein, vitamins and minerals you need.'; },
      xtNone: function (n, last) { return last ? 'Neither last week nor the meals left this week can give less for it, so about ' + n + ' kcal stays on top.' : 'Neither the meals left this week nor next week’s can give less without cutting into the protein, vitamins and minerals you need, so about ' + n + ' kcal stays on top.'; },
      xtRoom: 'Your replacements already use most of the room the plan has for giving less.',
      xtStay: function (n) { return 'The meals can’t give less for it without cutting into the protein, vitamins and minerals you need, so about ' + n + ' kcal stays on top.'; },
      xtLine: function (name, k) { return 'Extra food: ' + (name ? name + ', ' : '') + k + ' kcal'; },
      nXtra: function (k) { return k + ' kcal of extra food'; }, lgXtra: 'Extra food',
      becauseXtra: function (k, day, last) { return k + ' kcal extra on ' + (last ? 'last ' : '') + day; },
      mkHeadX: 'Adjusted to make up for extra food',
      close: 'Close'
    },
    ar: {
      brand: 'خطة سيف', madeBy: 'تطوير',
      tabs: { start: 'ابدأ من هنا', plan: 'الخطة', groc: 'المشتريات', out: 'برة البيت', prog: 'التقدّم' },
      settings: 'الإعدادات', views: 'الصفحات', days: 'الأيام', language: 'اللغة', setGen: 'الخطة والصفحة',
      theme: 'غامق ولا فاتح', themeSub: 'تلقائي يعني زي إعدادات جهازك أو التطبيق.', themeOpt: { auto: 'تلقائي', light: 'فاتح', dark: 'غامق' }, toDark: 'حوّل للوضع الغامق', toLight: 'حوّل للوضع الفاتح',
      wk: ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'],
      wkLong: ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'],
      mon: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
      today: 'النهارده', day: function (n) { return 'اليوم ' + n; }, week: function (n) { return 'الأسبوع ' + n; },
      now: 'دلوقتي', next: 'اللي جاي', done: 'خلصت كل حاجة النهارده.', tomorrow: function (s) { return 'بكرة بيبدأ بـ: ' + s; },
      backToday: 'ارجع للنهارده',
      navComing: 'الأيام الجاية', navThis: 'الأسبوع ده', navLast: 'الأسبوع اللي فات', navWeekOf: function (d) { return 'أسبوع ' + d; },
      navAria: 'أنهي أيام', navPrev: 'قبل كده', navNext: 'بعد كده', navPrevAria: 'الأيام اللي فاتت', navNextAria: 'الأيام اللي بعدها', pastDay: 'فات',
      pastNote: 'اليوم ده خلص، بس لسه تقدر تعلّم اللي حصل: التمرين، والوجبات مشيت إزاي، وأي حاجة ماأكلتهاش، أو وجبة تانية أو بديل. الوجبات اللي أكلتها خلاص بتفضل زي ما هي؛ وأي فرق بيتعوّض في الوجبات اللي لسه جاية.',
      pastOld: 'اليوم ده خلص، بس لسه تقدر تعلّم التمرين والوجبات مشيت إزاي. فات عليه وقت كتير ومبقاش فيه حاجة تتعوّض، فوجباته بتفضل زي ما هي.',
      showWake: 'الصحيان والنوم', showEx: 'التمارين', showWater: 'المية', simple: 'مختصر',
      waterHideAria: 'اخفي مواعيد المية', waterHidden: 'مواعيد المية اتخفت. زرار المية اللي فوق اليوم بيرجعها.',
      cat: { wake: 'الصحيان', prep: 'تحضير', exercise: 'تمرين', meal: 'أكل', sleep: 'النوم' },
      ing: 'المكونات', items: 'هتحتاج', steps: 'الخطوات', thisWeek: function (n) { return 'الأسبوع ده (الأسبوع ' + n + ')'; }, allWeeks: 'كل الأسابيع',
      bkFirst: function (m) { return 'أول ' + m + ' دقايق'; }, bkMain: function (a, b) { return 'من الدقيقة ' + a + ' لـ' + b; }, bkLast: function (m) { return 'آخر ' + m + ' دقايق'; },
      bkEasy: function (l) { return 'مستوى ' + l + '، هادي'; }, bkRide: function (l, r) { return 'مستوى ' + l + ' على ' + r + ' RPM'; },
      bkHardAt: function (a) { return 'عند الدقيقة ' + a.join(' و'); }, bkHard: function (l) { return 'دقيقة واحدة على مستوى ' + l + '، بأسرع ما تقدر تستحمل'; },
      bkTotal: 'الركوبة كلها', mins: function (m) { return m + ' دقيقة'; }, bkSum: function (m, l, r) { return m + ' دقيقة · مستوى ' + l + ' · ' + r + ' RPM'; },
      bkAdjQ: function (l) { return 'مستوى ' + l + ' سهل قوي ولا صعب قوي؟'; }, bkEasier: 'أسهل', bkHarder: 'أصعب',
      bkAdjHint: 'المستوى الصح: تقدر تقول جملة كاملة، بس متقدرش تغنّي. الصفحة هتفتكر التغيير ده في كل ركوبة بعد كده.',
      bkAdjNow: function (n) { return n > 0 ? 'انت مزوّد ' + n + ' عن الخطة.' : 'انت منقّص ' + (-n) + ' عن الخطة.'; },
      bkTop: 'انت على أعلى مستوى، فالزيادة بتبقى في السرعة.',
      buyHow: 'هتشتري إزاي', buyHowSub: 'تقدر تغيّر في أي وقت.', buyWeek: 'كله مرة واحدة', buyDayM: 'يوم بيوم',
      buyLead: 'التوصيل بياخد', buyLeadSub: 'الصفحة هتقولك تطلب قبل كل وجبة بالوقت ده على الأقل.',
      buyLeadOpt: function (h) { return h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات'; },
      buyLede: 'كل حاجة بتظهر هنا قبل معادها بيوم. اطلبها وبعدين علّم عليها. واللي لسه مش متعلّم عليه، تبويب الخطة هيفكّرك بيه بدري كفاية عشان التوصيل.',
      buyNowH: 'اطلب دلوقتي', buyTodayH: 'اشتري النهارده', buyTodaySub: 'لباقي النهارده ولبكرة.',
      buyNothing: 'مفيش حاجة تشتريها النهارده.', buyLaterH: 'باقي الأسبوع',
      buyThings: function (n) { return arN(n, 'حاجة واحدة', 'حاجتين', 'حاجات', 'حاجة'); }, buyAllDone: 'كله اتشرى',
      buyAllBtn: 'علّم على كل دول', buyWholeWeek: 'للأسبوع كله', buyToday: 'النهارده', buyTomorrow: 'بكرة',
      buyForDays: function (a) { return 'ليوم ' + a.join(' و'); },
      buyForCooler: 'لشنطة التلج', buyCoolerAt: function (tm) { return 'شنطة التلج، ' + tm; },
      buyBeach: 'بيت البحر، وواخد الأكل معاك', buyBeachOn: 'أكل الجمعة والسبت في لستة المشتريات، عشان شنطة التلج الليلة.', buyBeachOff: 'مش رايح',
      cookH: 'الطبخ', cookRow: 'عشا الاتنين والأربع',
      cookSub: 'في نفس اليوم: الرز يتحط على النار أول ما توصل البيت، والباقي يتطبخ بعد العجلة. من الليلة اللي قبلها: كارت 7:00 بالليل يوم الحد والتلات بيطبخه كمان، وبعد العجلة بتسخّنه بس (والرز بيتعمل طازة برضه). وفي الحالتين، الكروت دي تقدر تغيّر أسبوع واحد بس.',
      cookSame: 'في نفس اليوم', cookAhead: 'من الليلة اللي قبلها',
      cookOnce: function (d, a) { return d + ': ' + (a ? 'من الليلة اللي قبلها، المرة دي' : 'في نفس اليوم، المرة دي'); },
      cookSw7Same: function (day) { return 'عشا ' + day + ' بيتطبخ يوم ' + day + ' بعد العجلة. عايز تطبخه الليلة بدل كده، وبكرة تسخّنه بس؟'; },
      cookSw7SameBtn: function (day) { return 'اطبخ عشا ' + day + ' الليلة'; },
      cookSw7Ahead: function (day) { return 'الليلة بتطبخ عشا ' + day + ' كمان. تحب تطبخه يوم ' + day + ' بعد العجلة؟'; },
      cookSw7AheadBtn: function (day) { return 'اطبخه يوم ' + day + ' بدل كده'; },
      cookSwDinSame: function (prev) { return 'تحب تطبخه يوم ' + prev + ' الساعة 7:00 بالليل، والليلة تسخّنه بس؟'; },
      cookSwDinSameBtn: function (prev) { return 'اطبخه ' + prev + ' بالليل'; },
      cookSwDinAhead: 'ماطبختوش امبارح؟ اطبخه دلوقتي بدل كده.', cookSwDinAheadBtn: 'اطبخه دلوقتي',
      cookUntick: 'قايمة الشرا اتغيرت: السطر اللي زاد اتشالت منه علامة الشرا تاني.',
      cookSwDinAheadEarly: function (prev, day) { return 'ده بيتطبخ يوم ' + prev + ' الساعة 7:00 بالليل، والليلة بتسخّنه. تحب تطبخه يوم ' + day + ' بعد العجلة؟'; },
      cookToastAhead: function (day, prev) { return 'عشا ' + day + ': بيتطبخ ' + prev + ' بالليل، المرة دي.'; },
      cookToastSame: function (day) { return 'عشا ' + day + ': بيتطبخ يوم ' + day + '، المرة دي.'; },
      cookDefToast: function (a) { return a ? 'عشا الاتنين والأربع: بيتطبخ من الليلة اللي قبلها، من دلوقتي.' : 'عشا الاتنين والأربع: بيتطبخ في نفس اليوم، من دلوقتي.'; },
      awayH: 'أيام برة البيت',
      beachRow: function (w) { return 'بيت البحر ' + w + '، وواخد الأكل معاك'; },
      beachThis: 'الويك إند ده', beachNext: 'الويك إند الجاي',
      beachSub: 'الخميس بالليل تحط أكل الجمعة والسبت في شنطة التلج، وكارت التحضير بيظهر يوم الخميس. ولو بتشتري يوم بيوم، الأكل ده بييجي يوم الخميس برضه.',
      beachOnWk: 'إنت واخد أكل الجمعة والسبت لبيت البحر: حضّره الليلة.',
      offRow: 'أيام مش هتمشي فيها على الخطة',
      offSub: 'مسافر ومش هتقدر تاخد الأكل، فرح، زيارة عائلية: افتح اليوم ده في الخطة ودوس \u201cمش ماشي على الخطة\u201d فوق. هتلاقي شوية قواعد تقلّل الضرر، والخطة مش هتحاول تعوّض اليوم ده.',
      offNone: 'مفيش أيام جاية.',
      offBtnToday: 'مش ماشي على الخطة النهارده', offBtnDay: 'مش ماشي على الخطة اليوم ده',
      offBack: 'رجعت للخطة', offOn: function (d) { return 'مش ماشي على الخطة: ' + d; },
      offT: 'مش ماشي على الخطة النهارده', offTDay: 'مش ماشي على الخطة اليوم ده',
      offIntro: 'النهارده من غير خطة، فدي شوية قواعد تقلّل الضرر. وبكرة ترجع للخطة زي ما هي.',
      offRules: ['البروتين الأول، في كل وجبة: فراخ أو سمك مشوي، بيض، فول، تونة، أو لحمة مشوية (كفتة أو كباب). حتة قد كف إيدك، مستوية.',
        'نص الطبق خضار أو سلطة. وبعدين حصة واحدة رز أو رغيف عيش واحد، مش الاتنين، ومن غير طبق تاني.',
        'مشوي أو مسلوق، مش مقلي. من غير طحينة ولا تومية ولا مايونيز، ومن غير الزيت اللي بيتحط من فوق. اللمون والخل والبهارات براحتك.',
        'المية زي يوم الخطة: 3000 جرام، يعني إزازتك الكبيرة مرتين (12 كوباية، الكوباية 250 جرام). من غير عصير ولا حاجة ساقعة بسكر؛ الدايت، والشاي أو القهوة من غير سكر، ماشيين.',
        'الفاكهة هي الحلو: حباية أو اتنين. ولو نفسك في حلو، حتة صغيرة، مرة واحدة.',
        'كُل على مهلك، ووقّف لما تبقى مرتاح، مش لما تتملي. ومن غير تسالي بين الوجبات.',
        'اتحرك: مشي نص ساعة أو عوم يتحسب تمرين اليوم.',
        'تاني يوم الصبح الميزان هيزيد كيلو لاتنين من الملح والمية. ده مش دهون، وبينزل بعد يومين تلاتة على الخطة. ومتاكلش أقل عشان تعوّض.'],
      offToast: 'اليوم ده برة الخطة: القواعد فوق، والخطة مش هتعوّضه.', offUndone: 'رجعت للخطة في اليوم ده.',
      buyShopT: 'راجع حاجات المطبخ الأساسية', buyNo: 'لأ', buyYes: 'أيوه',
      chkCountNote: function (c, leg) { return 'ده ' + c + (leg ? ' (كل ورك بالدبوس بتاعه).' : ' (كل صدر ناحية واحدة من الفرخة).'); },
      cupNote: function (c) { return 'ده ' + c + '، العلبة 170 جرام.'; },
      buyWkBtn: 'اشتريت كمية الأسبوع كله', buyWkRest: 'اشتريت كمية باقي الأسبوع', buyWkDone: function (n) { return n + ': اتعلّم عليه لباقي الأسبوع.'; },
      buyWkUndo: function (n) { return n + ': اتشالت العلامة من باقي الأسبوع.'; },
      buyBy: function (time, day) { return 'آخر معاد للطلب: ' + time + ' ' + day; }, buyByNow: 'اطلب دلوقتي',
      buyDayToday: 'النهارده', buyDayTonight: 'النهارده', buyDayTomorrow: 'بكرة', buyDayOn: function (w) { return 'يوم ' + w; },
      buyFrz: 'لازم يبات في الفريزر: الخطة بتطبخه وهو مجمد.',
      buyCut: function (list, place) { return 'أول ما توصل: قطّعها ' + list + '، كل حتة في كيس لوحدها، في ' + place + '.'; },
      buyCutMix: function (all, fr, fz) { return 'أول ما توصل: قطّعها ' + all + '، كل حتة في كيس لوحدها. في التلاجة: ' + fr + '. في الفريزر: ' + fz + '.'; },
      buyBag1: function (place) { return 'أول ما توصل: حطها في كيس، في ' + place + '.'; },
      buyFishBag: 'أول ما يوصل: في كيس لوحده، في الفريزر.',
      buyShr: function (g) { return 'أول ما يوصل: قسّمه على أكياس ' + g + ' جرام، في الفريزر.'; },
      buyMol: 'أول ما توصل: في الفريزر على طول.', buyBrd: 'أول ما يوصل: في كيس، في الفريزر.',
      fridge: 'التلاجة', freezer: 'الفريزر',
      buyBanH: 'مشتريات', buyBanNow: function (names) { return 'اطلب دلوقتي: ' + names + '.'; },
      buyBanSoon: function (n, by) { return arN(n, 'حاجة واحدة', 'حاجتين', 'حاجات', 'حاجة') + ' لازم تتشرى لباقي النهارده ولبكرة. ' + by + '.'; },
      buyOpen: 'افتح اللستة', buyMore: function (n) { return '+' + n + ' كمان'; },
      buyChip: function (n) { return 'ناقص ' + n; }, buyCard: function (names, by) { return 'لسه ما اتشراش: ' + names + '. ' + by + '.'; },
      buyOnceH: 'قبل اليوم 1: اشتري دول مرة واحدة',
      buyShopCard: 'انت بتشتري يوم بيوم، فمفيش مشتريات كبيرة النهارده. راجع حاجات المطبخ الأساسية واشتري اللي قرّب يخلص: الرز هيتطبخ النهارده.',
      buyRiceT: 'اطبخ رز الأسبوع الجاي', buyRiceT0: 'اطبخ الرز', buyRiceN: 'حوالي 5 دقايق شغل',
      buyStart: 'اشتري حاجات المطبخ الأساسية النهارده. الأكل بييجي يوم بيوم: اللستة بتقولك تطلب إيه وإمتى.',
      buyOpenList: 'افتح لستة المشتريات',
      aboutMin: function (m) { return 'حوالي ' + m + ' دقيقة'; },
      notStarted: function (d1) { return 'خطتك بتبدأ يوم ' + d1 + '. جهّز نفسك من «ابدأ من هنا».'; },
      groc: 'المشتريات', grocFor: function (d) { return 'مشتريات يوم ' + d + '.'; },
      grocFirst: function (d) { return 'أول أسبوع ليك. اشتري كل ده يوم ' + d + '، اليوم اللي قبل اليوم 1.'; },
      bought: function (a, b) { return 'اشتريت ' + a + ' من ' + b; },
      clearAll: 'شيل كل العلامات', clearConfirm: 'دوس تاني عشان تشيلها كلها',
      waiting: 'بيحمّل العلامات بتاعتك…',
      outReplaces: 'بدل',
      startTitle: 'قبل اليوم 1',
      startBanner: function (d1, sat) { return 'اليوم 1 هو <b>' + d1 + '</b>. اعمل كل ده يوم <b>' + sat + '</b>، اليوم اللي قبله.'; },
      openList: 'افتح لستة أول أسبوع', moveDay1: 'غيّر اليوم 1', earlier: 'أسبوع بدري', later: 'أسبوع متأخر',
      welcomeTitle: 'أهلًا بيك في خطتك', ok: 'تمام',
      day1Is: function (rel, date) { return 'اليوم 1 ' + (date ? rel + '، ' + date : 'يوم ' + rel) + '. لحد ساعتها، في «ابدأ من هنا» هتلاقي لستة أول أسبوع والتحضير.'; },
      day1Today: function (date) { return 'اليوم 1 النهارده، ' + date + '.'; }, already: 'أنا بدأت خلاص',
      day1Set: function (d) { return 'اليوم 1: ' + d + '. تقدر تغيّره في أي وقت من الإعدادات.'; },
      whichWeek: 'انت في الأسبوع الكام من الخطة؟', weekStarted: function (n, d) { return 'الأسبوع ' + n + ' بدأ يوم ' + d + '.'; },
      done2: 'تمام', freshInfo: function (d1, sat) { return 'اليوم 1 هيبقى يوم ' + d1 + '. في «ابدأ من هنا» هتلاقي لستة مشتريات أول أسبوع وتحضير يوم ' + sat + '.'; },
      showMe: 'وريني', back: 'رجوع',
      planWeek: 'أسبوع الخطة', weekInfo: function (d) { return 'اليوم 1 في الأسبوع 1 كان يوم ' + d + '.'; }, notSet: 'لسه متحددش',
      day1: 'اليوم 1', setWeek: 'حدده',
      restart: 'تجهيزات أول أسبوع', restartSub: 'بترجّع لستة مشتريات أول أسبوع وتحضير يوم السبت.', restartBtn: 'اعرضها تاني', restartConfirm: 'دوس تاني للتأكيد',
      clearWeek: 'علامات المشتريات', clearWeekSub: 'بتشيل كل العلامات من لستة الأسبوع ده.', clearWeekBtn: 'امسح علامات الأسبوع ده',
      syncDb: 'متسجلة على حسابك في Claude، فالموبايل واللابتوب هيعرضوا نفس العلامات والأسبوع والتبديلات والبدائل.',
      syncLocal: 'متسجلة على المتصفح ده بس.', syncPending: 'بيتصل بحسابك…',
      sv: { saved: 'متسجل', saving: 'بيتسجل…', pending: 'بيتصل…', slow: 'لسه مااتصلش', retry: 'لسه ماتسجلش', local: 'على الجهاز ده بس', none: 'مش بيتسجل' },
      svAria: function (s) { return 'تقدّمك: ' + s + '. افتح التفاصيل.'; },
      svH: 'تقدّمك',
      svT: {
        saved: function (tm) { return 'متسجل على حسابك في Claude' + (tm ? ' الساعة ' + tm : '') + '. الموبايل واللابتوب بيعرضوا نفس العلامات والأوزان والتمرين والتبديلات والبدائل.'; },
        saving: function () { return 'بيتسجل على حسابك في Claude…'; },
        pending: function () { return 'مستني حسابك في Claude يرد. لحد ما يرد، تغييراتك محفوظة على الجهاز ده.'; },
        slow: function () { return 'حسابك في Claude لسه مارداش. تغييراتك محفوظة على الجهاز ده دلوقتي، وهتروح لحسابك أول ما يرد.'; },
        retry: function () { return 'آخر تغييراتك لسه ماوصلتش لحسابك في Claude. هي على الجهاز ده، والصفحة بتحاول تاني.'; },
        local: function () { return 'الصفحة دي مش متوصلة بحسابك في Claude هنا، فالجهاز ده بس اللي شايل تقدّمك، ولو التطبيق أو المتصفح مسح بياناته هيروح. افتح الخطة من حسابك في Claude (claude.ai وإنت مسجل دخول، أو تطبيق Claude) وهتتسجل هناك.'; },
        none: function () { return 'التطبيق أو المتصفح ده مش بيسيب الصفحة تحفظ أي حاجة، فأي علامة بتعملها بتروح أول ما تقفل. افتح الخطة من حسابك في Claude (claude.ai وإنت مسجل دخول، أو تطبيق Claude) وهتتسجل هناك.'; }
      },
      svWhy: function (acct, dev) { return 'تفاصيل: الحساب ' + acct + ' · الجهاز ده ' + (dev ? 'بيحفظ' : 'مش بيحفظ'); },
      svAcct: { connected: 'متوصل', none: 'مش موجود في الصفحة دي', nodb: 'مش متاح هنا', nouser: 'مش مسجل دخول', noid: 'مش مسجل دخول', waiting: 'لسه مارداش', off: 'مقفول', error: 'فيه خطأ' },
      riskH: { slow: 'لسه مش واصل لحسابك', retry: 'آخر تغييراتك ماوصلتش لحسابك', local: 'متسجل على الجهاز ده بس', none: 'الصفحة دي مش بتقدر تحفظ هنا' , fresh: 'تقدّمك مش في الصفحة دي' },
      riskP: {
        slow: 'تغييراتك محفوظة على الجهاز ده دلوقتي، وهتروح لحسابك أول ما يرد. لو الرسالة دي فضلت، خد نسخة احتياطية.',
        retry: 'هي على الجهاز ده، والصفحة بتحاول تاني. سيبها مفتوحة شوية؛ ولو الرسالة دي فضلت، خد نسخة احتياطية.',
        local: 'الصفحة دي مش متوصلة بحسابك في Claude هنا. لو التطبيق أو المتصفح مسح بياناته، تقدّمك هيروح معاها. افتح الخطة من حسابك في Claude (claude.ai وإنت مسجل دخول، أو تطبيق Claude) وهتتسجل هناك. ولحد ساعتها، خد نسخة احتياطية كل شوية.',
        none: 'التطبيق أو المتصفح ده مش بيسيب الصفحة تحفظ أي حاجة: أي علامة بتروح أول ما تقفل. افتح الخطة من حسابك في Claude (claude.ai وإنت مسجل دخول، أو تطبيق Claude). وقبل ما تقفل دي، خد نسخة احتياطية.',
        fresh: 'الوزن والعلامات والتبديلات بتاعتك محفوظة في حسابك على Claude، والصفحة مش واصلة له هنا: المتصفح ده مش مسجل دخول على Claude، أو بتاع حد تاني. اللي قدامك نسخة جديدة. افتح الخطة من تطبيق Claude، أو سجل دخول على claude.ai في المتصفح ده بحسابك، وكل حاجة هترجع. ونسخة احتياطية من الإعدادات بتنفع كمان.'
      },
      riskHide: 'اخفيها النهارده',
      bkH: 'نسخة احتياطية', bkSub: 'كود واحد فيه كل حاجة: العلامات والأوزان وأيام التمرين والتبديلات والبدائل. الزقه في شات واتساب مع نفسك؛ والزقه هنا تاني عشان يرجع كله.',
      bkCopy: 'انسخ نسخة احتياطية', bkCopied: 'النسخة الاحتياطية اتنسخت. الزقها في شات واتساب مع نفسك.',
      bkManual: 'النسخ ماشتغلش هنا. دوس مطوّل على الكود، اختار الكل، وانسخه.',
      bkInH: 'رجّع من نسخة احتياطية', bkInSub: 'الزق كود النسخة (بيبدأ بـ SEIFCUT1:). التبديلات والبدائل اللي فيه هي اللي هتمشي؛ والعلامات والأوزان وأيام التمرين اللي في الاتنين هتفضل.',
      bkInPh: 'الزق كود النسخة الاحتياطية هنا', bkRestore: 'رجّعها', bkBad: 'ده مش كود نسخة احتياطية من الصفحة دي. الزقه كله، من أول SEIFCUT1:',
      bkDone: function (w, e) { return 'رجعت: ' + w + ' وزن و' + e + ' يوم تمرين.'; },
      dec: 'أسبوع أقل', inc: 'أسبوع زيادة',
      slot: { B: 'فطار', L: 'غدا', D: 'عشا', S: 'تصبيرة', O: 'عشا' },
      slotDay: function (slot, d) { return T.ar.slot[slot] + ' ' + T.ar.wkLong[d]; },
      swapBtn: 'بدّله بيوم تاني',
      swapTitle: function (slot, d) { return 'بدّل ' + T.ar.slot[slot] + ' ' + T.ar.wkLong[d]; },
      swapWith: 'بدّله بـ',
      backTag: 'بيرجّعه مكانه',
      noPartner: 'مفيش يوم تاني ينفع تبدّل بيه.',
      passedNext: function (slot) { return T.ar.slot[slot] + ' النهارده عدّى، فالتبديل ده للأسبوع الجاي.'; },
      howLong: 'لمدة قد إيه؟',
      onlyOn: function (a, b) { return 'يوم ' + a + ' ويوم ' + b + ' بس'; },
      everyFrom: function (dt) { return 'كل أسبوع، من يوم ' + dt; },
      notThisWeek: function (slot, d) { return T.ar.slot[slot] + ' ' + T.ar.wkLong[d] + ' عدّى خلاص الأسبوع ده، فده للأسبوع الجاي.'; },
      movedFrom: function (d) { return 'متنقل من ' + T.ar.wkLong[d]; },
      updatedChip: 'اتعدّل',
      swapped: 'اتبدّل.',
      alsoUpdated: function (list) { return 'واتظبط معاه كمان: ' + list + '.'; },
      nothingElse: 'مفيش حاجة تانية في الخطة احتاجت تتغير.',
      doNow: 'اعمل ده دلوقتي', gotIt: 'تمام',
      altBtn: 'وجبة تانية', altChange: 'اختار وجبة تانية',
      altTitle: function (slot, d) { return T.ar.slot[slot] + ' تاني يوم ' + T.ar.wkLong[d]; },
      altLedePast: 'أي حاجة كانت فيها أكتر أو أقل من وجبة الخطة بتتعوّض في الوجبات اللي لسه جاية، في نفس الأسبوع أو الأسبوع الجاي. والوجبات اللي أكلتها بعدها بتفضل زي ما هي.',
      altLede: 'المرة دي بس. أي حاجة فيها أكتر أو أقل من وجبة الخطة بتتعوّض في باقي أكلك، بعدها في نفس الأسبوع أو الأسبوع الجاي. واللي محتاجه ومش في لستة المشتريات موجود في صفحة المشتريات.',
      altHeld: function (list) { return 'مش متاحة الأسبوع ده، عشان الأسبوع مياخدش منها أكتر من اللازم: ' + list.join('؛ ') + '. لو عايزها النهارده برضه، بدّل الأيام بدالها.'; },
      altWhy: function (n, cap) { return n === 'fish' ? 'الأسبوع ده فيه ' + cap + ' وجبات سمك، قد اللي الخطة بتديه في الأسبوع' : n === 'tun' ? 'فيه ' + cap + ' علب تونة الأسبوع ده' : 'اللحمة الحمرا اتاكلت ' + (cap === 2 ? 'مرتين' : cap + ' مرات') + ' الأسبوع ده'; },
      altBuyH: 'للوجبات التانية اللي اخترتها', altBuyTo: 'اشتري كمان:', altBuyNo: 'مش محتاج تشتري ليها، ده كان لوجبة الخطة:',
      altPlan: 'وجبة الخطة',
      altNeeds: function (list) { return 'مش في لستة المشتريات: ' + list + '.'; },
      altNeedsH: 'مش في لستة المشتريات',
      altAllIn: 'كل حاجة ليها موجودة في لستة المشتريات.',
      altChip: 'وجبة تانية',
      altH: 'وجبة تانية، المرة دي بس',
      altWas: function (title) { return 'مكان وجبة الخطة: ' + title + '.'; },
      altKeep: 'وهي في صفحة المشتريات كمان، مع اللي كان لوجبة الخطة ومش محتاجه للوجبة دي.',
      altMade: 'الفرق بيتعوّض في باقي أكلك، بعدها في نفس الأسبوع أو الأسبوع الجاي.',
      altBack: 'رجّع وجبة الخطة',
      altDone: function (slot, d, title) { return T.ar.slot[slot] + ' ' + T.ar.wkLong[d] + ': ' + title + '، المرة دي بس.'; },
      altUndone: function (slot, d) { return T.ar.slot[slot] + ' ' + T.ar.wkLong[d] + ' رجع وجبة الخطة.'; },
      becauseAlt: function (slot, d) { return T.ar.slot[slot] + ' تاني يوم ' + T.ar.wkLong[d]; },
      altKcal: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' سعر عن وجبة الخطة'; },
      garN: function (n) { return n === 1 ? 'فص واحد' : n + ' فص'; },
      repAria: function (n) { return 'بدّل ' + n; },
      repTitle: function (n) { return 'بدل ' + n; },
      repTitleMany: 'بدّل مكوّن',
      planChoice: 'اللي في الخطة',
      nowTag: 'دلوقتي',
      scopeMeal: 'الوجبة دي بس', scopeWeek: 'الأسبوع ده', scopeAll: 'كل أسبوع', fromNowOn: 'من هنا ورايح',
      scopeOnlyNote: 'باقي الأكل ولستة المشتريات بيفضلوا زي ما هما.', scopeWeekNote: 'كل الأكل، ولستة المشتريات',
      scopeShop: 'المرة دي بس', mealsOf: function (r) { return 'لأكل ' + r; },
      scopeLine: function (a) { return 'ليوم ' + a.join(' و') + ' بس'; },
      pickFirst: 'اختار واحدة من فوق الأول.',
      insteadOf: function (n) { return 'بدل ' + n; },
      replacedH: 'اتبدّل هنا',
      kcalDelta: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' سعر'; },
      amtHere: function (a, b) { return a + ' جرام هتبقى ' + b + ' جرام في الوجبة دي'; },
      useHere: function (a) { return 'الوجبة دي: ' + a; }, weekNeed: function (a) { return 'لستة الأسبوع: ' + a; }, restNeed: function (a) { return 'باقي الأسبوع: ' + a; },
      partHere: function (a) { return a + '، نصها ليك'; }, plusHere: function (g) { return ' · لحمة حمرا ' + g + ' جرام'; },
      scopeOne: 'اللحمة الحمرا بتتختار لوجبة واحدة في المرة: وجبتين لحمة حمرا في الأسبوع كفاية.',
      kcalHere: function (n) { return (n > 0 ? '+' : '−') + Math.abs(n) + ' سعر في الوجبة دي'; },
      repHint: 'ملقتش حاجة؟ دوس على الأسهم اللي جنبها واختار اللي جبته بدالها، والكميات في الخطة هتتظبط عليها.',
      repDone: function (what, scope, n) { return what + ' · ' + scope + '.' + (n ? ' اتعدّلت في ' + arN(n, 'مكان واحد', 'مكانين', 'أماكن', 'مكان') + '.' : ''); },
      listNow: function (rng) { return 'اختار واحد وهيتطبّق على طول: في كل أكل ' + rng + '، وفي لستتين المشتريات.'; },
      repList: function (what, rng, n) { return what + ' في كل أكل ' + rng + '، وفي اللستات.' + (n ? ' اتعدّلت في ' + arN(n, 'مكان واحد', 'مكانين', 'أماكن', 'مكان') + '.' : ''); },
      repEvery: 'كل أسبوع', repEveryDone: function (what, n) { return what + ' كل أسبوع من هنا ورايح.' + (n ? ' اتعدّلت في ' + arN(n, 'مكان واحد', 'مكانين', 'أماكن', 'مكان') + '.' : ''); },
      mkChip: 'متعدّل',
      mkHead: 'اتعدّل عشان يعوّض البدايل',
      mkBecause: function (list) { return 'بسبب: ' + list + '.'; },
      mkSheet: 'اختار أي واحد. أي حاجة فيه أقل (بروتين، فيتامينات، معادن) بتتعوّض في باقي أكل البيت في نفس الأسبوع. ولو ده محتاج أكل زيادة شوية (بيضة، علبة تونة)، الاختيار بيقولك بيزوّد كام سعر.',
      mkKcal: function (n) { return 'بيتعوّض في باقي الأكل: حوالي +' + n + ' سعر في اليوم'; },
      mkShort: function (list) { return 'مش هيتعوّض كله من باقي الأكل: ' + list + '.'; },
      mkNext: 'الباقي هيتعوّض الأسبوع الجاي.',
      mkO3: 'الأوميجا 3 موجودة بس في السمك الدهني (السردين أو الماكريل)، فمفيش أكل تاني يعوّضها. مرة كل فترة مفيش مشكلة؛ بس مش كل أسبوع.',
      nut: { prot: 'البروتين', fat: 'الدهون', fib: 'الألياف', ca: 'الكالسيوم', mg: 'الماغنيسيوم', k: 'البوتاسيوم', fe: 'الحديد', zn: 'الزنك', vc: 'فيتامين سي', ve: 'فيتامين إي', va: 'فيتامين أ', fol: 'الفولات', b12: 'فيتامين ب12', o3: 'الأوميجا 3',
        b1: 'فيتامين ب1', b2: 'فيتامين ب2', b3: 'فيتامين ب3', b6: 'فيتامين ب6', se: 'السيلينيوم', vk: 'فيتامين ك' },
      tickChanged: 'اتغيّر بعد ما علّمت عليه: اتأكد إن عندك الكمية دي.',
      skipAria: function (n) { return 'ماكانش عندي ' + n; },
      unskipAria: function (n) { return 'طلع عندي ' + n; },
      skipRow: 'ماكانش عندك',
      skipH: 'ماكانش عندك هنا',
      skipWhy: 'اللي كان هيديهولك بيتعوّض في الأكل اللي بعده.',
      skipDone: function (n, k) { return n + ': اتعلّم إنه ماكانش عندك.' + (k ? ' واتعوّض في ' + arN(k, 'مكان واحد', 'مكانين', 'أماكن', 'مكان') + '.' : ''); },
      skipUndone: function (n) { return n + ': رجع في الأكل.'; },
      nbAria: function (n) { return 'مش هشتري ' + n + ' الأسبوع ده'; },
      nbRow: 'مش هتشتريه الأسبوع ده', nbRowCard: 'ماتشتراش الأسبوع ده', nbBack: 'لقيته في الآخر',
      nbPart: function (n) { return 'من غير ' + n; },
      nbTitle: function (n) { return 'مش هتشتري ' + n + ' الأسبوع ده؟'; },
      nbOff: function (list) { return 'هيتشال من ' + list + '، ومن لستة المشتريات.'; }, nbOffNone: 'مفيش أكل فاضل الأسبوع ده فيه.',
      nbOk: function (n) { return n ? 'باقي أكل الأسبوع بيعوّضه: ' + arN(n, 'وجبة واحدة بتتغيّر', 'وجبتين بيتغيّروا', 'وجبات بتتغيّر', 'وجبة بتتغيّر') + '، وكل كارت بيقول إزاي.' : 'مفيش حاجة تانية محتاجة تتغيّر عشانه.'; },
      nbNext: function (list) { return 'الأسبوع ده مش هيقدر يعوّضه كله (' + list + ')، فالأسبوع الجاي بيعوّض الباقي.'; },
      nbShort: function (list) { return 'مش كله هيتعوّض: الأسبوع هيخلص ناقص شوية ' + list + '. لأسبوع واحد ده مش بيضر. ولو تقدر تجيب بديل، بيحافظ على أكتر منه.'; },
      nbKcal: function (n) { return 'الأسبوع هيخلص أقل من الخطة بحوالي ' + n + ' سعر في اليوم: عجز أكبر شوية، ومش محتاج تعوّضه بتمرين.'; },
      nbDo: 'مش هشتريه', nbRep: 'اختار بديل بدل كده', nbCancel: 'خليه',
      nbDone: function (n) { return n + ': اتشال من باقي الأسبوع.'; }, nbUndone: function (n) { return n + ': رجع في باقي الأسبوع.'; },
      becauseDrop: function (n) { return 'إنك مش هتشتري ' + n + ' الأسبوع ده'; },
      mkMore: function (n) { return 'واتعوّض في ' + arN(n, 'مكان واحد', 'مكانين', 'أماكن', 'مكان') + '.'; },
      cancH: 'اتلغى، ولسه فيه وقت', cancLede: 'طلع عندك في الآخر، أو جبته في الآخر؟ دوس عليه طول ما لسه فيه وقت؛ بعد كده بيتشال من اللستة دي وباقي الأسبوع بيعوّضه.',
      cancSkip: function (meal, until) { return meal + ': لسه تقدر تاكله لحد ' + until; },
      cancNb: function (last) { return 'مش هتشتريه الأسبوع ده: لو جبته، بيرجع في كل الأكل من ساعتها، وآخر وجبة فيه ' + last; },
      cancHad: 'أكلته بعدين', cancGot: 'لقيته في الآخر', skipHad: 'أكلته بعدين',
      restH: 'باقي الأسبوع ده', restLede: function (from, below) { return 'غيّرت لشرا كله مرة واحدة يوم ' + from + ': ده اللي باقي الأسبوع لسه محتاجه، من غير اللي عندك من الأيام اللي فاتت. ' + (below ? 'ولستة الأسبوع الجاي تحته.' : 'ولستة الأسبوع الجاي بتظهر هنا يوم السبت، يوم المشتريات.'); },
      restLeft: function (a) { return 'لسه عندك ' + a + ' من الأيام اللي فاتت'; }, restNone: 'مفيش حاجة فاضلة تتشترى للأسبوع ده.', restAll: 'اشتريتهم كلهم',
      becauseSkip: function (n, day) { return 'مفيش ' + n + ' يوم ' + day; },
      kind: { egg: 'البيض', ful: 'الفول', soup: 'شوربة العدس', oni: 'البصل', lem: 'اللمون', gar: 'التوم', salad: 'السلطة',
        'x-tom': 'الطماطماية الزيادة', 'x-yog': 'الزبادي الزيادة', 'x-alm': 'اللوز', 'x-ora': 'الفاكهة الزيادة' },
      mkSpill: 'الأكل الباقي في الأسبوع ده مش هيكفي يعوّضه كله، فالأسبوع الجاي هيعوّض الباقي.',
      mkHoldOn: 'عوّضه كله الأسبوع ده بدل كده',
      mkHeld: 'اتعوّض جوه الأسبوع ده، بتغييرات أكبر في الأكل الباقي.',
      mkHoldOff: 'خلّي الأسبوع الجاي يشيل معاه',
      mkHoldDone: 'اتعوّض جوه الأسبوع ده.', mkHoldUndone: 'الأسبوع الجاي بيشيل معاه تاني.',
      changesH: 'التبديلات والبدائل',
      permSwaps: 'تبديلات كل أسبوع', noneSwaps: 'مفيش: كل وجبة في يومها الأصلي.',
      resetPerm: 'رجّع الأيام زي الأصل', confirm: 'دوس تاني للتأكيد',
      permSubs: 'بدائل كل أسبوع', noneSubs: 'مفيش.',
      undo: 'رجّعها', everyUndone: 'اتلغى: كل حاجة رجعت زي ما كانت.',
      oneOff: 'بدائل لمرة واحدة', oneOffN: function (n) { return 'فيه ' + n + ' شغالين دلوقتي'; }, clearOneOff: 'رجّعهم كلهم',
      backUsual: 'رجعت الأيام زي الأصل.',
      kg: 'كيلو', wkMin: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
      wtTitle: 'الوزن', wtSub: 'وزن يوم الحد، بالكيلو',
      wtEmpty: 'لسه مفيش أوزان. يوم الحد الصبح، بعد الحمام وقبل ما تاكل أو تشرب، اطلع على الميزان واكتب الرقم هنا. الصفحة هتوريك بتنزل بسرعة قد إيه وتقولك لما تعدّي خط.',
      wtDate: 'اليوم', wtKg: 'الوزن بالكيلو', wtToday: 'وزن النهارده بالكيلو', wtThatDay: 'الوزن اليوم ده بالكيلو', wtSave: 'سجّل', seeChart: 'شوف الرسم',
      wtSaved: function (kg, date) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '.'; },
      wtWhen: 'إمتى', wtAm: 'الصبح بعد الحمام', wtPm: 'متأخر في اليوم', wtAmS: 'الصبح', wtPmS: 'متأخر', wtPmD: 'متأخر في اليوم',
      wtPmHint: function (g) { return g ? 'متأخر في اليوم الميزان بيقرا أعلى شوية (أكل اليوم وشربه). على حسب أوزانك انت، الفرق ده حوالي ' + g + ' دلوقتي، فالوزن ده بيتحسب أقل بـ' + g + '. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.' : 'على حسب أوزانك انت لحد دلوقتي، الوزن متأخر في اليوم مش أعلى من أوزان الصبح، فبيتحسب زي ما هو. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.'; },
      wtSavedPm: function (kg, date, adj) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '، متأخر في اليوم.' + (adj ? ' بيتحسب ' + adj + ' كيلو.' : ''); },
      wtMarked: function (pm, date, adj) { return pm ? date + ': متأخر في اليوم' + (adj ? '، فبيتحسب ' + adj + ' كيلو.' : '.') : date + ': الصبح.'; },
      wtLate: function (raw) { return 'متأخر في اليوم: ' + raw + ' على الميزان'; },
      wtScale: function (raw) { return raw + ' على الميزان'; },
      wtWhenAria: function (d, pm) { return d + ': ' + (pm ? 'متأخر في اليوم' : 'الصبح') + '. دوس عشان تغيّره.'; },
      chkPm: function (g) { return 'الوزن ده كان متأخر في اليوم' + (g ? '، فبيتحسب أقل بحوالي ' + g : '') + '. اتوزن بكرة الصبح بعد الحمام واكتبه في التقدّم: وزن بكرة هو اللي هيتحسب للأسبوع ده.'; },
      wtBad: 'اكتب وزنك بالكيلو، مثلًا 104.6.', wtBadDate: 'اختار اليوم اللي اتوزنت فيه. مينفعش يكون في المستقبل.',
      wtNow: 'دلوقتي', wtLost: 'نزلت لحد دلوقتي', wtGained: 'زدت لحد دلوقتي', wtSince: function (d) { return 'من ' + d; },
      wtPace: function (w) { return 'آخر ' + w + ' أسابيع'; }, perWeekLost: 'نزول في الأسبوع', perWeekGained: 'زيادة في الأسبوع', wtPaceNeed: 'هيظهر مع رابع وزن يوم حد',
      wtExpect: function (x) { return 'الخطة متوقعة ' + x; },
      wtNext: function (line, left) { return 'الخط الجاي: ' + line + ' كيلو، فاضل ' + left + ' كيلو.'; },
      wtAll: 'كل الأوزان', colDate: 'اليوم', colKg: 'كيلو', colChg: 'الفرق', del: 'امسح',
      delAria: function (d) { return 'امسح وزن يوم ' + d; },
      lineLbl: function (l) { return 'خط ' + l + ' كيلو'; },
      tipChange: function (x) { return x + ' كيلو عن اللي قبله'; },
      chartAria: function (a, b, w1, w2) { return 'الوزن من ' + a + ' لـ' + b + ': من ' + w1 + ' كيلو لـ' + w2 + ' كيلو. كل الأرقام موجودة في لستة الأوزان تحت.'; },
      noteH: 'من الأوزان بتاعتك',
      crossedPre: function (w) { return 'عدّيت ' + w + ' كيلو.'; },
      stallWhy: function (lost, w) { return (lost > 0 ? 'نزلت ' + lost.toFixed(1) + ' كيلو بس' : lost < 0 ? 'زدت ' + lost.toFixed(1).slice(1) + ' كيلو' : 'مفيش تغيير') + ' في آخر ' + w + ' أسابيع'; },
      weighWeek: function (n, why) { return 'أسبوع الوزن بالجرام، اليوم ' + n + ' من 7: اوزن كل مكون بالجرام النهارده. وزنك واقف: ' + why + '.'; },
      weighCardWeek: function (n) { return 'أسبوع الوزن بالجرام، اليوم ' + n + ' من 7: اوزن كل مكون هنا بالجرام.'; },
      weighCardDay: function (l) { return 'عدّيت ' + l + ' كيلو: النهارده توزن كل مكون بالجرام.'; }, weighChip: 'اوزن بالجرام',
      chkEarly: 'الصفحة بتبدأ تقارن من رابع وزن يوم حد. مفيش حاجة تحسبها ولا حاجة تتغير.',
      chkOk: function (lost, w, pw) { return 'اتقارن بوزن الحد اللي من ' + w + ' أسابيع: نزلت ' + lost + ' كيلو، يعني ' + pw + ' كيلو في الأسبوع. مفيش حاجة تتغير.'; },
      chkStall: function (why) { return 'اتقارن: ' + why + '. وزنك واقف، فده أسبوع وزن بالجرام. الصفحة هتفكّرك في كل أكلة لمدة 7 أيام.'; },
      chkStall2: 'اتقارن: لسه واقف. اعمل اللي مكتوب في الملحوظة اللي فوق في الخطة.',
      plat2: 'لسه واقف بعد أسبوع من وزن كل حاجة. من النهارده اركب العجلة على تقل أعلى درجة طول الركوبة، ما عدا البداية الهادية والآخر الهادي. لو انت على أعلى تقل أصلًا: بدّل أسرع. العجلة متزيدش عن 60 دقيقة أبدًا.',
      exSecT: 'التمارين والأكل', exSub: 'دوس على المربع عشان تعلّم عليه: التمرين خلص، اتعمل جزء منه، أو معملتوش، والأكل وجبة وجبة. أيام برة الخطة عليها –.',
      exDoneT: 'خلص', exNoBtn: 'معملتوش', exNoT: 'متعملش',
      dietRow: 'الأكل', logH: 'النهارده مشي إزاي', logHDay: 'اليوم ده مشي إزاي',
      dietNo: 'ممشيتش على الأكل كويس', exNoAll: 'من غير تمرين', exNoBike: 'من غير عجلة', exNoStr: 'من غير تمارين قوة',
      dietNoToast: 'اتسجل: الأكل ممشيش كويس. صفحة التقدم بتبيّنه جنب الوزن، فأسبوع وحش مايتحسبش على الخطة.',
      dietBackToast: 'الأكل ماشي زي الخطة.', exNoToast: 'اتسجل إنه متعملش. صفحة التقدم بتبيّنه جنب الوزن.', exClearToast: 'اتمسح.',
      dietAria: function (date, st) { return 'الأكل، ' + date + ': ' + (st === 'part' ? 'ممشيش كويس' : st === 'off' ? 'برة الخطة' : 'ماشي زي الخطة'); },
      lgOff: 'برة الخطة', lgPart: 'الأكل ممشيش كويس', lgMiss: 'تمرين متعملش',
      since: function (parts) { return 'قبله: ' + parts.join(' · '); },
      nOff: function (n) { return arN(n, 'يوم برة الخطة', 'يومين برة الخطة', 'أيام برة الخطة', 'يوم برة الخطة'); },
      nPart: function (n) { return arN(n, 'يوم الأكل ممشيش فيه كويس', 'يومين الأكل ممشيش فيهم كويس', 'أيام الأكل ممشيش فيها كويس', 'يوم الأكل ممشيش فيه كويس'); },
      nMiss: function (n) { return arN(n, 'تمرين متعملش', 'تمرينين متعملوش', 'تمارين متعملتش', 'تمرين متعملش'); },
      nMealOff: function (n) { return arN(n, 'وجبة ممشيتش عليها', 'وجبتين ممشيتش عليهم', 'وجبات ممشيتش عليها', 'وجبة ممشيتش عليها'); },
      nMealPart: function (n) { return arN(n, 'وجبة نص نص', 'وجبتين نص نص', 'وجبات نص نص', 'وجبة نص نص'); },
      prevMealH: function (date, yest, title) { return (yest ? 'امبارح، ' : '') + date + (title ? ' (' + title + ')' : '') + ': مشيت إزاي'; }, nextWkChip: 'الأسبوع الجاي',
      mealH: 'الوجبة دي مشيت إزاي', mealPart: 'مشيت عليها نص نص', mealOff: 'ممشيتش عليها', mealPartT: 'نص نص', mealOffT: 'ممشيتش عليها',
      dpGo: 'سبت حاجة من وجبة، أو أكلت وجبة تانية؟ افتح اليوم وغيّرها في الكارت بتاعها؛ والوجبات اللي لسه جاية بتعوّض الفرق.',
      mealHint: 'نص نص: كلتها بأكل تاني مش من بدايلها. ممشيتش عليها: كلت حاجة تانية خالص.',
      logMealHint: 'وجبة واحدة بس اللي باظت؟ علّمها في الكارت بتاعها.',
      logMeals: function (off, part) { return 'متعلّم في الكروت: ' + [off ? T.ar.nMealOff(off) : '', part ? T.ar.nMealPart(part) : ''].filter(Boolean).join('، ') + '.'; },
      dietAriaM: function (date, off, part) { return 'الأكل، ' + date + ': ' + [off ? T.ar.nMealOff(off) : '', part ? T.ar.nMealPart(part) : ''].filter(Boolean).join('، '); },
      mealPartToast: 'اتعلّمت: الوجبة دي نص نص.', mealOffToast: 'اتعلّمت: ممشيتش على الوجبة دي.', mealClearToast: 'العلامة اتشالت.',
      stick: function (from, parts) { return parts.length ? 'من ' + from + ': ' + parts.join('، ') + '. الأيام المتعلّمة في الرسم هي دي.' : 'من ' + from + ': كل يوم على الخطة ومفيش تمرين متعلّم إنه فات.'; },
      exBike: 'العجلة', exStr: 'القوة', exThis: 'الأسبوع ده', exLast: 'الأسبوع اللي فات', exEarlier: 'الأسابيع اللي قبل كده',
      exMark: 'علّم إنه خلص', exDoneToday: 'خلصته النهارده', exOffDay: 'برة الخطة: من غير تمرين اليوم ده',
      exOffCard: 'انت مش ماشي على الخطة النهارده، فمفيش عجلة ولا تمارين قوة. ولو اتحركت، المشي بيتحسب.',
      watch: 'شوف فيديو للتمرين', watchOf: function (n) { return 'فيديو: ' + n; },
      exSwapAria: function (n) { return 'تمارين تانية بدل ' + n; }, exTitle: function (n) { return 'بدل: ' + n; },
      exPlan: 'بتاع الخطة.', exNote: 'اللي تختاره هيتعمل في كل يوم تمارين قوة من دلوقتي، لحد ما تغيّره من هنا.',
      exDone: function (n) { return n + ' في كل يوم تمارين قوة من دلوقتي.'; }, exBack: function (n) { return 'رجعت لـ' + n + ' بتاع الخطة.'; },
      exSwapsH: 'تمارين متبدّلة', exProg: ' التمارين اللي بدّلتها: خطوة كل واحد فيهم بتقول إزاي تصعّبه.',
      exNeed: { chair: 'كرسي تقيل وثابت', counter: 'رخامة المطبخ', rug: 'سجادة أو مرتبة رياضة', wall: 'حيطة فاضية', stair: 'السلم', bag: 'شنطة ضهر فيها كام كتاب', sofa: 'كنبة مش بتتزق' },
      exCount: function (b, s) { return 'العجلة ' + b + ' من 7 · القوة ' + s + ' من 3'; },
      exAria: function (kind, date, st, why) { return kind + '، ' + date + ': ' + (st === 'done' ? 'خلص' : st === 'no' ? 'متعملش' : st === 'part' ? 'اتعمل جزء منه' + (why ? ' (' + why + ')' : '') : st === 'auto' ? 'مش متعلّم، متحسوب إنه اتعمل' : 'مش متعلّم'); },
      exPartBtn: 'عملت جزء منه', exPartT: 'اتعمل جزء منه', exWhyH: 'إيه اللي نقص',
      exWhy: { time: 'دقايق أقل', rpm: 'أبطأ من الـRPM', res: 'مقاومة أقل', rounds: 'لفات أقل', skip: 'سبت تمارين', reps: 'عدّات أقل' },
      exPartToast: 'اتسجل إنه اتعمل جزء منه. علّم إيه اللي نقص.',
      exSt: { done: 'خلص', no: 'متعملش', part: 'اتعمل جزء منه' },
      nHalf: function (n) { return arN(n, 'تمرين اتعمل جزء منه', 'تمرينين اتعمل جزء منهم', 'تمارين اتعمل جزء منها', 'تمرين اتعمل جزء منه'); },
      lgNo: 'وجبة ممشيتش عليها', lgHalf: 'تمرين اتعمل جزء منه', dayDiet: 'الأكل ممشيش كويس (اليوم كله)',
      dayListH: 'يوم بيوم', dayListN: function (n) { return arN(n, 'يوم', 'يومين', 'أيام', 'يوم'); }, tipNone: 'مفيش حاجة متعلّمة',
      openDay: 'افتح اليوم', wholeHint: 'الوجبات نفسها مش متعلّمة: افتح اليوم وعلّمها في كروتها.',
      wkEmpty: function (days) { return 'مفيش حاجة متعلّمة يوم ' + days + '، فالتمارين متحسوبة إنها اتعملت. دوس على المربع عشان تغيّر واحد؛ ومربع الأكل بيفتح وجبات اليوم ده.'; },
      exAutoNote: 'مش متعلّم، فمتحسوب إنه اتعمل.', exAutoT: 'متحسوب إنه اتعمل',
      weekOf: function (d) { return 'أسبوع ' + d; },
      thisWeekT: function (n, cal) { return 'أرقام الأسبوع ' + n + ' (أسبوع الخطة ' + cal + ')'; },
      trainRule: function (kind, per, more, next) {
        return 'الأرقام دي بتزيد أسبوع مع كل ' + per + (kind === 'b' ? ' مرات تركب فيهم العجلة' : ' مرات تعمل فيهم تمرين القوة') + ': فاضل ' + arTimes(more) + ' وتوصل لأرقام الأسبوع ' + next + '.';
      },
      trainNow: function (tr) {
        return 'أرقام الأسبوع ' + tr.tw + (tr.back ? '، رجعت ' + arWeeks(tr.back) + ' لورا بعد ' + (tr.gap < 14 ? arN(tr.gap, 'يوم', 'يومين', 'أيام', 'يوم') : arWeeks(tr.run)) + ' من غير ' + (tr.kind === 'b' ? 'عجلة' : 'تمرين قوة') : '') +
          (tr.top ? '، وده آخر مستوى.' : '. فاضل ' + arTimes(tr.more) + ' وتوصل لأرقام الأسبوع ' + (tr.tw + 1) + '.');
      },
      trainBack: function (n, gap, kind) { return 'رجعت ' + arWeeks(n) + ' لورا بعد ' + (gap < 14 ? arN(gap, 'يوم', 'يومين', 'أيام', 'يوم') : arWeeks(Math.floor(gap / 7))) + ' من غير ' + (kind === 'b' ? 'عجلة.' : 'تمرين قوة.'); },
      // (Dec 15) several days marked at once
      mmBtn: 'علّم على كذا يوم', mmTitle: 'علّم على كذا يوم مرة واحدة',
      mmLede: 'دوس على الأيام، وبعدين اختار هتعلّم إيه عليهم كلهم. أي حاجة مش هتختارها هتفضل زي ما هي.',
      mmDaysAria: 'الأيام اللي هتعلّم عليها', mmWeekAria: function (d) { return 'كل أيام أسبوع ' + d; },
      mmPicked: function (n) { return arN(n, 'يوم واحد متختار', 'يومين متختارين', 'أيام متختارة', 'يوم متختار'); }, mmUnpick: 'شيل الأيام',
      mmStrH: 'تمارين القوة', mmClr: 'من غير علامة',
      mmOnly: function (n) { return n === 0 ? 'مفيش ولا يوم فيهم فيه ده.' : 'موجود في ' + arN(n, 'يوم واحد بس منهم', 'يومين بس منهم', 'أيام بس منهم', 'يوم بس منهم') + '.'; },
      mmDietH: 'الأكل، اليوم كله', mmDietPart: 'ممشيتش عليه كويس', mmDietOk: 'مشيت عليه',
      mmDietNote: '«مشيت عليه» بيشيل كمان علامات الوجبات من الأيام دي.',
      mmMealH: 'وجبة واحدة', mmMeal: { B: 'الفطار', L: 'الغدا', S: 'التصبيرة في المكتب', D: 'العشا' },
      mmGo: function (n) { return n ? 'علّم على ' + arN(n, 'يوم واحد', 'يومين', 'أيام', 'يوم') : 'علّم على الأيام'; },
      mmNeedDays: 'اختار يوم واحد على الأقل.', mmNeedWhat: 'اختار هتعلّم إيه.',
      mmDone: function (n) { return 'اتعلّم على ' + arN(n, 'يوم واحد', 'يومين', 'أيام', 'يوم') + '.'; },
      // (Dec 15) a workout at another time of its day
      tmBtn: 'وقت تاني', tmChange: 'غيّر الوقت', tmChip: 'وقت تاني',
      tmTitle: function (kind) { return (kind === 'b' ? 'العجلة' : 'تمارين القوة') + ': في وقت تاني'; },
      tmLede: function (day) { return day + '، اليوم ده بس. الأكل زي ما هو: اللي بيتغيّر بس المواعيد حواليه.'; },
      tmOpt: { usual: 'في ميعادها العادي', wake: 'قبل الفطار', brk: 'بعد الفطار', lun: 'بعد الغدا', din: 'بعد العشا' },
      tmHint: { wake: 'اشرب كوباية مية (حوالي 250 جرام) الأول. والفطار ممكن ييجي على طول بعدها.', brk: 'بعد الفطار بساعة ونص لساعتين.', lun: 'بعد الغدا بساعة ونص لساعتين.', din: 'بعد العشا بساعة ونص لساعتين، وعلى الأقل ساعة قبل النوم.' },
      tmUsualAfter: 'على طول بعد تمارين القوة',
      tmDone: function (kind, sl, day) { return (kind === 'b' ? 'العجلة' : 'تمارين القوة') + ' اتنقلت ' + T.ar.tmOpt[sl] + '، ' + day + '. الأكل زي ما هو.'; },
      tmBack: function (kind, day) { return (kind === 'b' ? 'العجلة' : 'تمارين القوة') + ' رجعت لميعادها العادي، ' + day + '.'; },
      // (Dec 9) food eaten on top of the plan
      xtBtn: 'أكل زيادة', xtTitle: 'حاجة زيادة', xtNoName: 'أكل زيادة',
      xtLede: function (day, today) { return (today ? 'النهارده' : day) + ': أكل أو شرب مش مكتوب في أي كارت.'; },
      xtKcalL: 'سعراتها (سعر حراري)', xtNameL: 'هي إيه (لو حابب)', xtSave: 'ضيفها', xtSee: 'شوف هتغيّر إيه',
      xtHow: 'الخطوة الجاية هتوريك هتغيّر إيه في الخطة، ومفيش حاجة بتتحفظ غير لما تختار. مفيش وجبة هتتعلّم إنك ممشيتش عليها، وصفحة التقدم بتبيّنها جنب الوزن.',
      xtPvTitle: 'هتغيّر إيه', xtPvHead: 'الوجبات اللي هتتغيّر', xtPvNone: 'مفيش وجبة هتتغيّر.', xtPvNext: 'الأسبوع الجاي',
      xtPvCut: function (l) { return 'هيتلغى: ' + l; }, xtPvDay: / النهارده/g, xtOkPv: 'وكده تبقى اتعوّضت كلها.',
      // the sign stays in front of its number (as in xtKcal)
      xtDelta: function (n) { return '⁦' + (n > 0 ? '+' : '−') + Math.abs(n) + '⁩ سعر'; },
      xtGo: 'ضيفها وعدّل الوجبات', xtHoldBtn: 'ضيفها وسيب الوجبات زي ما هي', xtNo: 'مش هاكلها', xtNoPast: 'متضيفهاش', xtBack: 'غيّر الرقم',
      xtNoDone: 'متضافش حاجة. الخطة زي ما هي.',
      xtHeld: function (n, part) { return part ? 'وفيه ' + n + ' سعر كمان اخترت تسيب الوجبات زي ما هي عشانهم، فهيفضلوا زيادة.' : 'اخترت تسيب الوجبات زي ما هي، فالـ' + n + ' سعر دول هيفضلوا زيادة.'; },
      xtBad: function (max) { return 'اكتب سعراتها: رقم من 1 لـ' + max + '.'; },
      xtKcal: function (n) { return '⁦+' + n + '⁩ سعر'; },
      xtDel: 'شيلها', xtDelAria: function (n, k) { return 'شيل ' + n + '، ' + k + ' سعر'; },
      xtDone: function (n, today) { return 'اتضافت: ' + n + ' سعر زيادة على خطة ' + (today ? 'النهارده' : 'اليوم ده') + '.'; },
      xtGone: function (n) { return 'اتشالت: الـ' + n + ' سعر مبقوش محسوبين.'; },
      xtWeekTot: function (n, last) { return 'الأكل الزيادة في ' + (last ? 'الأسبوع اللي فات' : 'الأسبوع ده') + ' كله: ' + n + ' سعر.'; },
      xtSmall: 'قليلة ومش محتاجة تغيّر أي وجبة: الأسبوع لسه في حدود كام سعر من الخطة.',
      xtOk: function (last) { return last ? 'اتعوّضت جوه الأسبوع اللي فات.' : 'اتعوّضت: الوجبات اللي لسه جاية الأسبوع ده قلّت بنفس القدر (مكتوب على كروتها متعدّل).'; },
      xtNext: function (n, last, none) { return last ? 'الأسبوع اللي فات مقدرش يشيلها كلها: حوالي ' + n + ' سعر اترحّلوا، ووجبات الأسبوع ده قلّت بنفس القدر.' : (none ? 'مفيش وجبة باقية الأسبوع ده تقدر تقل عشانها' : 'الوجبات الباقية الأسبوع ده مش هتقدر تشيلها كلها') + ': حوالي ' + n + ' سعر هيروحوا للأسبوع الجاي، ووجباته هتقل بنفس القدر.'; },
      xtPart: function (n, r, last, none) { return last ? 'الأسبوع اللي فات مقدرش يشيلها كلها، والوجبات الباقية الأسبوع ده هتشيل جزء بس من الـ' + n + ' سعر اللي اترحّلوا: حوالي ' + r + ' سعر هيفضلوا زيادة.' : (none ? 'مفيش وجبة باقية الأسبوع ده تقدر تقل عشانها' : 'الوجبات الباقية الأسبوع ده مش هتقدر تشيلها كلها') + '، والأسبوع الجاي هيشيل جزء بس من الـ' + n + ' سعر اللي هيترحّلوا: حوالي ' + r + ' سعر هيفضلوا. لو شلنا أكتر من كده هننقص من البروتين والفيتامينات والمعادن اللي محتاجها.'; },
      xtNone: function (n, last) { return last ? 'لا الأسبوع اللي فات ولا الوجبات الباقية الأسبوع ده تقدر تقل عشانها، فحوالي ' + n + ' سعر هيفضلوا زيادة.' : 'لا الوجبات الباقية الأسبوع ده ولا وجبات الأسبوع الجاي تقدر تقل من غير ما تنقص من البروتين والفيتامينات والمعادن اللي محتاجها، فحوالي ' + n + ' سعر هيفضلوا زيادة.'; },
      xtRoom: 'البدايل اللي اخترتها واخدة أغلب المساحة اللي الخطة تقدر تقلّل فيها.',
      xtStay: function (n) { return 'الوجبات متقدرش تقل عشانها من غير ما تنقص من البروتين والفيتامينات والمعادن اللي محتاجها، فحوالي ' + n + ' سعر هيفضلوا زيادة.'; },
      xtLine: function (name, k) { return 'أكل زيادة: ' + (name ? name + '، ' : '') + k + ' سعر'; },
      nXtra: function (k) { return k + ' سعر أكل زيادة'; }, lgXtra: 'أكل زيادة',
      becauseXtra: function (k, day, last) { return k + ' سعر زيادة يوم ' + day + (last ? ' اللي فات' : ''); },
      mkHeadX: 'اتعدّل عشان يعوّض الأكل الزيادة',
      close: 'إغلاق'
    }
  };

  // ---------- the web copy (Nov 26): the same page on its own public site (Vercel), where a small server of its own keeps
  // ONE copy of the progress: whoever opens the link sees it, on any phone or laptop, with no sign-in ----------
  var HOST = window.SEIF_HOST === 'web' ? 'web' : 'claude';
  if (HOST === 'web') (function () {
    var W = {
      en: {
        syncDb: 'Saved online, on this site: every phone or laptop that opens this link shows the same ticks, week, swaps and replacements.',
        syncLocal: 'Saved in this browser only.', syncPending: 'Connecting…',
        svT: {
          saved: function (tm) { return 'Saved online' + (tm ? ' at ' + tm : '') + '. Anyone who opens this link, on any phone or laptop, sees the same ticks, weigh-ins, exercise, swaps and replacements.'; },
          saving: function () { return 'Saving online…'; },
          pending: function () { return 'Waiting for the server to answer. Until it does, your changes are kept on this device.'; },
          slow: function () { return "The server hasn't answered yet. Your changes are kept on this device for now and go online as soon as it answers."; },
          retry: function () { return "Your last changes haven't reached the server yet. They're on this device, and the page keeps trying."; },
          local: function () { return "The site can't save online right now, so only this device keeps your changes. Reload in a minute; if this stays, copy a backup."; },
          none: function () { return "This browser doesn't let the page keep anything, and the site can't save online right now, so nothing you tick is kept after you close it. Copy a backup before you close it."; }
        },
        importDoneT: 'Your progress from the Claude version is here: weigh-ins, swaps and ticks.',
        svWhy: function (acct, dev) { return 'Details: saving online ' + acct + ' · this device ' + (dev ? 'keeps data' : "can't keep data"); },
        svAcct: { connected: 'on', nodb: 'not connected to its database yet', waiting: 'not answering yet', off: 'off', none: 'off', error: 'error' },
        riskH: { nodb: 'Not saving online yet', slow: "Can't reach the site's server yet", retry: "Your last changes haven't reached the server", local: 'Saved on this device only' },
        riskP: {
          nodb: "The site isn't connected to its database yet, so only this device keeps your progress. In Vercel: the project's Storage tab → connect the Redis database → redeploy.",
          slow: 'Your changes are kept on this device for now and go online as soon as the server answers. If this stays, copy a backup.',
          retry: "They're on this device, and the page keeps trying. Keep it open for a moment; if this stays, copy a backup.",
          local: "The site can't save online right now, so only this device keeps your changes. Reload in a minute; if this stays, copy a backup.",
          none: "This browser doesn't let the page keep anything, and the site can't save online right now: every tick is gone once you close it. Copy a backup before you close it."
        }
      },
      ar: {
        syncDb: 'متسجلة أونلاين على الموقع: أي موبايل أو لابتوب يفتح اللينك ده بيعرض نفس العلامات والأسبوع والتبديلات والبدائل.',
        syncLocal: 'متسجلة على المتصفح ده بس.', syncPending: 'بيتصل…',
        svT: {
          saved: function (tm) { return 'متسجل أونلاين' + (tm ? ' الساعة ' + tm : '') + '. أي حد يفتح اللينك ده، من أي موبايل أو لابتوب، بيشوف نفس العلامات والأوزان والتمرين والتبديلات والبدائل.'; },
          saving: function () { return 'بيتسجل أونلاين…'; },
          pending: function () { return 'مستني السيرفر يرد. لحد ما يرد، تغييراتك محفوظة على الجهاز ده.'; },
          slow: function () { return 'السيرفر لسه مارداش. تغييراتك محفوظة على الجهاز ده دلوقتي، وهتتسجل أونلاين أول ما يرد.'; },
          retry: function () { return 'آخر تغييراتك لسه ماوصلتش للسيرفر. هي على الجهاز ده، والصفحة بتحاول تاني.'; },
          local: function () { return 'الموقع مش قادر يسجل أونلاين دلوقتي، فالجهاز ده بس اللي شايل تغييراتك. اعمل ريلود بعد دقيقة؛ ولو فضلت كده، خد نسخة احتياطية.'; },
          none: function () { return 'المتصفح ده مش بيسيب الصفحة تحفظ أي حاجة، والموقع مش قادر يسجل أونلاين دلوقتي، فأي علامة بتروح أول ما تقفل. خد نسخة احتياطية قبل ما تقفل.'; }
        },
        importDoneT: 'تقدّمك من نسخة Claude وصل هنا: الأوزان والتبديلات والعلامات.',
        svWhy: function (acct, dev) { return 'تفاصيل: التسجيل أونلاين ' + acct + ' · الجهاز ده ' + (dev ? 'بيحفظ' : 'مش بيحفظ'); },
        svAcct: { connected: 'شغال', nodb: 'لسه مش متوصل بقاعدة البيانات', waiting: 'لسه مارداش', off: 'مقفول', none: 'مقفول', error: 'فيه خطأ' },
        riskH: { nodb: 'لسه مش بيسجل أونلاين', slow: 'لسه مش واصل لسيرفر الموقع', retry: 'آخر تغييراتك ماوصلتش للسيرفر', local: 'متسجل على الجهاز ده بس' },
        riskP: {
          nodb: 'الموقع لسه مش متوصل بقاعدة البيانات بتاعته، فالجهاز ده بس اللي شايل تقدّمك. في Vercel: تاب Storage في المشروع ← وصّل قاعدة بيانات Redis ← Redeploy.',
          slow: 'تغييراتك محفوظة على الجهاز ده دلوقتي، وهتتسجل أونلاين أول ما السيرفر يرد. لو الرسالة دي فضلت، خد نسخة احتياطية.',
          retry: 'هي على الجهاز ده، والصفحة بتحاول تاني. سيبها مفتوحة شوية؛ ولو الرسالة دي فضلت، خد نسخة احتياطية.',
          local: 'الموقع مش قادر يسجل أونلاين دلوقتي، فالجهاز ده بس اللي شايل تغييراتك. اعمل ريلود بعد دقيقة؛ ولو فضلت كده، خد نسخة احتياطية.',
          none: 'المتصفح ده مش بيسيب الصفحة تحفظ أي حاجة، والموقع مش قادر يسجل أونلاين دلوقتي: أي علامة بتروح أول ما تقفل. خد نسخة احتياطية قبل ما تقفل.'
        }
      }
    };
    ['en', 'ar'].forEach(function (l) {
      Object.keys(W[l]).forEach(function (k) {
        var v = W[l][k], o = T[l][k];
        if (v && typeof v === 'object' && o && typeof o === 'object') Object.assign(o, v); else T[l][k] = v;
      });
    });
  })();

  // ---------- state ----------
  var prefs = Object.assign({
    lang: ((navigator.language || '') + '').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en',
    wake: true, ex: true, water: true, simple: false, view: 'plan', theme: 'auto'
  }, lsGet(LS_PREFS) || {});
  if (prefs.water == null) prefs.water = true;
  if (['auto', 'light', 'dark'].indexOf(prefs.theme) < 0) prefs.theme = 'auto';
  var state = lsGet(LS_STATE);
  // nothing saved in this browser before this visit (Nov 25): if the account can't be reached either, this isn't the plan
  // the person has been using, and the banner says so plainly
  var freshHere = !state;
  var decided = false, storeKind = 'pending', docRef = null;
  // dbKnown: the account copy has answered, or there is none to wait for. blankOrigin: this device had no saved copy at load.
  var dbKnown = false, blankOrigin = !lsGet(LS_STATE);
  var selDay = null, selDayManual = false;
  // navWk: the week the day buttons show (a Sunday, YYYY-MM-DD), to open past days; null: the coming days
  var navWk = null;
  var openSet = {};
  var welcomeStep = 'ask', welcomeWeek = 1;
  var confirmKey = null, confirmTimer = null;
  var didScroll = false, lastSig = '';
  var saveTimer = null, saving = false, dirty = false, retried = false;
  var sheet = null, toastTimer = null, updatedSet = {}, pendingFocus = null;

  function savePrefs() { lsSet(LS_PREFS, prefs); }
  // Dark or light. 'auto' follows the device (or the app showing the page); 'light' and 'dark' are this viewer's own choice and win over both.
  function sysDark() { try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function themeNow() {
    if (prefs.theme === 'dark' || prefs.theme === 'light') return prefs.theme;
    var host = document.documentElement.getAttribute('data-theme');
    return host === 'dark' || host === 'light' ? host : (sysDark() ? 'dark' : 'light');
  }
  function applyTheme() {
    var r = document.documentElement;
    if (prefs.theme === 'dark' || prefs.theme === 'light') r.setAttribute('data-user-theme', prefs.theme); else r.removeAttribute('data-user-theme');
  }
  applyTheme();
  function T_() { return T[prefs.lang]; }
  function D_() { return DATA[prefs.lang]; }
  function blankSw() { return { perm: null, wk: {}, todo: [] }; }
  function blankSub() { return { perm: {}, wk: {}, meal: {} }; }
  // ---------- the strength circuit: each exercise can be swapped for one that works the same muscles ----------
  // The table's rows 0-6 and steps 2-8 are the seven exercises, in this order. A pick is kept in state.exAlt and used on
  // every strength day; the card's row (name and reps), its step, and the "You need" line follow it.
  var EXB = [
    { s: 'squat', en: 'Chair squat', ar: 'سكوات على الكرسي (Chair Squat)', need: 'chair' },
    { s: 'push', en: 'Incline push-up', ar: 'ضغط مائل (Incline Push-up)', need: 'counter' },
    { s: 'pull', en: 'Superman pull', ar: 'سوبرمان بالسحب (Superman Pull)', need: 'rug' },
    { s: 'lunge', en: 'Lunge', ar: 'لانج لقدام (Lunge)', need: 'chair' },
    { s: 'bridge', en: 'Glute bridge', ar: 'كوبري (Glute Bridge)', need: 'rug' },
    { s: 'crunch', en: 'Crunch', ar: 'كرانش (Crunch)', need: 'rug' },
    { s: 'plank', en: 'Plank', ar: 'بلانك (Plank)', need: 'rug' }
  ];
  function repsOf(en, ar) { return { en: en, ar: ar }; }
  var SECS = repsOf(['20 seconds', '30 seconds', '40 seconds', '45 seconds'], ['20 ثانية', '30 ثانية', '40 ثانية', '45 ثانية']);
  function each(a, en, ar) { return repsOf(a.map(function (n) { return n + ' ' + en; }), a.map(function (n) { return n + ' ' + ar; })); }
  var EXALT = {
    squat: [
      { id: 'wallsit', en: 'Wall sit', ar: 'القعدة على الحيطة (Wall Sit)', q: 'wall sit proper form', need: 'wall', reps: SECS,
        why: { en: 'The same muscles (the thighs and the bum), held still instead of going up and down.', ar: 'نفس العضلات (الفخد والمقعدة)، بس وانت ثابت بدل ما تطلع وتنزل.' },
        step: { en: 'Wall sit: your back flat against a wall, feet a step out in front and shoulder-width apart. Slide down until your knees are bent as if you were sitting on a chair, no lower than your hips, with your knees over your ankles. Hold, breathing normally, then slide back up. Harder, once it feels easy: hold 15 seconds longer.',
          ar: 'القعدة على الحيطة (Wall Sit): ضهرك لازق في الحيطة، ورجليك قدامك بخطوة وبينهم عرض كتافك. انزل لتحت لحد ما ركبك تتني كأنك قاعد على كرسي، مش أوطى من وسطك، وركبك فوق كعوبك. اثبت وانت بتتنفس عادي، وبعدين اطلع تاني. أصعب، لما تبقى سهلة: اثبت 15 ثانية زيادة.' } },
      { id: 'sumo', en: 'Sumo squat', ar: 'سكوات سومو (Sumo Squat)', q: 'sumo squat bodyweight proper form', need: '', reps: null,
        why: { en: 'The same muscles, with more work for the inner thighs and the bum. No chair.', ar: 'نفس العضلات، وشغل أكتر على الفخد من جوه والمقعدة. من غير كرسي.' },
        step: { en: 'Sumo squat: feet wider than your shoulders, toes turned out, hands together in front of your chest. Sit your hips down and back between your heels, knees pushed out over your toes and chest up, as low as is comfortable. Push through your heels to stand, and squeeze your bum at the top. Harder, once it feels easy: count 3 seconds on the way down.',
          ar: 'سكوات سومو (Sumo Squat): رجليك أوسع من كتافك، وصوابعك لبرة، وإيديك مع بعض قدام صدرك. نزّل وسطك لتحت ولورا بين كعوبك، وركبك مزقوقة لبرة فوق صوابعك وصدرك مرفوع، لحد أوطى نقطة مريحة. ادفع بكعوبك واطلع، واضغط المقعدة وانت فوق. أصعب، لما يبقى سهل: عِدّ 3 ثواني وانت نازل.' } }
    ],
    push: [
      { id: 'wallpush', en: 'Wall push-up', ar: 'ضغط على الحيطة (Wall Push-up)', q: 'wall push up proper form', need: 'wall', reps: null,
        why: { en: 'The same muscles (the chest, the shoulders and the back of the arms), a little easier than the counter.', ar: 'نفس العضلات (الصدر والكتف وضهر الدراع)، وأسهل شوية من الرخامة.' },
        step: { en: "Wall push-up: stand an arm's length from a wall, hands flat on it at shoulder height and a bit wider than your shoulders. Keep your body in one straight line and bend your elbows until your nose nearly touches the wall, then push back. Harder, once it feels easy: step your feet further back.",
          ar: 'ضغط على الحيطة (Wall Push-up): اقف بعيد عن الحيطة قد طول دراعك، وكفوفك عليها في مستوى كتافك وأوسع منهم شوية. خلّي جسمك خط واحد مفرود، واثني كوعك لحد ما مناخيرك تقرّب من الحيطة، وبعدين ازق وارجع. أصعب، لما يبقى سهل: رجّع رجليك لورا أكتر.' } },
      { id: 'knee', en: 'Knee push-up', ar: 'ضغط على الركبة (Knee Push-up)', q: 'knee push up proper form', need: 'rug', reps: repsOf(['8', '10', '12', '14'], ['8', '10', '12', '14']),
        why: { en: 'The same muscles, a little harder than the counter. On the floor.', ar: 'نفس العضلات، وأصعب شوية من الرخامة. على الأرض.' },
        step: { en: "Knee push-up: on the rug, hands a bit wider than your shoulders, knees on the floor and feet up. Keep one straight line from your head to your knees, lower your chest until it's a fist above the floor, then push back up. Harder, once it feels easy: lift your knees and do them on your toes.",
          ar: 'ضغط على الركبة (Knee Push-up): على السجادة، إيديك أوسع من كتافك شوية، وركبك على الأرض ورجليك مرفوعة. خلّي جسمك خط واحد من راسك لركبك، ونزّل صدرك لحد ما يبقى فوق الأرض قد قبضة إيد، وبعدين ازق واطلع. أصعب، لما يبقى سهل: ارفع ركبك واعمله على صوابع رجليك.' } }
    ],
    pull: [
      { id: 'ytraise', en: 'Y-T raise', ar: 'رفع Y و T (Y-T Raise)', q: 'prone y t raise exercise', need: 'rug', reps: repsOf(['8', '10', '12', '12'], ['8', '10', '12', '12']),
        why: { en: 'The upper back and the back of the shoulders, lying on the floor. Nothing to hold, so easy on the hands.', ar: 'أعلى الضهر وضهر الكتف، وانت نايم على الأرض. مفيش حاجة تمسكها، فمريح للإيد.' },
        step: { en: 'Y-T raise: lie face down on the rug, forehead on a folded towel. Arms up past your head in a Y, thumbs up: lift them off the floor by squeezing your shoulder blades, hold 1 second, lower. Then arms straight out to the sides in a T, and the same. One Y and one T is one rep. Harder, once it feels easy: hold 3 seconds at the top.',
          ar: 'رفع Y و T (Y-T Raise): نام على بطنك على السجادة، وجبهتك على فوطة متطبقة. دراعاتك فوق راسك على شكل Y، وصوابعك الكبيرة لفوق: ارفعهم من الأرض وانت بتضغط لوحين كتفك، اثبت ثانية، ونزّل. وبعدين دراعاتك مفرودة على الجنبين على شكل T، ونفس الحكاية. Y وT مع بعض يتحسبوا عدّة واحدة. أصعب، لما يبقى سهل: اثبت 3 ثواني فوق.' } },
      { id: 'bagrow', en: 'Bag row', ar: 'سحب الشنطة (Bag Row)', q: 'single arm backpack row', need: ['bag', 'chair'], reps: each(['10', '12', '14', '15'], 'each arm', 'لكل دراع'),
        why: { en: "The same back muscles as a row, one arm at a time. You hold a bag, not your body weight, so it's easy on the hands.", ar: 'نفس عضلات الضهر بتاعة السحب، دراع دراع. بتشيل شنطة مش وزن جسمك، فمريح للإيد.' },
        step: { en: 'Bag row: a backpack with a few books in it, or a full 1.5-litre water bottle, in one hand. Put the other hand and the knee on the same side on the chair, back flat like a table. Pull the bag up to your hip with your elbow close to your side, squeeze your shoulder blade for 1 second, then lower it slowly. All the reps with one arm, then the other. Harder, once it feels easy: one more book in the bag.',
          ar: 'سحب الشنطة (Bag Row): شنطة ضهر فيها كام كتاب، أو إزازة مية لتر ونص مليانة، في إيد واحدة. حط الإيد التانية والركبة اللي من نفس الناحية على الكرسي، وضهرك مفرود زي الترابيزة. اسحب الشنطة لحد وسطك وكوعك لازق في جنبك، واضغط لوح كتفك ثانية، وبعدين نزّلها على مهلك. خلّص العدد كله بدراع، وبعدين الدراع التاني. أصعب، لما يبقى سهل: كتاب كمان في الشنطة.' } }
    ],
    lunge: [
      { id: 'split', en: 'Split squat', ar: 'سبليت سكوات (Split Squat)', q: 'split squat proper form', need: 'chair', reps: null,
        why: { en: 'The same muscles as the lunge, but your feet stay where they are, so balancing is easier.', ar: 'نفس عضلات اللانج، بس رجليك ثابتة مكانها، فالتوازن أسهل.' },
        step: { en: "Split squat: stand beside the chair with one hand on its back, one foot a long step in front of the other, back heel up. Your feet stay where they are: bend both knees and lower the back knee until it's a hand's width above the floor, then push through the front heel to come back up. All the reps on one leg, then the other. Harder, once it feels easy: count 3 seconds on the way down.",
          ar: 'سبليت سكوات (Split Squat): اقف جنب الكرسي وإيدك على ضهره، ورجل قدام التانية بخطوة طويلة، وكعب الرجل اللي ورا مرفوع. رجليك تفضل مكانها: اثني الركبتين ونزّل ركبة الرجل اللي ورا لحد ما تبقى فوق الأرض بعرض كف، وبعدين ادفع بكعب الرجل اللي قدام واطلع. خلّص العدد كله على رجل، وبعدين الرجل التانية. أصعب، لما يبقى سهل: عِدّ 3 ثواني وانت نازل.' } },
      { id: 'stepup', en: 'Step-up', ar: 'طلوع السلمة (Step-up)', q: 'step up exercise proper form', need: 'stair', reps: null,
        why: { en: 'The same muscles, one leg at a time, on the bottom stair.', ar: 'نفس العضلات، رجل رجل، على أول سلمة.' },
        step: { en: 'Step-up: at the bottom stair, one hand on the rail. Put your whole foot on the step, push through that heel and step up until the leg is straight, then step down with the other foot first. All the reps on one leg, then the other. Harder, once it feels easy: use the second stair.',
          ar: 'طلوع السلمة (Step-up): عند أول سلمة، وإيد على الدرابزين. حط رجلك كلها على السلمة، وادفع بكعبها واطلع لحد ما رجلك تتفرد، وبعدين انزل بالرجل التانية الأول. خلّص العدد كله على رجل، وبعدين الرجل التانية. أصعب، لما يبقى سهل: استخدم تاني سلمة.' } }
    ],
    bridge: [
      { id: 'kick', en: 'Donkey kick', ar: 'دونكي كيك (Donkey Kick)', q: 'donkey kick on forearms', need: 'rug', reps: each(['10', '12', '14', '15'], 'each leg', 'لكل رجل'),
        why: { en: 'The same muscle (the bum), one leg at a time, on your forearms and knees.', ar: 'نفس العضلة (المقعدة)، رجل رجل، على دراعاتك وركبك.' },
        step: { en: "Donkey kick: on your forearms and knees on the rug, elbows under your shoulders, knees under your hips. Keep the knee bent and lift one foot towards the ceiling, sole up, until that thigh is level with your back. Squeeze your bum for 1 second, then lower. Don't arch your lower back. All the reps on one leg, then the other. Harder, once it feels easy: hold 3 seconds at the top.",
          ar: 'دونكي كيك (Donkey Kick): على دراعاتك وركبك على السجادة، كوعك تحت كتافك وركبك تحت وسطك. والركبة متنية، ارفع رجل ناحية السقف وبطن رجلك لفوق، لحد ما فخدك يبقى في مستوى ضهرك. اضغط المقعدة ثانية، وبعدين نزّل. متقوّسش أسفل ضهرك. خلّص العدد كله على رجل، وبعدين الرجل التانية. أصعب، لما يبقى سهل: اثبت 3 ثواني فوق.' } },
      { id: 'thrust', en: 'Sofa hip thrust', ar: 'هيب ثرست على الكنبة (Hip Thrust)', q: 'hip thrust on couch bodyweight', need: 'sofa', reps: repsOf(['10', '12', '14', '15'], ['10', '12', '14', '15']),
        why: { en: 'The bridge with your upper back up on the sofa: the same muscles, a little harder.', ar: 'الكوبري وأعلى ضهرك ساند على الكنبة: نفس العضلات، وأصعب شوية.' },
        step: { en: 'Sofa hip thrust: sit on the floor with your upper back against the front edge of the sofa, knees bent, feet flat and hip-width apart. Push through your heels and lift your hips until your body is straight from your shoulders to your knees, chin down. Squeeze your bum for 2 seconds at the top, then lower slowly. Harder, once it feels easy: on one leg, 8 each leg.',
          ar: 'هيب ثرست على الكنبة (Hip Thrust): اقعد على الأرض وأعلى ضهرك ساند على حرف الكنبة، وركبك متنية، ورجليك على الأرض بينهم عرض وسطك. ادفع بكعوبك وارفع وسطك لحد ما جسمك يبقى خط واحد من كتافك لركبك، ودقنك لتحت. اضغط المقعدة ثانيتين فوق، وبعدين نزّل على مهلك. أصعب، لما يبقى سهل: على رجل واحدة، 8 لكل رجل.' } }
    ],
    crunch: [
      { id: 'deadbug', en: 'Dead bug', ar: 'ديد باج (Dead Bug)', q: 'dead bug exercise proper form', need: 'rug', reps: each(['8', '10', '12', '12'], 'each side', 'لكل ناحية'),
        why: { en: 'The belly, and easy on the neck and the lower back.', ar: 'البطن، ومريح للرقبة وأسفل الضهر.' },
        step: { en: 'Dead bug: on your back, arms straight up towards the ceiling, knees bent at a right angle above your hips. Press your lower back into the floor. Slowly stretch one arm back past your head and the opposite leg out until both are just above the floor, then bring them back and switch sides. Your lower back stays on the floor the whole time. Harder, once it feels easy: slower, 3 seconds each way.',
          ar: 'ديد باج (Dead Bug): نام على ضهرك، ودراعاتك مفرودة لفوق ناحية السقف، وركبك متنية زاوية قايمة فوق وسطك. ازق أسفل ضهرك في الأرض. افرد دراع ورا راسك والرجل العكسية على مهلك لحد ما يبقوا فوق الأرض بشوية، وبعدين رجّعهم وبدّل الناحية. أسفل ضهرك يفضل لازق في الأرض طول الوقت. أصعب، لما يبقى سهل: أبطأ، 3 ثواني رايح و3 جاي.' } },
      { id: 'revcrunch', en: 'Reverse crunch', ar: 'كرانش عكسي (Reverse Crunch)', q: 'reverse crunch proper form', need: 'rug', reps: repsOf(['10', '12', '14', '15'], ['10', '12', '14', '15']),
        why: { en: 'The belly, most of all its lower part. Easy on the neck.', ar: 'البطن، وأكتر حتة فيها اللي تحت. مريح للرقبة.' },
        step: { en: 'Reverse crunch: on your back, arms by your sides with palms down, knees bent and lifted so your shins are level with the floor. Breathe out and roll your hips off the floor, bringing your knees towards your chest, then lower slowly until your feet nearly touch the floor. Use your belly, not a swing. Harder, once it feels easy: lower even slower, 3 seconds.',
          ar: 'كرانش عكسي (Reverse Crunch): نام على ضهرك، ودراعاتك جنبك وكفوفك على الأرض، وركبك متنية ومرفوعة لحد ما قصبة رجلك تبقى موازية للأرض. طلّع نفسك ولف وسطك لفوق من على الأرض، وقرّب ركبك من صدرك، وبعدين نزّل على مهلك لحد ما رجليك تقرّب تلمس الأرض. اشتغل ببطنك، مش بالمرجحة. أصعب، لما يبقى سهل: نزّل أبطأ كمان، 3 ثواني.' } }
    ],
    plank: [
      { id: 'side', en: 'Side plank', ar: 'بلانك جانبي (Side Plank)', q: 'side plank proper form', need: 'rug',
        reps: repsOf(['15 seconds each side', '20 seconds each side', '25 seconds each side', '30 seconds each side'], ['15 ثانية لكل ناحية', '20 ثانية لكل ناحية', '25 ثانية لكل ناحية', '30 ثانية لكل ناحية']),
        why: { en: 'The belly and its sides, one side at a time.', ar: 'البطن وجنابها، ناحية ناحية.' },
        step: { en: 'Side plank: lie on one side, forearm on the floor with the elbow under your shoulder, legs straight and feet stacked. Lift your hips until your body is one straight line from head to feet, and hold, breathing normally. Then the other side. Too hard: bend your knees and keep them on the floor. Harder, once it feels easy: 5 seconds more each week, up to 45.',
          ar: 'بلانك جانبي (Side Plank): نام على جنبك، ودراعك على الأرض وكوعك تحت كتفك، ورجليك مفرودين فوق بعض. ارفع وسطك لحد ما جسمك يبقى خط واحد من راسك لرجليك، واثبت وانت بتتنفس عادي. وبعدين الناحية التانية. لو صعب: اثني ركبك وخليهم على الأرض. أصعب، لما يبقى سهل: 5 ثواني زيادة كل أسبوع، لحد 45.' } },
      { id: 'birddog', en: 'Bird dog', ar: 'بيرد دوج (Bird Dog)', q: 'bird dog exercise proper form', need: 'rug', reps: each(['8', '10', '12', '12'], 'each side', 'لكل ناحية'),
        why: { en: 'The belly and the lower back, slowly, on your hands and knees.', ar: 'البطن وأسفل الضهر، بالراحة، على إيديك وركبك.' },
        step: { en: 'Bird dog: on your hands and knees on the rug, hands under your shoulders, knees under your hips, back flat. Stretch one arm straight out in front and the opposite leg straight back until both are level with your back, hold 2 seconds, then bring them back and switch sides. Keep your hips level, as if a glass of water sat on your back. Harder, once it feels easy: hold 5 seconds.',
          ar: 'بيرد دوج (Bird Dog): على إيديك وركبك على السجادة، إيديك تحت كتافك وركبك تحت وسطك، وضهرك مفرود. افرد دراع قدامك والرجل العكسية ورا لحد ما يبقوا في مستوى ضهرك، اثبت ثانيتين، وبعدين رجّعهم وبدّل الناحية. خلّي وسطك مستوي، كأن فيه كوباية مية على ضهرك. أصعب، لما يبقى سهل: اثبت 5 ثواني.' } }
    ]
  };
  function blankState() { return { v: 1, mode: null, start: null, first: {}, prep: {}, weekly: { key: null, items: {} }, sw: blankSw(), sub: blankSub(), wt: {}, wtAt: {}, ex: {}, ack: {}, bk: { adj: 0 }, buy: { mode: 'week', lead: 120, got: {}, beach: {}, wkb: {}, rest: {} }, mk: {}, skip: {}, mkHold: {}, off: {}, exAlt: {}, cook: { def: 'same', x: {} }, alt: {}, nobuy: {}, diet: {}, meal: {}, exP: {}, xtra: {}, exAt: {}, seedV: 0, updated: 0 }; }
  function isPlace(x) { return x === 'fridge' || x === 'freezer'; }
  function normStore(s) {
    var o = {};
    if (s && typeof s === 'object') ['C', 'F', 'H'].forEach(function (k) { if (isPlace(s[k])) o[k] = s[k]; });
    return o;
  }
  function normSw(x) {
    var o = blankSw();
    if (!x || typeof x !== 'object') return o;
    if (x.perm && typeof x.perm === 'object') { var p = ENG.normArr(x.perm); if (!sameArr(p, ENG.defaultArr())) o.perm = p; }
    if (x.wk && typeof x.wk === 'object') Object.keys(x.wk).forEach(function (k) {
      var w = x.wk[k];
      if (!YMD.test(k) || !w || typeof w !== 'object') return;
      var e = { store: normStore(w.store) };
      if (w.arr && typeof w.arr === 'object') e.arr = ENG.normArr(w.arr);
      o.wk[k] = e;
    });
    if (Array.isArray(x.todo)) x.todo.forEach(function (t) {
      if (t && ['chk', 'ful', 'chp'].indexOf(t.k) >= 0 && YMD.test(t.w) && t.d >= 0 && t.d <= 6 && isPlace(t.from) && isPlace(t.to) && t.from !== t.to)
        o.todo.push({ k: t.k, w: t.w, d: +t.d, from: t.from, to: t.to, cond: !!t.cond });
    });
    return o;
  }
  // meal: a map for one meal; a replacement picked one meal at a time (Dec 10: red meat) is kept only there
  function cleanMap(m, allowOrig, meal) {
    var o = {};
    if (m && typeof m === 'object') Object.keys(m).forEach(function (k) {
      var a = ING[k] ? ENG.altOf(k, m[k]) : null;
      if (ING[k] && ((a && (meal || !a.one)) || (allowOrig && m[k] === 'orig'))) o[k] = m[k];
    });
    return o;
  }
  function normSub(x) {
    var o = blankSub();
    if (!x || typeof x !== 'object') return o;
    o.perm = cleanMap(x.perm, false);
    ['wk', 'meal'].forEach(function (s) {
      if (x[s] && typeof x[s] === 'object') Object.keys(x[s]).forEach(function (k) {
        if (!YMD.test(k.slice(0, 10))) return;
        var m = cleanMap(x[s][k], true, s === 'meal');
        if (Object.keys(m).length) o[s][k] = m;
      });
    });
    if (x.at && typeof x.at === 'object') Object.keys(x.at).forEach(function (k) {
      var v = +x.at[k];
      if (/^(\*|\d{4}-\d{2}-\d{2})\|[a-z]{2,4}$/.test(k) && v > 0) { if (!o.at) o.at = {}; o.at[k] = v; }
    });
    return o;
  }
  // Seif's first days, from before the page kept them (Nov 22): Day 1 was Sunday, Nov 15, and these weigh-ins. Put in
  // wherever a saved copy has nothing for that day, so a new phone or cleared storage still has them; a weigh-in deleted
  // on the page stays deleted (it is kept as a 0).
  // Nov 23: Nov 19-21 were days off the plan (taken from the gap in the weigh-ins; no workouts on them), and no workout on
  // Sunday Nov 22 either
  // Nov 25 (seed 2): Sunday Nov 22 and Tuesday Nov 24 had no workout ("didn't" marks, over an empty one), and on
  // Wednesday Nov 25 the diet wasn't quite followed. Applied once, so undoing them on the page sticks.
  var SEED = { start: '2026-11-15', from: '2026-11-22', wt: { '2026-11-15': 105.6, '2026-11-16': 104.3, '2026-11-17': 102.5, '2026-11-18': 103.05, '2026-11-22': 103.25 },
    off: ['2026-11-19', '2026-11-20', '2026-11-21'], ex: { '2026-11-19': '', '2026-11-20': '', '2026-11-21': '', '2026-11-22': '' },
    v2: { ex: { '2026-11-22': 'BS', '2026-11-24': 'BS' }, diet: { '2026-11-25': 1 } },
    // Nov 26 (seed 3): no bike on Wednesday Nov 25 either
    v3: { ex: { '2026-11-25': 'B' } } };
  function seedWt(b) {
    if (b.start !== SEED.start) return;
    var has = Object.prototype.hasOwnProperty;
    Object.keys(SEED.wt).forEach(function (k) { if (!has.call(b.wt, k)) b.wt[k] = SEED.wt[k]; });
    if (!b.off) b.off = {};
    SEED.off.forEach(function (k) { if (!has.call(b.off, k)) b.off[k] = 1; });
    if (!b.ex) b.ex = {};
    Object.keys(SEED.ex).forEach(function (k) { if (!has.call(b.ex, k)) b.ex[k] = SEED.ex[k]; });
    if (!(b.seedV >= 2)) {
      Object.keys(SEED.v2.ex).forEach(function (k) { if (!b.ex[k]) b.ex[k] = SEED.v2.ex[k]; });
      if (!b.diet) b.diet = {};
      Object.keys(SEED.v2.diet).forEach(function (k) { if (!has.call(b.diet, k)) b.diet[k] = SEED.v2.diet[k]; });
      b.seedV = 2;
    }
    if (!(b.seedV >= 3)) {
      Object.keys(SEED.v3.ex).forEach(function (k) { if (!b.ex[k]) b.ex[k] = SEED.v3.ex[k]; });
      b.seedV = 3;
    }
  }
  function normState(s) {
    var b = blankState();
    if (!s || typeof s !== 'object') return b;
    b.mode = s.mode === 'new' || s.mode === 'ongoing' ? s.mode : null;
    b.start = typeof s.start === 'string' && YMD.test(s.start) ? s.start : null;
    b.first = s.first && typeof s.first === 'object' ? s.first : {};
    b.prep = s.prep && typeof s.prep === 'object' ? s.prep : {};
    b.weekly = s.weekly && typeof s.weekly === 'object' ? { key: s.weekly.key || null, items: s.weekly.items || {} } : { key: null, items: {} };
    b.sw = normSw(s.sw);
    b.sub = normSub(s.sub);
    // a deleted weigh-in is kept as 0 and an unticked exercise day as '', so that merging two copies can't bring them back
    if (s.wt && typeof s.wt === 'object') Object.keys(s.wt).forEach(function (k) { var v = +s.wt[k]; if (YMD.test(k) && ((v >= 30 && v <= 300) || v === 0)) b.wt[k] = Math.round(v * 100) / 100; });
    // when each weigh-in was (Nov 29): 'am' in the morning after the toilet, 'pm' later in the day; none = morning
    if (s.wtAt && typeof s.wtAt === 'object') Object.keys(s.wtAt).forEach(function (k) { if (YMD.test(k) && (s.wtAt[k] === 'am' || s.wtAt[k] === 'pm')) b.wtAt[k] = s.wtAt[k]; });
    // b/s: done; B/S: didn't do it (Nov 25)
    if (s.ex && typeof s.ex === 'object') Object.keys(s.ex).forEach(function (k) { if (YMD.test(k) && /^[bB]?[sS]?$/.test(s.ex[k])) b.ex[k] = s.ex[k]; });
    // the diet not quite followed that day (Nov 25); 0 = followed after all, kept for merging
    if (s.diet && typeof s.diet === 'object') Object.keys(s.diet).forEach(function (k) { if (YMD.test(k)) b.diet[k] = s.diet[k] ? 1 : 0; });
    // one meal (Nov 26), by its card: 1 = partly followed (eaten with other food, not one of its swaps), 2 = not followed;
    // 0 = the mark taken off, kept for merging
    if (s.meal && typeof s.meal === 'object') Object.keys(s.meal).forEach(function (k) {
      var o = s.meal[k], r = {};
      if (!YMD.test(k) || !o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (bi) { var v = +o[bi]; if (/^\d{1,2}$/.test(bi) && (v === 0 || v === 1 || v === 2)) r[bi] = v; });
      if (Object.keys(r).length) b.meal[k] = r;
    });
    // a workout done in part (Nov 27): b (bike) or s (strength) -> what fell short (a list, maybe empty); 0 = not in part
    if (s.exP && typeof s.exP === 'object') Object.keys(s.exP).forEach(function (k) {
      var o = s.exP[k], r = {};
      if (!YMD.test(k) || !o || typeof o !== 'object') return;
      ['b', 's'].forEach(function (kind) {
        if (o[kind] === 0) r[kind] = 0;
        else if (Array.isArray(o[kind])) r[kind] = EXWHY[kind].filter(function (x) { return o[kind].indexOf(x) >= 0; });
      });
      if (Object.keys(r).length) b.exP[k] = r;
    });
    // food eaten on top of the plan (Dec 9): day -> {id: {n: what it was (may be empty), k: its calories, h: 1 when the
    // meals were left as they are for it}}; 0 = taken off again, kept for merging. It marks no meal: the week's meals
    // still ahead give less for it, unless h (see the week's make-up).
    if (s.xtra && typeof s.xtra === 'object') Object.keys(s.xtra).forEach(function (k) {
      var o = s.xtra[k], r = {};
      if (!YMD.test(k) || !o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (id) {
        var x = o[id], kc = x && typeof x === 'object' ? Math.round(+x.k) : 0;
        if (!XT_ID.test(id)) return;
        if (x === 0) r[id] = 0;
        else if (kc >= 1 && kc <= XT_MAX) { r[id] = { n: typeof x.n === 'string' ? x.n.replace(/\s+/g, ' ').trim().slice(0, 60) : '', k: kc }; if (x.h === 1) r[id].h = 1; }
      });
      if (Object.keys(r).length) b.xtra[k] = r;
    });
    // a workout done at another time of that day (Dec 15): day -> {b (bike) or s (strength): one of TM_SLOTS, or '' (its
    // usual time again, kept for merging)}. Only the cards' order and timing lines change: the food stays as it is.
    if (s.exAt && typeof s.exAt === 'object') Object.keys(s.exAt).forEach(function (k) {
      var o = s.exAt[k], r = {};
      if (!YMD.test(k) || !o || typeof o !== 'object') return;
      ['b', 's'].forEach(function (kind) { if (o[kind] === '' || TM_SLOTS.indexOf(o[kind]) >= 0) r[kind] = o[kind]; });
      if (Object.keys(r).length) b.exAt[k] = r;
    });
    b.seedV = Math.max(0, Math.min(9, Math.round(+s.seedV) || 0));
    if (s.ack && typeof s.ack === 'object') Object.keys(s.ack).forEach(function (k) { if (/^(L\d{2,3}|P[12]\|\d{4}-\d{2}-\d{2})$/.test(k) && s.ack[k]) b.ack[k] = 1; });
    if (s.bk && typeof s.bk === 'object') b.bk.adj = Math.max(-7, Math.min(7, Math.round(+s.bk.adj) || 0));
    if (s.buy && typeof s.buy === 'object') {
      b.buy.mode = s.buy.mode === 'day' ? 'day' : 'week';
      if ([60, 120, 180].indexOf(+s.buy.lead) >= 0) b.buy.lead = +s.buy.lead;
      if (s.buy.got && typeof s.buy.got === 'object') Object.keys(s.buy.got).forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}\|[a-z]{3}\|[0-6wb](\.[a-z0-9]{2,12})?$/.test(k)) b.buy.got[k] = s.buy.got[k] ? 1 : 0; });
      // 0 is "not going", kept so that merging two copies can't turn it back on
      if (s.buy.beach && typeof s.buy.beach === 'object') Object.keys(s.buy.beach).forEach(function (k) { if (YMD.test(k)) b.buy.beach[k] = s.buy.beach[k] ? 1 : 0; });
      if (s.buy.wkb && typeof s.buy.wkb === 'object') Object.keys(s.buy.wkb).forEach(function (k) { var v = +s.buy.wkb[k]; if (/^\d{4}-\d{2}-\d{2}\|[a-z]{3}(\.[a-z0-9]{2,12})?$/.test(k) && v >= 0 && v <= 6) b.buy.wkb[k] = v; });
      // the week switched to "all at once" in the middle (Nov 22): week -> the moment (minutes into the week); what was before it is past
      if (s.buy.rest && typeof s.buy.rest === 'object') Object.keys(s.buy.rest).forEach(function (k) { var v = +s.buy.rest[k]; if (YMD.test(k) && v >= -1 && v < 10080) b.buy.rest[k] = Math.round(v); });
    }
    // the week's make-up after a change in the middle of a week: meals before the change keep what they had
    if (s.mk && typeof s.mk === 'object') Object.keys(s.mk).forEach(function (k) {
      var a = s.mk[k], fx = {};
      if (!YMD.test(k) || !a || typeof a !== 'object' || !(a.at >= 0 && a.at < 11520)) return;
      if (a.fx && typeof a.fx === 'object') Object.keys(a.fx).forEach(function (id) {
        var f = a.fx[id], m = null;
        if (!/^[0-6]-\d$/.test(id) || !f || !Array.isArray(f.v) || f.v.length !== DATA.nut.cols.length || !f.v.every(function (x) { return isFinite(x); })) return;
        if (f.m && typeof f.m === 'object') { m = { kcal: Math.round(+f.m.kcal || 0) }; 'qQrtfboyaek'.split('').forEach(function (c) { m[c] = Math.max(-3, Math.min(3, Math.round(+f.m[c] || 0))); }); }
        fx[id] = { v: f.v.map(Number), m: m };
      });
      b.mk[k] = { at: Math.round(a.at), fx: fx };
      if (Array.isArray(a.adj) && a.adj.length === DATA.nut.cols.length && a.adj.every(function (x) { return isFinite(x); })) b.mk[k].adj = a.adj.map(Number);
    });
    // "I didn't have it": week|day-card -> {r: the recipe that day, x: the lines}
    if (s.skip && typeof s.skip === 'object') Object.keys(s.skip).forEach(function (k) {
      var x = s.skip[k];
      if (!/^\d{4}-\d{2}-\d{2}\|[0-6]-\d$/.test(k) || !x || typeof x.r !== 'string' || !Array.isArray(x.x)) return;
      var keys = x.x.filter(function (y) { return typeof y === 'string' && /^[a-z][a-z+#\d-]{1,20}$/.test(y); });
      b.skip[k] = { r: x.r.slice(0, 4), x: keys };   // no lines: "I did have it" again, kept so a merge can't undo it
    });
    if (s.mkHold && typeof s.mkHold === 'object') Object.keys(s.mkHold).forEach(function (k) { if (YMD.test(k) && s.mkHold[k]) b.mkHold[k] = 1; });
    // days not following the plan (0: back on the plan, kept for merging)
    if (s.off && typeof s.off === 'object') Object.keys(s.off).forEach(function (k) { if (YMD.test(k)) b.off[k] = s.off[k] ? 1 : 0; });
    // Monday's and Wednesday's dinner: cooked that day or the evening before ('' = as usual, kept so a merge can't undo it)
    if (s.cook && typeof s.cook === 'object') {
      b.cook.def = s.cook.def === 'ahead' ? 'ahead' : 'same';
      if (s.cook.x && typeof s.cook.x === 'object') Object.keys(s.cook.x).forEach(function (k) { if (YMD.test(k) && /^((same|ahead)(-p)?)?$/.test(s.cook.x[k])) b.cook.x[k] = s.cook.x[k]; });
      if (s.cook.mig) b.cook.mig = 1;
    } else if (b.mode) b.cook.mig = 1;   // saved before Nov 22: see cookMigrate
    // another meal, just this once: week|day-card -> {id: the meal ('' = the plan's again, kept for merging), r: the plan's recipe that day}
    if (s.alt && typeof s.alt === 'object') Object.keys(s.alt).forEach(function (k) {
      var x = s.alt[k];
      if (!/^\d{4}-\d{2}-\d{2}\|[0-6]-\d$/.test(k) || !x || typeof x !== 'object' || typeof x.r !== 'string') return;
      b.alt[k] = { id: typeof x.id === 'string' && /^[A-Z][A-Z0-9]{0,3}$/.test(x.id) ? x.id : '', r: x.r.slice(0, 4) };
    });
    // not getting something this week (Nov 22): week -> {food: {a: from (minutes into the week, -1 = all of it), u: until (got it after all), or -1}}
    if (s.nobuy && typeof s.nobuy === 'object') Object.keys(s.nobuy).forEach(function (k) {
      var w = s.nobuy[k], o = {};
      if (!YMD.test(k) || !w || typeof w !== 'object') return;
      Object.keys(w).forEach(function (g) { var x = w[g]; if (/^[a-z]{3}$/.test(g) && x && typeof x === 'object' && +x.a >= -1 && +x.a < 10080) o[g] = { a: Math.round(+x.a), u: +x.u >= 0 && +x.u < 10080 ? Math.round(+x.u) : -1 }; });
      b.nobuy[k] = o;
    });
    // the strength exercises swapped for another one
    if (s.exAlt && typeof s.exAlt === 'object') EXB.forEach(function (x) { if (exFind(x.s, s.exAlt[x.s])) b.exAlt[x.s] = s.exAlt[x.s]; });
    b.updated = +s.updated || 0;
    if (b.mode) seedWt(b);
    return b;
  }
  // old weeks, past to-dos and finished one-off replacements are dropped
  function prune(s) {
    if (!s) return;
    var c = clock(), sun = sundayOf(c.day), cur = ymd(sun), lastSat = ymd(addDays(sun, -1)), today = ymd(c.day);
    Object.keys(s.sw.wk).forEach(function (k) { if (k < cur) delete s.sw.wk[k]; });
    s.sw.todo = s.sw.todo.filter(function (t) { return addK(t.w, t.d) >= today; });
    // (Dec 4: last week's one-off replacements stay a week more: its meals still show what was had, and can be changed)
    Object.keys(s.sub.wk).forEach(function (k) { if (k < ymd(addDays(sun, -8))) delete s.sub.wk[k]; });
    Object.keys(s.sub.meal).forEach(function (k) { if (k.slice(0, 10) < ymd(addDays(sun, -7))) delete s.sub.meal[k]; });
    var oldEx = ymd(addDays(c.day, -400)), oldP = ymd(addDays(c.day, -60));
    Object.keys(s.ex).forEach(function (k) { if (k < oldEx) delete s.ex[k]; });
    Object.keys(s.ack).forEach(function (k) { if (k.charAt(0) === 'P' && k.slice(3) < oldP) delete s.ack[k]; });
    if (s.buy && s.buy.got) Object.keys(s.buy.got).forEach(function (k) { if (k.slice(0, 10) < cur) delete s.buy.got[k]; });
    if (s.buy && s.buy.beach) Object.keys(s.buy.beach).forEach(function (k) { if (k < cur) delete s.buy.beach[k]; });
    if (s.buy && s.buy.wkb) Object.keys(s.buy.wkb).forEach(function (k) { if (k.slice(0, 10) < cur) delete s.buy.wkb[k]; });
    var prevW = ymd(addDays(sun, -7));
    if (s.mk) Object.keys(s.mk).forEach(function (k) { if (k < prevW) delete s.mk[k]; });
    if (s.mkHold) Object.keys(s.mkHold).forEach(function (k) { if (k < prevW) delete s.mkHold[k]; });
    // "I didn't have it" stays on past days' cards for 12 weeks; tombstones (an undone tick, a deleted weigh-in) go after 60 days
    var oldSk = ymd(addDays(sun, -84));
    if (s.skip) Object.keys(s.skip).forEach(function (k) { if (k.slice(0, 10) < oldSk || (!s.skip[k].x.length && k.slice(0, 10) < prevW)) delete s.skip[k]; });
    Object.keys(s.ex).forEach(function (k) { if (s.ex[k] === '' && k < oldP) delete s.ex[k]; });
    Object.keys(s.wt).forEach(function (k) { if (s.wt[k] === 0 && k < oldP) delete s.wt[k]; });
    if (s.wtAt) Object.keys(s.wtAt).forEach(function (k) { if (!(s.wt[k] > 0) && k < oldP) delete s.wtAt[k]; });
    if (s.off) Object.keys(s.off).forEach(function (k) { if (k < oldEx || (!s.off[k] && k < prevW)) delete s.off[k]; });
    if (s.diet) Object.keys(s.diet).forEach(function (k) { if (k < oldEx || (!s.diet[k] && k < oldP)) delete s.diet[k]; });
    if (s.meal) Object.keys(s.meal).forEach(function (k) { if (k < oldEx) delete s.meal[k]; });
    if (s.exP) Object.keys(s.exP).forEach(function (k) { if (k < oldEx || (k < oldP && s.exP[k].b !== undefined && !s.exP[k].b && !s.exP[k].s)) delete s.exP[k]; });
    // extra food stays on Progress as long as the workouts; a day with only taken-off ones goes after 60 days
    if (s.xtra) Object.keys(s.xtra).forEach(function (k) { if (k < oldEx || (k < oldP && !Object.keys(s.xtra[k]).some(function (id) { return s.xtra[k][id]; }))) delete s.xtra[k]; });
    // (Dec 15) a workout's other time of day: only its own day's cards show it
    if (s.exAt) Object.keys(s.exAt).forEach(function (k) { if (k < oldP) delete s.exAt[k]; });
    if (s.cook && s.cook.x) Object.keys(s.cook.x).forEach(function (k) { if (k < prevW) delete s.cook.x[k]; });
    if (s.alt) Object.keys(s.alt).forEach(function (k) { if (k.slice(0, 10) < prevW) delete s.alt[k]; });
    if (s.nobuy) Object.keys(s.nobuy).forEach(function (k) { if (k < prevW) delete s.nobuy[k]; });
    if (s.buy && s.buy.rest) Object.keys(s.buy.rest).forEach(function (k) { if (k < cur) delete s.buy.rest[k]; });
  }
  if (state) { state = normState(state); prune(state); }

  // ---------- dates ----------
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseYmd(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addK(k, n) { return ymd(addDays(parseYmd(k), n)); }
  function diffDays(a, b) { return Math.round((b.getTime() - a.getTime()) / DAYMS); }
  function clock() {
    var n = new Date();
    var m = n.getHours() * 60 + n.getMinutes();
    var day = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    if (n.getHours() < 5) { day = addDays(day, -1); m += 1440; }
    return { day: day, m: m, dow: day.getDay() };
  }
  function sundayOf(d) { return addDays(d, -d.getDay()); }
  function nextSunday(d) { return addDays(d, 7 - d.getDay()); }
  function firstDay1(d) { return d.getDay() === 0 ? d : nextSunday(d); }
  function weekNo(day) {
    if (!state || !state.start) return null;
    var df = diffDays(parseYmd(state.start), day);
    return df < 0 ? 0 : Math.floor(df / 7) + 1;
  }
  // the week's list: what was bought the Saturday before, until the next shopping day (Saturday), then next week's
  function shopKey(day) { var w = day.getDay(); return ymd(addDays(day, w === 6 ? 0 : -(w + 1))); }
  function fmtDate(d, long) {
    var t = T_();
    if (prefs.lang === 'ar') return t.wkLong[d.getDay()] + ' ' + d.getDate() + ' ' + t.mon[d.getMonth()];
    return (long ? t.wkLong : t.wk)[d.getDay()] + ', ' + t.mon[d.getMonth()] + ' ' + d.getDate();
  }
  function weekRange(k) { var a = parseYmd(k); return fmtDate(a) + ' – ' + fmtDate(addDays(a, 6)); }
  function mode() { return state && state.mode ? state.mode : 'ongoing'; }
  function notStartedYet() { return !!(state && state.mode === 'new' && state.start && diffDays(parseYmd(state.start), clock().day) < 0); }
  // the plan shows the next time each weekday comes round: today and later this week, earlier days next week
  function weekOfDay(d) { var c = clock(), s = sundayOf(c.day); return d >= c.dow ? s : addDays(s, 7); }
  function weekKeys() { var s = sundayOf(clock().day); return { cur: ymd(s), next: ymd(addDays(s, 7)) }; }

  // ---------- storage: account (db) with a browser copy ----------
  // Where progress is kept is always on show (the chip in the header; a banner when it is at risk):
  //   saved / saving / retry: the account answered; the last change reached it, is on its way, or keeps failing
  //   pending: still waiting for the account to answer
  //   local: no account here (signed out, the offline file, a view without it), only this device's copy
  //   none: no account and this browser keeps nothing either: every tick is gone once the page closes
  var lsOk = (function () { try { var k = 'seifcut.probe', v = String(Date.now()); localStorage.setItem(k, v); var ok = localStorage.getItem(k) === v; localStorage.removeItem(k); return ok; } catch (e) { return false; } })();
  // merged0: the account's copy has been read and merged at least once; nothing is written to it before that, so a
  // device with an old copy can never overwrite newer progress saved from another one
  var unsub = null, listenFails = 0, listenTimer = null, writeFails = 0, lastSaved = 0, dbWhy = '', firstFail = 0, merged0 = false;
  var dbWait = !!(window.claude && typeof window.claude.use === 'function');   // until the account answers, or says there is none
  // codes after which the account can't be used for the rest of this visit
  var TERM = { revoked: 1, not_granted: 1, capability_disabled: 1, capability_removed: 1, invalid_argument: 1, transform_error: 1, nodb: 1 };
  function commit() {
    if (!state) state = blankState();
    // using the page keeps the assumed Day 1, and the welcome card goes
    if (askDay1) { askDay1 = false; welcomeLate = true; }
    prune(state);
    state.updated = Date.now();
    lsSet(LS_STATE, state);
    if (docRef) { dirty = true; scheduleFlush(250); }
    renderSave();
    if (welcomeLate) { welcomeLate = false; setTimeout(render, 0); }
  }
  var welcomeLate = false, flushSoon = false, askDay1 = false;
  // A new plan (nothing saved on this device or the account): the first week is assumed at once, Day 1 today if it is
  // Sunday, else the coming Sunday, and the whole page works that way. The welcome card only says so, with a way to
  // pick a later week. Nothing is saved until the first tick (or OK).
  function provisional() {
    if (!decided || !dbKnown || welcomeStep === 'week' || (state && state.mode)) return;
    if (!state) state = blankState();
    // Seif's own plan, on a device that has nothing of it yet: he started on Nov 15, so it is under way, not "Start here"
    if (ymd(clock().day) >= SEED.from) { state.start = SEED.start; state.mode = 'ongoing'; seedWt(state); return; }
    var d1 = firstDay1(clock().day);
    state.start = ymd(d1); state.mode = diffDays(d1, clock().day) >= 0 ? 'ongoing' : 'new'; askDay1 = true;
  }
  var startedAt = Date.now();
  function syncStatus() {
    if (storeKind === 'db' && docRef) return writeFails ? 'retry' : saving || dirty ? 'saving' : 'saved';
    if (dbWait) return docRef && listenFails >= 2 ? 'retry' : Date.now() - startedAt > 9000 ? 'slow' : 'pending';
    return lsOk ? 'local' : 'none';
  }
  // the page is going away (app closed, tab switched): send what is not saved yet, now
  function flushNow() { if (!docRef || !dirty) return; clearTimeout(saveTimer); if (saving) flushSoon = true; else flush(); }
  function scheduleFlush(ms) { clearTimeout(saveTimer); saveTimer = setTimeout(flush, ms); }
  // One write at a time; a write that fails is tried again, later and later (never dropped), until the account takes it.
  function flush() {
    if (!docRef || saving || !dirty || !merged0) return;
    saving = true; dirty = false;
    var ref = docRef, body = clone(state), settled = false, p;
    // a write that never answers (the app frozen in the background) must not block every later one
    var guard = setTimeout(function () { if (settled) return; settled = true; saving = false; dirty = true; failed('timeout'); }, 25000);
    function failed(code) {
      if (ref !== docRef) return;
      if (TERM[code]) { dropDb(code); return; }
      if (!writeFails) { firstFail = Date.now(); setTimeout(renderSave, 15100); }   // the banner, if it still fails after 15 s
      writeFails++;
      scheduleFlush(code === 'quota_exceeded' ? 300000 : Math.min(60000, 1000 * Math.pow(2, Math.min(writeFails, 6))) + Math.random() * 1000);
      renderSave();
    }
    try { p = ref.set(body); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function () {
      if (settled) return; settled = true; clearTimeout(guard);
      saving = false; writeFails = 0; firstFail = 0; lastSaved = Date.now();
      if (dirty && docRef) scheduleFlush(flushSoon ? 0 : 250);
      flushSoon = false;
      renderSave();
    }, function (e) {
      if (settled) return; settled = true; clearTimeout(guard);
      saving = false; dirty = true; flushSoon = false;
      failed(e && e.code);
    });
  }
  function dropDb(code) {
    dbWhy = code || 'error';
    if (unsub) { try { unsub(); } catch (e) { } }
    unsub = null; clearTimeout(listenTimer); docRef = null; storeKind = 'local'; dbWait = false; writeFails = 0;
    decide('local');
    render();
  }
  function decide(kind, wait) {
    var known = !wait && !dbKnown;
    if (!wait) dbKnown = true;
    if (!decided) { decided = true; storeKind = kind; autoMode(); render(); }
    else if (kind === 'db' && storeKind !== 'db') { storeKind = 'db'; render(); }
    else if (known) render();
  }
  function onSnap(snap) {
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    var fresh = !(snap.metadata && snap.metadata.fromCache);
    if (fresh) { dbWait = false; listenFails = 0; clearTimeout(initTimer); merged0 = true; }
    if (snap.exists) {
      var remote = normState(snap.data());
      prune(remote);
      // two copies (this device's and the account's): merged, so a tick saved in either one is never lost
      var merged = state ? mergeStates(state, remote) : remote;
      blankOrigin = false;
      if (canon(merged) !== canon(state)) {
        state = merged; lsSet(LS_STATE, state);
        if (decided) { autoMode(); render(); if (sheet) renderSheet(); }
      }
      if (canon(merged) !== canon(remote)) dirty = true;
      else if (fresh && !saving && !dirty) writeFails = 0;   // the account has all of it (an earlier write that seemed to fail did land)
      if (dirty && fresh) scheduleFlush(0);
      decide('db');
    } else if (fresh) {
      blankOrigin = false;
      if (state) { dirty = true; scheduleFlush(0); }
      decide('db');
    }
    if (snap.imp && !importDone && state && fresh && applyImport(snap.imp)) {
      importDone = true; importAck = true; dirty = true;
      render(); scheduleFlush(0); toast(T_().importDoneT);
    }
    renderSave();
  }
  // The web copy (Nov 26): his progress from the Claude version, moved over once by the server (api/import.js). Merged
  // like a backup, except that what this copy already has wins: only what it lacks is taken (weigh-ins, ticks, a week's
  // swaps or make-up it has none of).
  var importDone = false, importAck = false;
  function applyImport(raw) {
    if (!raw || typeof raw !== 'object' || !state) return false;
    var bak = normState(raw);
    prune(bak);
    var m = mergeStates(state, bak, state);
    if (!m.sub) m.sub = blankSub();
    Object.keys((bak.sub && bak.sub.wk) || {}).forEach(function (w) { if (!m.sub.wk[w]) m.sub.wk[w] = clone(bak.sub.wk[w]); });
    Object.keys((bak.sub && bak.sub.perm) || {}).forEach(function (g) { if (!m.sub.perm[g]) m.sub.perm[g] = bak.sub.perm[g]; });
    if (!m.mk) m.mk = {};
    Object.keys(bak.mk || {}).forEach(function (w) { if (!m.mk[w]) m.mk[w] = clone(bak.mk[w]); });
    state = m; lsSet(LS_STATE, state);
    return true;
  }
  // JSON with sorted keys: the same content always gives the same text
  function canon(x) {
    return JSON.stringify(x, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (o, key) { o[key] = v[key]; return o; }, {}) : v; });
  }
  // The newer copy wins, but what it never touched is taken from the other one: ticks, weigh-ins, exercise days and
  // "I didn't have it" lines. An undone tick is a 0 (a deleted weigh-in 0, an undone exercise day ''), not a missing key,
  // so it beats an older tick. A device that started from nothing takes the account's plan and adds its ticks.
  function mergeStates(loc, rem, prefer) {
    var newer = prefer || (blankOrigin || (rem.updated || 0) >= (loc.updated || 0) ? rem : loc), older = newer === rem ? loc : rem, m = clone(newer);
    function uni(a, b) { if (a && b) Object.keys(b).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(a, k)) a[k] = clone(b[k]); }); }
    uni(m.first, older.first); uni(m.prep, older.prep);
    if (m.weekly.key && m.weekly.key === older.weekly.key) uni(m.weekly.items, older.weekly.items);
    else if (!m.weekly.key && older.weekly.key) m.weekly = clone(older.weekly);
    uni(m.buy.got, older.buy.got); uni(m.buy.wkb, older.buy.wkb);
    uni(m.wt, older.wt); if (!m.wtAt) m.wtAt = {}; uni(m.wtAt, older.wtAt || {}); uni(m.ex, older.ex); uni(m.skip, older.skip); uni(m.ack, older.ack);
    if (!m.off) m.off = {};
    uni(m.off, older.off || {}); uni(m.buy.beach, older.buy.beach);
    if (!m.diet) m.diet = {};
    uni(m.diet, older.diet || {});
    if (!m.meal) m.meal = {};
    Object.keys(older.meal || {}).forEach(function (k) { if (!m.meal[k]) m.meal[k] = clone(older.meal[k]); else uni(m.meal[k], older.meal[k]); });
    if (!m.exP) m.exP = {};
    Object.keys(older.exP || {}).forEach(function (k) { if (!m.exP[k]) m.exP[k] = clone(older.exP[k]); else uni(m.exP[k], older.exP[k]); });
    if (!m.xtra) m.xtra = {};
    Object.keys(older.xtra || {}).forEach(function (k) { if (!m.xtra[k]) m.xtra[k] = clone(older.xtra[k]); else uni(m.xtra[k], older.xtra[k]); });
    if (!m.exAt) m.exAt = {};
    Object.keys(older.exAt || {}).forEach(function (k) { if (!m.exAt[k]) m.exAt[k] = clone(older.exAt[k]); else uni(m.exAt[k], older.exAt[k]); });
    m.seedV = Math.max(m.seedV || 0, older.seedV || 0);
    if (!m.cook) m.cook = { def: 'same', x: {} };
    uni(m.cook.x, (older.cook && older.cook.x) || {});
    if (!m.alt) m.alt = {};
    uni(m.alt, older.alt || {});
    if (!m.nobuy) m.nobuy = {};
    Object.keys(older.nobuy || {}).forEach(function (k) { if (!m.nobuy[k]) m.nobuy[k] = {}; uni(m.nobuy[k], older.nobuy[k]); });
    if (!m.buy.rest) m.buy.rest = {};
    uni(m.buy.rest, older.buy.rest || {});
    if (!m.mode && older.mode) { m.mode = older.mode; m.start = older.start; }
    m.updated = Math.max(loc.updated || 0, rem.updated || 0);
    return m;
  }
  // Listen to the account copy. If the listener dies (the phone app went to the background, the connection dropped),
  // listen again: later and later while it keeps failing, and at once when the page is shown again.
  function listen() {
    clearTimeout(listenTimer); listenTimer = null;
    if (!docRef || unsub) return;
    var ref = docRef;
    try {
      var u = ref.onSnapshot(function (snap) { if (ref === docRef) onSnap(snap); }, function (e) {
        if (ref !== docRef) return;
        unsub = null;
        var code = e && e.code;
        if (TERM[code]) { dropDb(code); return; }
        listenFails++;
        listenTimer = setTimeout(listen, Math.min(60000, 1000 * Math.pow(2, Math.min(listenFails, 6))));
        if (!decided) decide('local', true);
        renderSave();
      });
      unsub = typeof u === 'function' ? u : function () { };
    } catch (e) { unsub = null; listenTimer = setTimeout(listen, 5000); }
  }
  function wake() {
    if (docRef && !unsub) { listenFails = 0; listen(); }
    else if (docRef && docRef.poke) docRef.poke();   // the web copy: read the server now, not at the next poll
    if (docRef && dirty && !saving) flush();
  }
  var initTimer = null;
  // ---------- the web copy's server: GET reads {v, data}; PUT writes {base, data} and is refused (409) when another device
  // saved after `base`, so this one reads that first (merged, as above) and saves again: a tick is never overwritten ----------
  var POLL = +window.SEIF_POLL || 15000;
  function httpDoc() {
    var seen = null, base = null, poke = null;
    function req(method, body) {
      var hd = {};
      if (body) hd['content-type'] = 'application/json';
      return fetch('api/state', { method: method, cache: 'no-store', headers: hd, body: body ? JSON.stringify(body) : undefined }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (res.ok) return j;
          throw { code: res.status === 409 ? 'conflict' : res.status === 413 ? 'too_big' : res.status === 400 ? 'invalid_argument' : res.status === 503 && j.error === 'no_db' ? 'nodb' : 'http_' + res.status };
        });
      }, function () { throw { code: 'network' }; });
    }
    return {
      onSnapshot: function (cb, err) {
        var stopped = false, timer = null;
        function poll() {
          clearTimeout(timer);
          if (stopped) return;
          req('GET').then(function (r) {
            if (stopped) return;
            var v = +r.v || 0;
            base = v;
            if (seen === null || v !== seen || (r.import && !importDone)) { seen = v; cb({ exists: !!r.data, data: function () { return r.data; }, imp: r.import || null, metadata: { fromCache: false, hasPendingWrites: false } }); }
            timer = setTimeout(poll, document.hidden ? POLL * 4 : POLL);
          }, function (e) { if (stopped) return; stopped = true; poke = null; err(e); });
        }
        poke = poll;
        poll();
        return function () { stopped = true; clearTimeout(timer); poke = null; };
      },
      set: function (body) {
        var pay = { base: base || 0, data: body };
        if (importAck) pay.importDone = true;
        return req('PUT', pay).then(function (r) { base = seen = +r.v || 0; if (pay.importDone) importAck = false; return r; }, function (e) {
          if (e.code === 'conflict' && poke) setTimeout(poke, 0);
          throw e;
        });
      },
      poke: function () { if (poke) poke(); }
    };
  }
  function initWebStore() {
    dbWait = true; renderSave();
    // a slow server: the page works from this device's copy, but does not ask the welcome question until it answers
    initTimer = setTimeout(function () { decide('local', true); renderSave(); }, 10000);
    docRef = httpDoc();
    listen();
  }
  function initStore() {
    if (HOST === 'web') { initWebStore(); return; }
    var c = window.claude;
    if (!c || typeof c.use !== 'function') { dbWhy = 'none'; decide('local'); return; }
    dbWait = true; renderSave();
    // slow account: the page works from this device's copy, but does not ask the welcome question until it answers
    initTimer = setTimeout(function () { decide('local', true); renderSave(); }, 10000);
    function noDb(why) { clearTimeout(initTimer); dbWait = false; dbWhy = why; decide('local'); render(); }
    Promise.all([c.use('db'), c.use('user')]).then(function (r) {
      var db = r[0], user = r[1];
      if (!db || !user) { noDb(db ? 'nouser' : 'nodb'); return null; }
      return user.id().then(function (uid) {
        if (!uid) { noDb('noid'); return; }
        docRef = db.doc('data/users/' + uid + '/plan');
        listen();
      });
    }).catch(function () { noDb('error'); });
  }
  // ---------- where progress is kept, on show: header chip, banner, Settings section; backup code ----------
  var ICON_CLOUD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .4-7.98A6 6 0 0 0 6.3 9.6 4.5 4.5 0 0 0 7 18.5z"/></svg>';
  var ICON_WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5"/><path d="M12 17.4v.1"/></svg>';
  var riskShown = null, riskHidden = '', backupShow = '';
  function svClass(s) { return s === 'saved' ? 'ok' : s === 'saving' || s === 'pending' ? 'busy' : s === 'none' ? 'bad' : 'warn'; }
  function riskKind() {
    var s = syncStatus();
    if (s === 'retry' && writeFails && Date.now() - firstFail < 15000) return '';   // a short hiccup: the chip says it
    if (s !== 'slow' && s !== 'retry' && s !== 'local' && s !== 'none') return '';
    var day = ymd(clock().day), hideKey = day + ':' + s;
    // "Hide for today" hides the kind of banner it was pressed on (the key is the day and that kind)
    if (HOST === 'web' && s === 'local' && dbWhy === 'nodb') return riskHidden === day + ':nodb' ? '' : 'nodb';   // the site's database isn't connected yet
    if (HOST !== 'web' && s === 'local' && freshHere && dbWhy && dbWhy !== 'none') return riskHidden === day + ':fresh' ? '' : 'fresh';   // not hidden for the day: it's not his plan
    return riskHidden === hideKey || (s === 'local' && prefs.riskHide === hideKey) ? '' : s;
  }
  function riskHtml() {
    // Settings says it all in its own section, so the banner stays off that page
    var k = currentView() === 'settings' ? '' : riskKind(), t = T_();
    riskShown = k;
    if (!k) return '<div id="risk"></div>';
    return '<div id="risk"><section class="risk ' + svClass(k === 'fresh' || k === 'nodb' ? 'local' : k) + '" role="status" aria-labelledby="riskT"><div class="risk-h">' + ICON_WARN + '<h2 id="riskT">' + esc(t.riskH[k]) + '</h2></div>' +
      '<p>' + esc(t.riskP[k]) + '</p><div class="row"><button type="button" class="btn primary" data-act="bk-copy">' + esc(t.bkCopy) + '</button>' +
      (k === 'local' || k === 'slow' || k === 'retry' || k === 'fresh' || k === 'nodb' ? '<button type="button" class="btn quiet" data-act="risk-hide" data-k="' + k + '">' + esc(t.riskHide) + '</button>' : '') + '</div></section></div>';
  }
  function chipUpdate() {
    var brand = $('.brand'), el = $('#saveChip');
    if (!brand) return;
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.id = 'saveChip'; el.setAttribute('data-act', 'save-info'); brand.appendChild(el); }
    var t = T_(), s = syncStatus(), cls = svClass(s);
    el.className = 'save-chip ' + cls;
    el.innerHTML = (cls === 'ok' || cls === 'busy' ? ICON_CLOUD : ICON_WARN) + '<span>' + esc(t.sv[s]) + '</span>';
    el.setAttribute('aria-label', t.svAria(t.sv[s]));
  }
  // after anything that changes where progress stands: the chip, and the banner if it should now show or go
  function renderSave() {
    chipUpdate();
    var k = currentView() === 'settings' ? '' : riskKind(), host = $('#risk');
    if (host && k !== riskShown) host.outerHTML = riskHtml();
    var sec = $('#saveNow');
    if (sec) sec.innerHTML = saveNowHtml();
  }
  function fmtTime(ms) {
    var d = new Date(ms), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'), ap = h < 12 ? 'AM' : 'PM';
    h = h % 12 || 12;
    return prefs.lang === 'en' ? h + ':' + m + ' ' + ap : h + ':' + m + (ap === 'AM' ? ' الصبح' : ' بالليل');
  }
  function saveNowHtml() {
    var t = T_(), s = syncStatus(), acct = storeKind === 'db' && docRef ? 'connected' : dbWhy || (dbWait ? 'waiting' : 'off');
    return '<span class="sv-dot ' + svClass(s) + '" aria-hidden="true"></span><span class="lbl">' + esc(t.sv[s]) + '<small>' + esc(t.svT[s](s === 'saved' && lastSaved ? fmtTime(lastSaved) : '')) + '</small>' +
      '<small class="sv-why">' + esc(t.svWhy(t.svAcct[acct] || acct, lsOk)) + '</small></span>';
  }
  function saveSectionHtml() {
    var t = T_();
    var h = '<h3 class="set-h" id="saveSec">' + esc(t.svH) + '</h3><div class="set-list">';
    h += '<div class="set-row sv-now" id="saveNow">' + saveNowHtml() + '</div>';
    h += '<div class="set-row"><span class="lbl">' + esc(t.bkH) + '<small>' + esc(t.bkSub) + '</small></span><button type="button" class="btn" data-act="bk-copy">' + esc(t.bkCopy) + '</button></div>';
    if (backupShow) h += '<div class="set-row col"><span class="lbl"><small>' + esc(t.bkManual) + '</small></span><textarea class="bk-code" id="bkOut" readonly rows="4" dir="ltr">' + esc(backupShow) + '</textarea></div>';
    h += '<div class="set-row col"><label class="lbl" for="bkIn">' + esc(t.bkInH) + '<small>' + esc(t.bkInSub) + '</small></label>' +
      '<textarea class="bk-code" id="bkIn" rows="3" dir="ltr" placeholder="' + esc(t.bkInPh) + '" spellcheck="false" autocomplete="off"></textarea>' +
      '<div class="row"><button type="button" class="btn" data-act="bk-restore"' + (decided ? '' : ' disabled') + '>' + esc(t.bkRestore) + '</button></div></div>';
    return h + '</div>';
  }
  // the backup: the whole saved state as one line of plain base64 (no characters a chat app would turn into formatting)
  function backupCode() {
    var json = JSON.stringify(state || blankState());
    return 'SEIFCUT1:' + btoa(unescape(encodeURIComponent(json)));
  }
  function readBackup(txt) {
    var m = /SEIFCUT1:\s*([A-Za-z0-9+\/=\s]+)/.exec(String(txt || ''));
    if (!m) return null;
    try { var o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g, ''))))); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
  }
  function copyBackup() {
    var code = backupCode(), t = T_();
    function manual() {
      backupShow = code; prefs.view = 'settings'; savePrefs(); render();
      var ta = $('#bkOut'); if (ta) { try { ta.scrollIntoView({ block: 'center' }); ta.focus(); ta.select(); } catch (e) { } }
    }
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) { manual(); return; }
      navigator.clipboard.writeText(code).then(function () { backupShow = ''; toast(t.bkCopied); }, manual);
    } catch (e) { manual(); }
  }
  function restoreBackup() {
    var t = T_(), el = $('#bkIn'), raw = readBackup(el ? el.value : '');
    if (!raw) { toast(t.bkBad); if (el) el.focus(); return; }
    var bak = normState(raw);
    prune(bak);
    var cur = state || blankState(), m = mergeStates(cur, bak, bak);
    state = m;
    commit();
    var w = Object.keys(bak.wt).filter(function (k) { return bak.wt[k] > 0; }).length, e = Object.keys(bak.ex).filter(function (k) { return bak.ex[k]; }).length;
    backupShow = ''; render(); toast(t.bkDone(w, e));
  }
  function autoMode() {
    if (state && state.mode === 'new' && state.start && diffDays(parseYmd(state.start), clock().day) >= 0) {
      state.mode = 'ongoing'; commit();
      if (prefs.view === 'start') { prefs.view = 'plan'; savePrefs(); }
    }
  }

  // ---------- swaps and replacements: which version of the plan each day uses ----------
  function sameArr(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function permArr() { return state && state.sw && state.sw.perm ? state.sw.perm : ENG.defaultArr(); }
  function arrFor(k) { var w = state && state.sw && state.sw.wk[k]; return w && w.arr ? w.arr : permArr(); }
  function storeFor(k) { var w = state && state.sw && state.sw.wk[k]; return w && w.store ? w.store : {}; }
  // a meal can't be swapped once it has been eaten (Sunday and Tuesday dinners once the 7 PM cooking starts)
  function lockMin(slot, d) {
    if (slot === 'D' && (d === 0 || d === 2)) return META.days[d].blocks[3].win[0];
    return META.days[d].blocks[SWD.block[slot][d]].win[1];
  }
  function isOpen(k, slot, d) {
    var c = clock(), cur = ymd(sundayOf(c.day));
    if (k !== cur) return k > cur;
    if (d !== c.dow) return d > c.dow;
    return c.m < lockMin(slot, d);
  }
  // "just this meal" replacements: the 7 PM cooking shares one key with the meals it makes
  function mealKey(k, d, bi, arr) {
    var ck = cookFor(k);
    if ((d === 0 && bi === 3) || (d === 1 && bi === 6 && ck.mon === 'ahead') || (d === 0 && bi === 6 && ENG.recipeAt('D', 0, arr) === 'L' && !altAt(k, 0, 6, arr))) return k + '|sun7';
    // (Nov 25: Tuesday's dinner is made at dinner time, so it keeps its own key)
    if ((d === 2 && bi === 3) || (d === 3 && bi === 6 && ck.wed === 'ahead')) return k + '|tue7';
    return k + '|' + d + '-' + bi;
  }
  function subMap(S, mk) {
    var s = state && state.sub ? state.sub : blankSub();
    var m = Object.assign({}, s.perm, s.wk[S] || {}, mk ? s.meal[mk] || {} : {});
    Object.keys(m).forEach(function (g) { if (m[g] === 'orig') delete m[g]; });
    return m;
  }
  // Dec 3: a replacement is bought (or taken from home) fresh for its meal, not bagged with Saturday's food, when it was
  // picked for that one meal (or one line of the list), picked for the week or for good after that week's food was bagged
  // (Saturday's bagging), or when the food is bought day by day. Its card says so: from the fridge, no thawing.
  function bagCut(S) { var bl = META.days[6].blocks[2]; return tsAt(parseYmd(S), bl && bl.win ? bl.win[0] : 840); }
  function subFresh(S, mk) {
    var s = state && state.sub, out = [];
    if (!s) return out;
    var m = (mk && s.meal[mk]) || {}, w = s.wk[S] || {}, at = s.at || {}, cut = bagCut(S), eff = Object.assign({}, s.perm, w, m);
    Object.keys(eff).forEach(function (g) {
      if (!eff[g] || eff[g] === 'orig') return;
      if (m[g] != null || buyDay()) { out.push(g); return; }
      var t = w[g] != null ? at[S + '|' + g] : at['*|' + g];
      if (t && t > cut) out.push(g);
    });
    return out;
  }
  // (Dec 24) The chicken top-up of the week bought in shop S: how many grams bigger each of its chicken pieces is, to
  // put back the protein that week's replacements leave out (ENG.topUp). It goes by the replacements in place when
  // that week's chicken was bought and cut: one picked after Saturday's bagging can't make a bagged piece bigger, so
  // the week's make-up makes that one up its usual way. Bought day by day, the chicken is bought for its meal, so
  // every replacement of the week counts.
  var upMemo = {};
  function upFor(S) {
    if (!S || !state) return 0;
    var m = subMap(S, null);
    if (!buyDay()) subFresh(S, null).forEach(function (g) { delete m[g]; });
    var key = JSON.stringify(m);
    return upMemo[key] != null ? upMemo[key] : (upMemo[key] = ENG.topUp(ENG.resolve(m)));
  }
  // a week's meals use what was bought the Saturday before; Saturday's shopping and bagging use that day's shop
  function ctxFor(k, d, bi, arr) {
    arr = arr || arrFor(k);
    var shop = d === 6 && (bi === 1 || bi === 2);
    var S = shop ? addK(k, 6) : addK(k, -1), mk = shop ? null : mealKey(k, d, bi, arr);
    return { k: k, d: d, bi: bi, arr: arr, store: storeFor(k), shopK: S, mk: mk, map: subMap(S, mk), fresh: shop ? [] : subFresh(S, mk), next: addK(k, 7) };
  }
  // altOv: another meal to show there (its id, or '' for the plan's), instead of the one picked
  function blockAt(lang, k, d, bi, arr, altOv) {
    var x = ctxFor(k, d, bi, arr), mk = null, cat = META.days[d].blocks[bi].cat, meal = cat === 'meal', eggPlus = 0;
    var al = !meal ? null : altOv !== undefined ? (altOv && ENG.altDef(ENG.altSlot(d, bi), altOv) ? altOv : null) : altAt(k, d, bi, x.arr);
    // another meal is never changed to make up for something: the other meals make up for it
    if (meal && !al && (!arr || sameArr(arr, arrFor(k)))) mk = mkWeek(k).byMeal[d + '-' + bi] || null;
    // the wake-up card boils breakfast's eggs: one more when the week's make-up adds an egg to breakfast
    if (cat === 'wake' && (!arr || sameArr(arr, arrFor(k))) && SWD.block.B[d] != null) { var bm = mkWeek(k).byMeal[d + '-' + SWD.block.B[d]]; eggPlus = bm && bm.e > 0 ? bm.e : 0; }
    var b = ENG.dayBlock(lang, d, bi, { arr: x.arr, perm: arrFor(x.next), store: x.store, subs: ENG.freshen(ENG.resolve(x.map), x.fresh), up: upFor(x.shopK), mk: mk, skip: meal ? skipFor(k, d, bi, x.arr, al) : null, eggPlus: eggPlus,
      drop: meal || cat === 'prep' ? dropFor(k, d, bi) : null,
      cook: cookFor(k), cookNext: buyCookFor(x.next), alt: al, sunAlt: d === 0 && bi === 3 && !!altAt(k, 0, SWD.block.D[0], x.arr),
      tueAlt: d === 2 && bi === 3 && !!altAt(k, 2, SWD.block.D[2], x.arr),
      wakeAlt: cat === 'wake' && SWD.block.B[d] != null ? altAt(k, d, SWD.block.B[d], x.arr) : null,
      riceAlt: (d === 1 || d === 3) && bi === 8 && !!altAt(k, d, 6, x.arr),
      snackAlt: (d === 1 || d === 3) && bi === 2 ? altAt(k, d, 4, x.arr) : null });
    if (b.mkWake) b.mk = { items: [b.mkWake], kcal: 0 };
    if (cat === 'exercise' && !META.days[d].blocks[bi].bike) b = applyEx(b, lang);
    // Dec 15: that day's workouts at another time of it
    if (state && state.exAt) b = tmFix(b, lang, addK(k, d), d, bi);
    b._x = x;
    return b;
  }
  // what isn't being bought this week (Nov 22): the foods it takes off this card, which starts after the mark
  function dropFor(k, d, bi) {
    var nb = state && state.nobuy ? state.nobuy[k] : null, out = [];
    if (!nb || offDay(k, d)) return null;
    var st = d * 1440 + META.days[d].blocks[bi].win[0];
    Object.keys(nb).forEach(function (g) { var x = nb[g]; if (st > x.a && (x.u < 0 || st < x.u)) out.push(g); });
    return out.length ? out : null;
  }
  // the lines of a meal marked "I didn't have it" (only while that day still has the same recipe)
  function recipeKey(d, bi, arr) { var sl = ENG.slotOf(d, bi); return sl ? ENG.recipeAt(sl, d, arr) : '-'; }
  // alt: the other meal shown there (its lines are its own)
  function skipFor(k, d, bi, arr, alt) {
    var x = state && state.skip ? state.skip[k + '|' + d + '-' + bi] : null;
    return x && x.x.length && x.r === (alt ? 'A' + alt : recipeKey(d, bi, arr || arrFor(k))) ? x.x : null;
  }
  // ---------- another meal, just this once: picked for one lunch or dinner at home, while that day has the same recipe.
  // The shopping lists stay as the plan has them; the week's make-up makes up the difference in the other meals.
  var altForce = null;    // {week|day-card: id or ''}: what to show there for a moment (what a choice needs that the list hasn't)
  function altRaw(k, d, bi, arr) {
    var x = state && state.alt ? state.alt[k + '|' + d + '-' + bi] : null, sl;
    if (!x || !x.id || !(sl = ENG.altSlot(d, bi)) || !ENG.altDef(sl, x.id)) return null;
    return x.r === recipeKey(d, bi, arr || arrFor(k)) ? x.id : null;
  }
  // what the cards show; buying goes by the plan's meal
  function altAt(k, d, bi, arr) {
    var key = k + '|' + d + '-' + bi;
    if (altForce && Object.prototype.hasOwnProperty.call(altForce, key)) return altForce[key] || null;
    return cookBuy > 0 ? null : altRaw(k, d, bi, arr);
  }
  function altSig(k) {
    var o = {};
    if (state && state.alt) Object.keys(state.alt).forEach(function (key) { if (key.slice(0, 10) === k && state.alt[key].id) o[key] = state.alt[key]; });
    return o;
  }
  // the other meals that can be picked there: not the plan's own meal that day, and each one once
  // Dec 3: every meal has others (the office dinner when it is cooked that evening, not the box from the evening before)
  function altAny(k, d, bi) {
    var sl = ENG.altSlot(d, bi);
    if (!sl || (sl === 'O' && cookFor(k)[d === 1 ? 'mon' : 'wed'] === 'ahead')) return false;
    return ENG.altList(sl).length > 0;
  }
  function altChoices(k, d, bi) {
    var sl = ENG.altSlot(d, bi), arr = arrFor(k), r = sl && SWD.def[sl] ? ENG.recipeAt(sl, d, arr) : null, map = ctxFor(k, d, bi, arr).map, seen = {}, out = [];
    if (!altAny(k, d, bi)) return out;
    seen[stripTags(blockAt('en', k, d, bi, null, '').title)] = 1;
    ENG.altList(sl).forEach(function (A) {
      if (A.r && A.r === r && !A.subs) return;
      if (A.r && A.r === r && Object.keys(A.subs).every(function (g) { return map[g] === A.subs[g]; })) return;
      var ttl = stripTags(blockAt('en', k, d, bi, null, A.id).title);
      if (seen[ttl]) return;
      seen[ttl] = 1; out.push(A);
    });
    return out;
  }
  // Dec 3: what a meal is made of that a week can have too much of: fish (more fish meals than the plan's week has),
  // tuna (cans) and red meat
  var GROUP_FISH = { sar: 1, mac: 1, tun: 1, shr: 1, til: 1 }, NOT_FISH = { 'shr.chicken': 1, 'shr.chkplain': 1, 'shr.chkbone': 1, 'shr.chkthigh': 1, 'shr.chkleg': 1, 'shr.beef': 1 };
  function mealGroups(b, map, A) {
    var g = { fish: 0, tun: 0, red: 0 }, subs = Object.assign({}, map || {}, (A && A.subs) || {});
    (b.body || []).forEach(function (e) {
      if (e.t !== 'table' || !e.tags) return;
      e.tags.forEach(function (tg) {
        tagList(tg).forEach(function (t) {
          if (GROUP_FISH[t] && !NOT_FISH[subs[t] ? t + '.' + subs[t] : t]) g.fish = 1;
          if (t === 'tun') g.tun = 1;
          // (Dec 10: lean beef in place of the chicken or the shrimp, or of half of it, is red meat too)
          if (t === 'bef' || (subs[t] && (ENG.altOf(t, subs[t]) || {}).red)) g.red = 1;
        });
      });
    });
    return g;
  }
  // the week's meals as they are (eaten, picked, replaced), without one of them; a meal not followed doesn't count
  function weekGroups(k, skipD, skipBi) {
    var tot = { fish: 0, tun: 0, red: 0 };
    for (var d = 0; d < 7; d++) {
      if (offDay(k, d)) continue;
      var dk = ymd(addDays(parseYmd(k), d));
      META.days[d].blocks.forEach(function (mb, bi) {
        if (mb.cat !== 'meal' || (d === skipD && bi === skipBi) || mealIs(dk, bi) === 2) return;
        var b = blockAt('en', k, d, bi), al = b.alt ? ENG.altDef(ENG.altSlot(d, bi), b.alt) : null, g = mealGroups(b, b._x.map, al);
        tot.fish += g.fish; tot.tun += g.tun; tot.red += g.red;
      });
    }
    return tot;
  }
  function tagSet(b) {
    var o = {};
    (b.body || []).forEach(function (e) { if (e.t === 'table' && e.tags) e.tags.forEach(function (tg) { tagList(tg).forEach(function (t) { if (t !== 'oil' && t !== 'gar') o[t] = 1; }); }); });
    return o;
  }
  // the other meals in the order closest to the plan's (calories, protein, fat, fibre, what's in it), and the ones left
  // out because, with the rest of the week, they would make it too much of something
  // (any, Dec 4: a meal already had: none is left out, it's what was eaten)
  function altRanked(k, d, bi, any) {
    var sl = ENG.altSlot(d, bi), x = ctxFor(k, d, bi), subs = ENG.resolve(x.map), caps = SWD.caps || {}, wk = weekGroups(k, d, bi);
    var plan = blockAt('en', k, d, bi, null, ''), pv = ENG.nutOf(plan, subs), pt = tagSet(plan), ok = [], held = [];
    altChoices(k, d, bi).forEach(function (A) {
      var b = blockAt('en', k, d, bi, null, A.id), g = mealGroups(b, x.map, A), why = [];
      ['fish', 'tun', 'red'].forEach(function (n) { if (g[n] && caps[n] != null && wk[n] + 1 > caps[n]) why.push(n); });
      if (why.length && !any) { held.push({ A: A, why: why }); return; }
      var v = ENG.nutOf(b, Object.assign({}, subs, A.subs ? ENG.altSubs(sl, A.id) : {})), ct = tagSet(b), both = 0, all = {};
      Object.keys(pt).concat(Object.keys(ct)).forEach(function (t) { all[t] = 1; });
      Object.keys(ct).forEach(function (t) { if (pt[t]) both++; });
      var s = Math.abs(v[0] - pv[0]) / Math.max(pv[0], 100) + 1.2 * Math.abs(v[1] - pv[1]) / Math.max(pv[1], 10) +
        0.4 * Math.abs(v[2] - pv[2]) / Math.max(pv[2], 8) + 0.3 * Math.abs(v[3] - pv[3]) / Math.max(pv[3], 4) - 0.5 * both / Math.max(1, Object.keys(all).length);
      ok.push({ A: A, s: s });
    });
    ok.sort(function (a, b) { return a.s - b.s; });
    return { ok: ok.map(function (o) { return o.A; }), held: held, caps: caps };
  }
  // Dec 3: what the other meals picked from today on need: to buy (not on the list), and what the plan's meal needed and
  // they don't
  function altBuyHtml() {
    if (!state || !state.alt) return '';
    var t = T_(), en = prefs.lang === 'en', wk = weekKeys(), ks = [wk.cur, wk.next], items = [];
    Object.keys(state.alt).sort().forEach(function (key) {
      var m = /^(\d{4}-\d{2}-\d{2})\|(\d)-(\d+)$/.exec(key);
      if (!m || ks.indexOf(m[1]) < 0) return;
      var k = m[1], d = +m[2], bi = +m[3], id = altRaw(k, d, bi);
      if (!id || offDay(k, d) || !altOpen(k, d, bi)) return;
      var ex = altExtra(k, d, bi, id), sp = altExtra(k, d, bi, '', altNeedMap(k, d, bi, id)), b = blockAt(prefs.lang, k, d, bi);
      if (!ex.length && !sp.length) return;
      var li = function (x) { return '<li>' + esc(x.name) + (en && x.ar ? ' <bdi class="ar" lang="ar" dir="rtl">' + esc(x.ar) + '</bdi>' : '') + (x.amt ? ' · ' + esc(x.amt) : '') + '</li>'; };
      items.push('<li><b>' + esc(fmtDate(addDays(parseYmd(k), d)) + ' · ' + t.slot[ENG.altSlot(d, bi)]) + ':</b> ' + esc(stripTags(b.title)) +
        (ex.length ? '<p class="note">' + esc(t.altBuyTo) + '</p><ul>' + ex.map(li).join('') + '</ul>' : '') +
        (sp.length ? '<p class="note">' + esc(t.altBuyNo) + '</p><ul>' + sp.map(li).join('') + '</ul>' : '') + '</li>');
    });
    return items.length ? '<section class="chart-card alt-buy" aria-labelledby="abH"><h3 class="sec-t" id="abH">' + esc(t.altBuyH) + '</h3><ul class="ab">' + items.join('') + '</ul></section>' : '';
  }
  // Dec 4: another meal can be picked, or taken back, for any meal from last week on (since the plan began): for one
  // already had, the meals still ahead make up the difference
  function altCan(k, d, bi) {
    if (!YMD.test(k) || k < addK(weekKeys().cur, -7)) return false;
    return !(state && state.start && ymd(addDays(parseYmd(k), d)) < state.start);
  }
  // is that meal still ahead (what another meal needs is still to be bought): until that meal is over
  function altOpen(k, d, bi) {
    var c = clock(), cur = ymd(sundayOf(c.day));
    if (k !== cur) return k > cur;
    if (d !== c.dow) return d > c.dow;
    return c.m < META.days[d].blocks[bi].win[1];
  }
  // what a meal needs, card by card, as the shopping list counts it (Sunday's dinner is cooked on the 7 PM card)
  function altNeedMap(k, d, bi, id) {
    var key = k + '|' + d + '-' + bi, keepF = altForce, cards = [[d, bi]], out = {};
    if ((d === 0 || d === 2) && bi === SWD.block.D[d]) cards.push([d, 3]);   // Sunday's soup and Tuesday's chicken are cooked at 7 PM
    altForce = {}; altForce[key] = id || '';
    cookBuy++;
    try {
      cards.forEach(function (c) {
        if (!blockShown(k, c[0], c[1])) return;
        var b = blockAt('en', k, c[0], c[1]);
        if (b.hidden) return;
        var A = b.alt ? ENG.altDef(b.slot, b.alt) : null, map = Object.assign({}, b._x.map, (A && A.subs) || {});
        ENG.needsOf(b).forEach(function (n) {
          var nk = n.id + '.' + (map[n.id] || ''), x = out[nk] || (out[nk] = { id: n.id, map: map, n: 0, g: 0, m: 0, s: 0 });
          x.n += n.n; x.g += n.g || 0;
          if (n.sz === 's') x.s += n.n; else if (n.sz === 'm') x.m += n.n;
        });
      });
    } finally { altForce = keepF; cookBuy--; }
    return out;
  }
  // what picking meal id there needs on top of the shopping list: [{name, ar, amt}]
  var ALT_G = { qar: 1, ray: 1, shr: 1, sar: 1, mac: 1, alm: 1 };
  function altExtra(k, d, bi, id, plan) {
    var A = altNeedMap(k, d, bi, id), P = plan || altNeedMap(k, d, bi, ''), t = T_(), out = [], en0 = prefs.lang === 'en';
    function row9(nk) { var b9 = ENG.BUY[A[nk].id]; return b9 ? b9.row : 100; }
    Object.keys(A).sort(function (a, b) { return row9(a) - row9(b); }).forEach(function (nk) {
      var a = A[nk], p = P[nk] || { n: 0, g: 0, m: 0, s: 0 }, id2 = a.id;
      var x = { k: k, id: id2, own: true, map: a.map, alt: a.map[id2] || '', n: 0, g: 0, m: 0, s: 0, pcs: [], frz: false, night: false };
      // Dec 3: a food the plan's list never has (green beans, tahini...): its name and grams, and how it is sold
      if (!ENG.BUY[id2]) {
        var gx = a.g - p.g, gi = ING[id2] || {}, pk = gi.buy && (en0 ? gi.buy.pack : gi.buy.packA);
        if (gx > 0 && gi.en) out.push({ name: en0 ? gi.en : gi.ar, ar: en0 ? gi.ar : '', amt: gx + (en0 ? ' g' : ' جرام') + (pk ? (en0 ? ' (sold in ' + pk + ')' : ' (بيتباع ' + pk + ')') : '') });
        return;
      }
      if (id2 === 'tom' || id2 === 'oni') { x.m = Math.max(0, a.m - p.m); x.s = Math.max(0, a.s - p.s); x.n = x.m + x.s; if (!x.n) return; }
      else if (ALT_G[id2] && a.g) { x.g = a.g - p.g; if (x.g <= 0) return; x.n = 1; }
      else { x.n = a.n - p.n; if (x.n <= 0) return; }
      var bp = buyParts(x), nm = stripTags(bp.name).split(/,|،/)[0].trim();
      // "1 small baladi lemon" says what it is
      if (id2 === 'lem') out.push({ name: stripTags(bp.amt), ar: '', amt: '' });
      else out.push({ name: nm, ar: bp.ar ? stripTags(bp.ar).split(/,|،/)[0].trim() : '', amt: id2 === 'gar' ? t.garN(x.n) : stripTags(bp.amt) });
    });
    return out;
  }
  function altExtraText(list) {
    var en = prefs.lang === 'en';
    return list.map(function (x) { return x.name + (x.amt ? ' ' + x.amt : ''); }).join(en ? ', ' : '، ');
  }
  // a skipped line's name for "Because of": the ingredient as it is in that meal
  function skipName(key, map) {
    var t = T_(), base = key.replace(/#\d+$/, '');
    // Nov 26: the extra tomato is the extra pepper or carrot when one is in its place
    if (base === 'x-tom' && map && map.tom && ENG.altOf('tom', map.tom)) return ENG.fill(prefs.lang === 'en' ? '⟦tom.x⟧' : '⟦tom.xA⟧', prefs.lang, ENG.resolve(map), {});
    if (t.kind[base]) return t.kind[base];
    return base.split('+').map(function (g) {
      if (!ING[g]) return g;
      var a = map && map[g] ? ENG.altOf(g, map[g]) : null, n = (a ? altName(a) : baseName(g)).replace(/ \(.*\)$/, '');
      return prefs.lang === 'en' ? n.charAt(0).toLowerCase() + n.slice(1) : n;
    }).join(prefs.lang === 'en' ? ' and ' : ' و');
  }
  // ---------- the week's make-up: what a replacement gives less of comes back in other home meals that week ----------
  // A pure function of the saved state (never of the clock), so it stays the same as the week goes by. After a change in
  // the middle of a week, the meals already eaten keep what they had (state.mk[week].fx) and only later meals change;
  // what that week can't make up any more is made up the week after.
  // Food eaten on top of the plan (Dec 9): something that is on no card, with its calories (state.xtra[day][id]). It
  // marks no meal as not followed. Its calories count against its week: the meals still ahead give less for them, what
  // those can't take goes on to the week after, and Progress shows it next to the weigh-ins. One added with "leave the
  // meals as they are" (h) changes no meal: it only shows, on the day and on Progress.
  function xtList(dateK) {
    var o = state && state.xtra && state.xtra[dateK], out = [];
    if (o) Object.keys(o).sort().forEach(function (id) { var x = o[id]; if (x && x.k > 0) out.push({ id: id, n: x.n || '', k: x.k, h: x.h === 1 }); });
    return out;
  }
  function xtDay(dateK) { return xtList(dateK).reduce(function (a, x) { return a + x.k; }, 0); }
  // the part of a day's extra food that the meals are to make up for
  function xtDayMk(dateK) { return xtList(dateK).reduce(function (a, x) { return a + (x.h ? 0 : x.k); }, 0); }
  // does a day's extra food count in its week: not on a day off the plan (nothing of that day is made up), nor before Day 1
  function xtCounts(dateK) { return !offOn(dateK) && !(state && state.start && dateK < state.start); }
  // week k's extra food that its meals are to make up for, a day at a time: [{k: the day, d: its day of the week, kcal}]
  function xtWeek(k) {
    var out = [];
    for (var d = 0; d < 7; d++) { var dk = addK(k, d), n = xtCounts(dk) ? xtDayMk(dk) : 0; if (n) out.push({ k: dk, d: d, kcal: n }); }
    return out;
  }
  // week k's extra food that the meals were left as they are for: its calories
  function xtHeldK(k) {
    var n = 0;
    for (var d = 0; d < 7; d++) { var dk = addK(k, d); if (xtCounts(dk)) n += xtDay(dk) - xtDayMk(dk); }
    return n;
  }
  var mkCache = {}, mkCacheN = 0;
  // (Dec 24) From the week of Dec 27 the week's make-up keeps every day at least as full as the plan's lightest day
  // (ENG.balanceWeek's dayFloor). Earlier weeks keep the make-up they were shown with.
  var FLOOR_FROM = '2026-12-27';
  function mkSig(k) {
    var s = state || {}, sk = {};
    if (s.skip) Object.keys(s.skip).forEach(function (key) { if (key.slice(0, 10) === k) sk[key] = s.skip[key]; });
    var nb = s.nobuy && s.nobuy[k] ? s.nobuy[k] : null;
    var off = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return offDay(k, d); }).join('');
    return JSON.stringify([k, arrFor(k), arrFor(addK(k, 7)), storeFor(k), s.sub || null, s.mk && s.mk[k] || null, sk, !!(s.mkHold && s.mkHold[k]), off, cookSig(k), cookSig(addK(k, 7)), altSig(k), nb, xtWeek(k).map(function (x) { return x.d + ':' + x.kcal; }).join(), upFor(addK(k, -1)), buyDay()]);
  }
  function holdOn(k) { return !!(state && state.mkHold && state.mkHold[k]); }
  // Dec 4: a week that is over and was changed afterwards is shut: every meal of it keeps what it was shown with
  // (state.mk[k].at is the week's end), and what it still owes, short or over, goes on to the week after it
  var WEEK_END = 10080;
  function mkShut(k) { var a = state && state.mk ? state.mk[k] : null; return !!(a && a.at >= WEEK_END); }
  function mkCarries(prev) { return !!(state && state.mk && state.mk[prev]) && (!holdOn(prev) || mkShut(prev)); }
  function mkWeek(k, noCarry) {
    var prev = addK(k, -7), carryOn = !noCarry && mkCarries(prev), wide = holdOn(k), skips = [], drops = {};
    var sig = mkSig(k) + (carryOn ? mkSig(prev) : '') + (noCarry ? '#' : '');
    if (mkCache[sig]) return mkCache[sig];
    var A = state && state.mk ? state.mk[k] || null : null, arr = arrFor(k), meals = [], alts = {}, altMeals = [];
    var xt = xtWeek(k), xk = xt.reduce(function (a, x) { return a + x.kcal; }, 0);
    for (var d = 0; d < 7; d++) META.days[d].blocks.forEach(function (mb, bi) {
      if (mb.cat !== 'meal') return;
      var id = d + '-' + bi, start = d * 1440 + mb.win[0], x = ctxFor(k, d, bi, arr), subs = ENG.resolve(x.map), past = !!(A && start <= A.at);
      var o = { arr: arr, perm: arrFor(x.next), store: x.store, subs: {} };
      var m = { id: id, d: d, bi: bi, start: start, base: ENG.nutOf(ENG.dayBlock('en', d, bi, o), {}), levers: [] };
      Object.keys(x.map).forEach(function (g) { alts[g + '.' + x.map[g]] = 1; });
      var f = past && A.fx ? A.fx[id] : null, off = offDay(k, d), al = off ? null : altRaw(k, d, bi, arr), sk = off ? null : skipFor(k, d, bi, arr, al), dr = dropFor(k, d, bi);
      if (sk) skips.push({ d: d, keys: sk, map: x.map });
      (dr || []).forEach(function (g) { drops[g] = x.map; });
      if (al) altMeals.push({ d: d, bi: bi, slot: ENG.altSlot(d, bi), id: al });
      // a day off the plan counts as planned: nothing on it is made up, and it makes nothing up (not even what it once had)
      if (off) m.cur = m.base.slice();
      else if (f) { m.cur = f.v.slice(); m.fixed = f.m || 0; }
      else {
        o.subs = subs; o.skip = sk; o.alt = al; o.drop = dr; o.up = upFor(x.shopK);
        var cb = ENG.dayBlock('en', d, bi, o), slot = past || al ? null : ENG.mkLever(d, bi, wide);
        m.cur = ENG.nutOf(cb, subs);
        if (slot) m.levers = ENG.leversOf(cb, subs, slot, wide, dr);
      }
      meals.push(m);
    });
    // what the week before could not make up any more (a change too late in that week, or made after it) is made up here
    var carry = null;
    if (carryOn) {
      var P = mkWeek(prev, true), cv = mkCarryV(k);
      if (Math.abs(cv[0]) >= 1 || cv.some(function (x, i) { return i > 0 && x > 1e-6; })) { carry = { need: cv, kcal: cv[0], xk: P.xtra.length && cv[0] > 0 ? cv[0] : 0 }; P.alts.forEach(function (a) { alts[a] = 1; }); skips = P.skips.concat(skips); altMeals = P.altMeals.concat(altMeals); Object.keys(P.drops || {}).forEach(function (g) { if (!drops[g]) drops[g] = P.drops[g]; }); if (cv[0] > 0) xt = P.xtra.concat(xt); }
    }
    // (Dec 9) what was eaten on top of the plan this week: the meals still ahead give that much less, as far as they can
    var r = ENG.balanceWeek(meals, 7, carry, xk, { dayFloor: k >= FLOOR_FROM });
    meals.forEach(function (m) { if (m.fixed) r.byMeal[m.id] = m.fixed; });
    r.meals = meals; r.alts = Object.keys(alts); r.carried = !!carry; r.skips = skips; r.altMeals = altMeals; r.drops = drops; r.k = k; r.xtra = xt;
    if (++mkCacheN > 60) { mkCache = {}; mkCacheN = 1; }
    return (mkCache[sig] = r);
  }
  // Dec 4: what week k gets from the week before it (kcal over, then what each nutrient is short), or null. A shut week
  // keeps giving what it gave until it was shut (adj), so only a change made in it afterwards moves what this week makes up.
  function mkCarryV(k) {
    var prev = addK(k, -7);
    if (!mkCarries(prev)) return null;
    var P = mkWeek(prev, true), v = P.resid.need.slice(), adj = mkShut(prev) ? state.mk[prev].adj : null;
    v[0] = P.resid.kcal;
    if (adj) for (var i = 0; i < v.length; i++) v[i] += adj[i] || 0;
    return v;
  }
  // is something left over that this week's meals could not make up
  function mkLeft(W) { return !!(W.resid.kcal || W.resid.need.some(function (x) { return x > 0; })); }
  function mkSame(a, b) {
    function sig(W) { return JSON.stringify(W.meals.map(function (m) { return [m.id, m.cur.map(function (x) { return Math.round(x * 100); }), m.levers.length, m.fixed != null]; })); }
    return sig(a) === sig(b);
  }
  // call after a change, before commit: if this week's meals changed, the ones already eaten keep what they had.
  // touched: the meals the change is about (a line not had, a replacement made at that meal): they count as they are now.
  // tk (Dec 4): the week of the touched meals. A change in last week, made afterwards, shuts it (shutWeek): its meals keep
  // what they had, and the difference goes on to this week's meals still ahead.
  function anchorMk(before, touched, tk) {
    var k = weekKeys().cur, c = clock(), now = c.dow * 1440 + c.m;
    shutWeek(addK(k, -7), before, tk === addK(k, -7) ? touched : null);
    if (tk && tk !== k) touched = null;
    var old = withState(before, function () { return mkWeek(k); }), nw = mkWeek(k);
    if (!(touched && touched.length) && mkSame(old, nw) && JSON.stringify(old.byMeal) === JSON.stringify(nw.byMeal)) return;
    var fx = mkFix(k, old, touched, now);
    if (!state.mk) state.mk = {};
    state.mk[k] = { at: now, fx: fx };
  }
  // Dec 4: last week is over. When a change made now moves what its meals had (a line not had, another meal, a
  // replacement or a day off the plan, marked afterwards), every meal of it keeps what it was shown with (the touched
  // ones: what they have now), and what that leaves short or over is made up in this week's meals still ahead.
  function shutWeek(k, before, touched) {
    var old = withState(before, function () { return mkWeek(k); }), nw = mkWeek(k);
    if (!(touched && touched.length) && mkSame(old, nw) && JSON.stringify(old.byMeal) === JSON.stringify(nw.byMeal)) return;
    var adj = mkShut(k) ? state.mk[k].adj || null : null;
    if (!mkShut(k)) {
      // shut now: what the week after it was getting from it stays as it was, so only this change moves that
      var nx = addK(k, 7), b2 = Object.assign({}, before), r0 = withState(before, function () { return mkCarryV(nx); });
      b2.mk = Object.assign({}, before.mk || {});
      b2.mk[k] = { at: WEEK_END, fx: mkFix(k, old, null, WEEK_END) };
      var r1 = withState(b2, function () { return mkCarryV(nx); }) || [];
      adj = r1.map(function (x, i) { return Math.round(((r0 ? r0[i] : 0) - x) * 100) / 100; });
    }
    var fx = mkFix(k, old, touched, WEEK_END);
    if (!state.mk) state.mk = {};
    state.mk[k] = { at: WEEK_END, fx: fx, adj: adj };
  }
  // what week k's meals that start by upTo keep: what they were shown with (old: the week before the change), or for a
  // touched one what it has now, with the make-up it had
  function mkFix(k, old, touched, upTo) {
    var fx = {};
    old.meals.forEach(function (m) {
      if (m.start > upTo) return;
      var mo = old.byMeal[m.id] || null, v;
      if (touched && touched.indexOf(m.id) >= 0) {
        var x = ctxFor(k, m.d, m.bi), subs = ENG.resolve(x.map), al = offDay(k, m.d) ? null : altRaw(k, m.d, m.bi, x.arr);
        if (al) mo = null;
        v = ENG.nutOf(ENG.dayBlock('en', m.d, m.bi, { arr: x.arr, perm: arrFor(x.next), store: x.store, subs: subs, up: upFor(x.shopK), mk: mo, skip: skipFor(k, m.d, m.bi, x.arr, al), drop: dropFor(k, m.d, m.bi), alt: al }), subs);
      } else {
        v = m.cur.slice();
        var av = m.fixed == null ? old.addV[m.id] : null;
        if (av) for (var i = 0; i < v.length; i++) v[i] += av[i];
      }
      fx[m.id] = { v: v.map(function (x) { return Math.round(x * 100) / 100; }), m: mo };
    });
    return fx;
  }
  // does this replacement give less of nutrient n than what it replaces (per calorie when the amount follows the calories)
  function lowers(g, a, n) {
    if (!a) return false;
    var F = DATA.nut.foods, i = DATA.nut.cols.indexOf(n), b0 = F[g], a0 = F[g + '.' + a.id];
    if (!b0 || !a0 || i < 1) return false;
    return a.mode === 'same' ? a0[i] < b0[i] * 0.97 : a0[i] / a0[0] < b0[i] / b0[0] * 0.97;
  }
  function nutList(list) { var t = T_(); return list.map(function (n) { return t.nut[n]; }).join(prefs.lang === 'en' ? ', ' : '، '); }
  // What picking a replacement every week does to a whole week, against the plan's own choice: what the other meals still
  // can't make up (short), and the calories a day the make-up adds (an egg, a can of tuna to put protein back).
  var repShortCache = {};
  function repEffect(g, id) {
    if (!state || id === 'orig') return { short: [], kcal: 0 };
    if ((ENG.altOf(g, id) || {}).one) return { short: [], kcal: 0 };   // one meal at a time: never every week
    var key = JSON.stringify([g, id, state.sub, state.sw]);
    if (repShortCache[key]) return repShortCache[key];
    var k = weekKeys().next;
    function sim(v) {
      var x = clone(state);
      if (v === 'orig') delete x.sub.perm[g]; else x.sub.perm[g] = v;
      Object.keys(x.sub.wk).forEach(function (S) { delIn(x.sub.wk, S, g); });
      Object.keys(x.sub.meal).forEach(function (mk) { delIn(x.sub.meal, mk, g); });
      x.mk = {};
      return withState(x, function () { return mkWeek(k); });
    }
    var w0 = sim('orig'), w1 = sim(id), a = ENG.altOf(g, id);
    return (repShortCache[key] = {
      short: w1.short.filter(function (n) { return w0.short.indexOf(n) < 0 && lowers(g, a, n); }),
      kcal: Math.round((w1.got[0] - w0.got[0]) / 7)
    });
  }
  function repShort(g, id) { return repEffect(g, id).short; }
  function withState(s, fn) { var keep = state; state = s; try { return fn(); } finally { state = keep; } }
  function tidyWeeks() {
    var sw = state.sw, p = permArr();
    Object.keys(sw.wk).forEach(function (k) {
      var w = sw.wk[k];
      if (w.arr && sameArr(w.arr, p)) delete w.arr;
      if (!w.arr && !Object.keys(w.store || {}).length) delete sw.wk[k];
    });
  }
  // After a swap: where the chicken piece, the half can of ful and the chickpeas are now, and what to move.
  function updateStoreTodo(k, oldArr, newArr) {
    var c = clock(), wk = weekKeys(), cur = k === wk.cur, sw = state.sw;
    var satBag = k === wk.next && c.dow === 6 && c.m >= META.days[6].blocks[2].win[0];
    if (!cur && !satBag) return;
    var w = sw.wk[k] || (sw.wk[k] = { store: {} });
    var store = w.store || (w.store = {});
    var o = ENG.swCtx(oldArr, store), n = ENG.swCtx(newArr, {});
    function pend(kind) { for (var i = 0; i < sw.todo.length; i++) if (sw.todo[i].w === k && sw.todo[i].k === kind) return sw.todo[i]; return null; }
    function setTodo(kind, from, to, day, cond) {
      sw.todo = sw.todo.filter(function (x) { return !(x.w === k && x.k === kind); });
      if (from && to && from !== to) sw.todo.push({ k: kind, w: k, d: day, from: from, to: to, cond: !!cond });
    }
    // the lunch chicken piece was bagged on Saturday: fridge if it's for Sunday, freezer otherwise
    var pc = pend('chk');
    if (o.cd !== n.cd || pc) {
      var loc = pc ? pc.from : o.cstore, want = n.cd === 0 ? 'fridge' : 'freezer';
      if (loc === want) { setTodo('chk'); delete store.C; }
      else if (cur && want === 'fridge') { setTodo('chk'); store.C = 'freezer'; }
      else { setTodo('chk', loc, want, n.cd, !cur); delete store.C; }
    }
    if (cur) {
      [['ful', 'B', 'f', 'F'], ['chp', 'L', 'h', 'H']].forEach(function (x) {
        var kind = x[0], slot = x[1], p = x[2], sk = x[3];
        var a1 = o[p + '1'], a2 = o[p + '2'], b2 = n[p + '2'];
        var opened = a1 != null && !isOpen(k, slot, a1), used = a2 != null && !isOpen(k, slot, a2);
        if (!opened || used) { setTodo(kind); delete store[sk]; return; }
        var pt = pend(kind), at = pt ? pt.from : o[p + 'store'];
        // Dec 24: the other half is always in the freezer now; only one an older page put in the fridge has to move
        if (at === 'freezer') { setTodo(kind); delete store[sk]; }
        else { setTodo(kind, at, 'freezer', b2, false); delete store[sk]; }
      });
    }
    if (!Object.keys(store).length && !w.arr) delete sw.wk[k];
  }
  function blockSig(b) { return JSON.stringify([b.title, b.kcal, b.note, b.kcalNote, b.body]); }
  function changedBlocks(before, after) {
    var c = clock(), lang = prefs.lang, out = [];
    for (var i = 0; i < 14; i++) {
      var date = addDays(c.day, i), d = date.getDay(), k = ymd(sundayOf(date)), n = DATA.en.days[d].blocks.length;
      for (var bi = 0; bi < n; bi++) {
        var a = withState(before, function () { return blockSig(blockAt(lang, k, d, bi)); });
        var nb = withState(after, function () { return blockAt(lang, k, d, bi); });
        if (a !== blockSig(nb)) out.push({ k: k, d: d, bi: bi, title: stripTags(nb.title) });
      }
    }
    return out;
  }
  function shortTitle(s) { return s.length > 42 ? s.slice(0, 40).replace(/[\s,:;،]+\S*$/, '') + '…' : s; }
  function afterChange(before, skip) {
    updatedSet = {};
    var ch = changedBlocks(before, state), labels = [], seen = {}, t = T_(), places = {};
    ch.forEach(function (x) {
      updatedSet[x.k + '|' + x.d + '|' + x.bi] = 1;
      places[x.d + '-' + x.bi] = 1;
      if (skip && skip[x.d + '-' + x.bi]) return;
      var l = t.wkLong[x.d] + ': ' + shortTitle(x.title);
      if (!seen[l]) { seen[l] = 1; labels.push(l); }
    });
    return { n: Object.keys(places).length, list: labels.join(prefs.lang === 'ar' ? '؛ ' : '; ') };
  }
  // Nov 29: an "every week" choice tapped by mistake can be taken back from the toast that follows it. Whatever the
  // choice changed (the swaps, the replacements and the one-off ones it cleared, the week's make-up) goes back to how
  // it was just before the tap.
  var undoEvery = null;
  function everyUndo(before) {
    undoEvery = null;
    if (!before || !state) return null;
    var snap = {}, seen = {}, n = 0;
    Object.keys(before).concat(Object.keys(state)).forEach(function (k) {
      if (k === 'updated' || seen[k]) return;
      seen[k] = 1;
      if (JSON.stringify(before[k]) !== JSON.stringify(state[k])) { snap[k] = before[k]; n++; }
    });
    if (!n) return null;
    undoEvery = { id: 'u' + Date.now(), snap: snap };
    return { label: T_().undo, act: 'undo-every', attrs: { 'data-u': undoEvery.id } };
  }
  function finish(msg, act) {
    var ret = sheet && sheet.ret;
    sheet = null; renderSheet();
    pendingFocus = ret || null;
    render();
    toast(msg, act);
  }
  function doSwap(scope) {
    var s = sheet;
    if (!s || s.pick == null) return;
    var slot = s.slot, d = s.d, e = s.pick, wk = weekKeys();
    if (!state) state = blankState();
    var before = clone(state), sw = state.sw;
    var old = {}; old[wk.cur] = clone(arrFor(wk.cur)); old[wk.next] = clone(arrFor(wk.next));
    if (scope === 'only') {
      var k = s.onlyW, w = sw.wk[k] || (sw.wk[k] = { store: {} });
      w.arr = ENG.swapArr(arrFor(k), slot, d, e);
    } else {
      var p0 = clone(permArr());
      [wk.cur, wk.next].forEach(function (k) {
        var w = sw.wk[k], both = isOpen(k, slot, d) && isOpen(k, slot, e);
        if (w && w.arr) { if (both) w.arr = ENG.swapArr(w.arr, slot, d, e); }
        else if (!both) { w = sw.wk[k] || (sw.wk[k] = { store: {} }); w.arr = clone(p0); }
      });
      var p1 = ENG.swapArr(p0, slot, d, e);
      sw.perm = sameArr(p1, ENG.defaultArr()) ? null : p1;
    }
    [wk.cur, wk.next].forEach(function (k) { var a1 = arrFor(k); if (!sameArr(old[k], a1)) updateStoreTodo(k, old[k], a1); });
    tidyWeeks();
    anchorMk(before);
    commit();
    var skip = {}; skip[d + '-' + SWD.block[slot][d]] = 1; skip[e + '-' + SWD.block[slot][e]] = 1;
    var r = afterChange(before, skip), t = T_();
    finish(t.swapped + ' ' + (r.list ? t.alsoUpdated(r.list) : t.nothingElse), scope === 'all' ? everyUndo(before) : null);
  }
  function resetPerm() {
    if (!state) return;
    var before = clone(state), wk = weekKeys(), p0 = clone(permArr()), def = ENG.defaultArr(), sw = state.sw;
    var old = {}; old[wk.cur] = clone(arrFor(wk.cur)); old[wk.next] = clone(arrFor(wk.next));
    [wk.cur, wk.next].forEach(function (k) {
      var w = sw.wk[k];
      if (w && w.arr) return;
      var locked = false;
      ['B', 'L', 'D'].forEach(function (slot) { for (var d = 0; d < 7; d++) if (p0[slot][d] !== def[slot][d] && !isOpen(k, slot, d)) locked = true; });
      if (locked) { w = sw.wk[k] || (sw.wk[k] = { store: {} }); w.arr = clone(p0); }
    });
    sw.perm = null;
    [wk.cur, wk.next].forEach(function (k) { var a1 = arrFor(k); if (!sameArr(old[k], a1)) updateStoreTodo(k, old[k], a1); });
    tidyWeeks();
    anchorMk(before);
    commit();
    afterChange(before, null);
    render();
    toast(T_().backUsual);
  }
  function delIn(map, key, g) { if (map[key]) { delete map[key][g]; if (!Object.keys(map[key]).length) delete map[key]; } }
  function doRep(scope) {
    var s = sheet;
    if (!s || !s.pick) return;
    var g = s.pick.ing, id = s.pick.id, x = s.ctx, t = T_(), b0 = scope === 'all' && state ? clone(state) : null;
    var r = repApply(g, id, scope, x);
    var a = ENG.altOf(g, id), what = a ? altName(a) : baseName(g);
    finish(t.repDone(what, scope === 'all' ? t.scopeAll : scope === 'week' ? (x.shop ? t.scopeShop : t.scopeWeek) : scope === 'line' ? x.line.label : t.scopeMeal, r.n), b0 ? everyUndo(b0) : null);
  }
  // A replacement picked on a shopping list (the week's list, the first-week list or a day-by-day line) is what gets
  // bought, so it is used at once in every meal of that week and on both lists: nothing to answer. The toast offers to
  // keep it every week.
  function doRepList() {
    var s = sheet;
    if (!s || !s.pick) return;
    var g = s.pick.ing, id = s.pick.id, x = s.ctx, t = T_();
    var r = repApply(g, id, 'week', x);
    var a = ENG.altOf(g, id), what = a ? altName(a) : baseName(g), rng = weekRange(addK(x.shopK, 1));
    var perm = state && state.sub ? state.sub.perm[g] || 'orig' : 'orig';
    finish(t.repList(what, rng, r.n), perm === id ? null : { label: t.repEvery, act: 'rep-every', attrs: { 'data-ing': g, 'data-id': id } });
  }
  function repApply(g, id, scope, x) {
    var A1 = ENG.altOf(g, id);
    if (A1 && A1.one && scope !== 'meal') return { n: 0, list: '' };   // one meal at a time (red meat)
    if (!state) state = blankState();
    var before = clone(state), sb = state.sub;
    if (scope === 'all') {
      if (id === 'orig') delete sb.perm[g]; else sb.perm[g] = id;
      Object.keys(sb.wk).forEach(function (k) { if (oneOffLive('wk', k)) delIn(sb.wk, k, g); });
      Object.keys(sb.meal).forEach(function (k) { if (oneOffLive('meal', k) || (x && k === x.mk)) delIn(sb.meal, k, g); });
    } else if (scope === 'week') {
      var S = x.shopK, Wk = addK(S, 1);
      if ((sb.perm[g] || 'orig') === id) delIn(sb.wk, S, g);
      else { sb.wk[S] = sb.wk[S] || {}; sb.wk[S][g] = id; }
      Object.keys(sb.meal).forEach(function (k) { if (k.slice(0, 10) === Wk) delIn(sb.meal, k, g); });
    } else if (scope === 'line') {
      // the meals of one line of the day-by-day list (a meal cooked for the next day goes with it)
      var wk0 = subMap(x.shopK, null)[g] || 'orig';
      x.line.mks.forEach(function (mk) {
        if (wk0 === id) delIn(sb.meal, mk, g);
        else { sb.meal[mk] = sb.meal[mk] || {}; sb.meal[mk][g] = id; }
      });
    } else {
      if ((subMap(x.shopK, null)[g] || 'orig') === id) delIn(sb.meal, x.mk, g);
      else { sb.meal[x.mk] = sb.meal[x.mk] || {}; sb.meal[x.mk][g] = id; }
    }
    if (scope === 'all' || scope === 'week') { if (!sb.at) sb.at = {}; sb.at[(scope === 'all' ? '*' : x.shopK) + '|' + g] = Date.now(); }
    anchorMk(before, scope === 'line' ? x.line.cards : x && x.mk ? [x.d + '-' + x.bi] : null, scope === 'line' ? x.line.k : x && x.mk ? x.k : null);
    buyCache = null;
    commit();
    return afterChange(before, null);
  }
  // a one-off replacement still running: from this week's shopping on (last week's are kept as what was had)
  function oneOffLive(s, k) { var w = weekKeys().cur; return s === 'wk' ? k >= addK(w, -1) : k.slice(0, 10) >= w; }
  function countOneOff() {
    if (!state) return 0;
    var n = 0;
    ['wk', 'meal'].forEach(function (s) { Object.keys(state.sub[s]).forEach(function (k) { if (oneOffLive(s, k)) n += Object.keys(state.sub[s][k]).length; }); });
    return n;
  }

  // ---------- progress: weigh-ins, trend, plan lines, exercise ticks ----------
  var ICON_CLOCK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  var ICON_CHECK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var STR_DAYS = [];
  DATA.en.days.forEach(function (day, di) { if (day.blocks.some(function (b) { return /^Strength/.test(b.title); })) STR_DAYS.push(di); });
  function exKind(d, bi) { return /^Strength/.test(DATA.en.days[d].blocks[bi].title) ? 's' : 'b'; }
  function exGet(k) { return (state && state.ex && state.ex[k]) || ''; }
  // one session: 'done', 'no' (didn't do it) or '' (not marked)
  function exIs(k, kind) { var v = exGet(k); return v.indexOf(kind) >= 0 ? 'done' : v.indexOf(kind.toUpperCase()) >= 0 ? 'no' : ''; }
  function exPut(k, kind, st) {
    var v = exGet(k), b = (v.match(/[bB]/) || [''])[0], s2 = (v.match(/[sS]/) || [''])[0], x = st === 'done' ? kind : st === 'no' ? kind.toUpperCase() : '';
    if (kind === 'b') b = x; else s2 = x;
    state.ex[k] = b + s2;   // '' kept, so a merge with an older copy can't bring a mark back
    if (state.exP && state.exP[k] && state.exP[k][kind]) state.exP[k][kind] = 0;   // done in full, not done or unmarked: not "in part"
  }
  // Nov 27: a workout done in part, and what fell short: state.exP[day][kind] is a list (maybe empty); 0 = not in part
  // (EXWHY, the reasons for each kind, is at the top of the file: the saved state is read with it)
  function exPart(k, kind) { var o = state && state.exP && state.exP[k], v = o ? o[kind] : null; return Array.isArray(v) && exIs(k, kind) === 'done' ? v : null; }
  // 'done' (in full), 'part', 'no' or ''
  function exSt(k, kind) { var st = exIs(k, kind); return st === 'done' && exPart(k, kind) ? 'part' : st; }
  function exPartPut(k, kind, list) { if (!state.exP) state.exP = {}; var o = state.exP[k] || (state.exP[k] = {}); o[kind] = list ? list.slice() : 0; }
  function exWhyText(list) {
    var t = T_(), en = prefs.lang === 'en';
    return (list || []).map(function (r) { var x = t.exWhy[r] || r; return en ? x.charAt(0).toLowerCase() + x.slice(1) : x; }).join(en ? ', ' : '، ');
  }
  // the sessions a day of the week has: 'b' (bike), 's' (strength)
  function dayKinds(d) { var out = []; META.days[d].blocks.forEach(function (mb, bi) { if (mb.cat === 'exercise') { var k = exKind(d, bi); if (out.indexOf(k) < 0) out.push(k); } }); return out.sort(); }
  // the chart's shade for a day (Nov 27): 'off', 'no' (a meal not followed), 'part' (meals partly followed, or the day's
  // own mark) or ''
  function dayBand(k) { var ds = dietIs(k); return ds === 'part' && mealCount(k).off ? 'no' : ds; }
  // what was marked on a day, one line each (Nov 27): for the chart's tip everything marked; for the day-by-day list
  // only what slipped, with each meal's name
  function dayLines(k, slipsOnly) {
    var t = T_(), d = parseYmd(k), dow = d.getDay(), out = [], en = prefs.lang === 'en', o = state && state.meal && state.meal[k];
    function low(x) { return en ? x.charAt(0).toLowerCase() + x.slice(1) : x; }
    if (state && state.start && k < state.start) return out;
    if (offOn(k)) return [t.lgOff];
    if (dietFlag(k)) out.push(t.dayDiet);
    if (o) Object.keys(o).map(Number).sort(function (a, b) { return a - b; }).forEach(function (bi) {
      var v = o[bi];
      if (v === 1 || v === 2) out.push(mealLbl(k, dow, bi, slipsOnly) + ': ' + low(v === 2 ? t.mealOffT : t.mealPartT));
    });
    // (Dec 9) food eaten on top of the plan that day: what it was and its calories
    xtList(k).forEach(function (x) { out.push(t.xtLine(x.n, x.k)); });
    dayKinds(dow).forEach(function (kind) {
      var st = exSt(k, kind), why = st === 'part' ? exWhyText(exPart(k, kind)) : '';
      if (st && !(slipsOnly && st === 'done')) out.push((kind === 'b' ? t.exBike : t.exStr) + ': ' + t.exSt[st] + (why ? ' (' + why + ')' : ''));
    });
    return out;
  }
  // a meal by its time of day ("Lunch"); with its name when asked ("Lunch (Shrimp, molokhia and rice)")
  function mealLbl(k, dow, bi, withTitle) {
    var base = DATA[prefs.lang].days[dow].blocks[bi], l = (base && base.label) || T_().cat.meal, b = null;
    if (!withTitle) return l;
    try { b = blockAt(prefs.lang, ymd(sundayOf(parseYmd(k))), dow, bi); } catch (e) { b = null; }
    return b && b.title ? l + ' (' + shortTitle(stripTags(b.title)) + ')' : l;
  }
  // one day that slipped: what it had, a word when only the day as a whole was marked, and a way to that day's cards
  function slipItemHtml(k, head) {
    var t = T_(), ls = dayLines(k, true), mc = mealCount(k);
    if (!ls.length) return '';
    if (dietFlag(k) && !mc.off && !mc.part && !offOn(k)) ls.push(t.wholeHint);
    return '<li><b>' + esc(head) + '</b>' + ls.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') +
      (offOn(k) ? '' : '<button type="button" class="btn quiet sm day-go" data-act="goto-day" data-k="' + k + '">' + esc(t.openDay) + '</button>') + '</li>';
  }
  // under a week's grid: the days of it that slipped, and the past days nothing was marked on
  function weekSlipsHtml(W) {
    var t = T_(), todayK = ymd(clock().day), st0 = state && state.start ? state.start : '', items = [], none = [];
    for (var j = 0; j < 7; j++) {
      var d = addDays(W, j), k = ymd(d);
      if (k > todayK || (st0 && k < st0) || offOn(k)) continue;
      var it = slipItemHtml(k, t.wkLong[j]);
      if (it) items.push(it);
      else if (k < todayK && !exGet(k) && !dietFlag(k) && !(state && state.meal && state.meal[k] && Object.keys(state.meal[k]).some(function (bi) { return state.meal[k][bi]; }))) none.push(t.wkLong[j]);
    }
    return (items.length ? '<ul class="day-list wk-slips">' + items.join('') + '</ul>' : '') + (none.length ? '<p class="note wk-none">' + esc(t.wkEmpty(joinList(none))) + '</p>' : '');
  }
  function dayListHtml(from) {
    var t = T_(), items = [];
    for (var d = clock().day; ymd(d) >= from; d = addDays(d, -1)) {
      var li = slipItemHtml(ymd(d), fmtDate(d));
      if (li) items.push(li);
    }
    if (!items.length) return '';
    return '<details class="wt-all day-list" data-open="dl"' + (openSet.dl ? ' open' : '') + '><summary>' + esc(t.dayListH) + ' (' + esc(t.dayListN(items.length)) + ')' + CHEV + '</summary><ul>' + items.join('') + '</ul></details>';
  }
  // the diet that day: 'off' (off the plan), 'part' (not quite followed) or ''
  function dietIs(k) {
    if (offOn(k)) return 'off';
    if (state && state.diet && state.diet[k] === 1) return 'part';
    var c = mealCount(k);
    return c.part || c.off ? 'part' : '';
  }
  // one meal's mark (1 partly followed, 2 not followed, 0 none), and a day's marks counted
  function mealIs(k, bi) { var o = state && state.meal && state.meal[k]; return o ? (+o[bi] || 0) : 0; }
  function mealCount(k) {
    var o = state && state.meal && state.meal[k], c = { part: 0, off: 0 };
    if (o) Object.keys(o).forEach(function (bi) { if (o[bi] === 1) c.part++; else if (o[bi] === 2) c.off++; });
    return c;
  }
  function dietFlag(k) { return !!(state && state.diet && state.diet[k] === 1); }
  // days off the plan, days the diet wasn't quite followed and workouts not done, from a to b (dates, both included)
  function slips(a, b) {
    var o = { off: 0, part: 0, miss: 0, mOff: 0, mPart: 0, half: 0, bPart: 0, bNo: 0, xk: 0 }, st = state && state.start ? state.start : null;
    for (var d = parseYmd(a); ymd(d) <= b; d = addDays(d, 1)) {
      var k = ymd(d), ds;
      if (st && k < st) continue;
      ds = dietIs(k);
      if (ds === 'off') { o.off++; o.miss += dayKinds(d.getDay()).length; continue; }
      o.xk += xtDay(k);   // (Dec 9) the calories eaten on top of the plan
      if (ds === 'part') { o.part++; var mc = mealCount(k); o.mOff += mc.off; o.mPart += mc.part; if (mc.off) o.bNo++; else o.bPart++; }
      dayKinds(d.getDay()).forEach(function (kind) { var es = exSt(k, kind); if (es === 'no') o.miss++; else if (es === 'part') o.half++; });
    }
    return o;
  }
  function slipParts(o) {
    var t = T_(), p = [];
    if (o.off) p.push(t.nOff(o.off));
    if (o.part) p.push(t.nPart(o.part) + (o.mOff || o.mPart ? ' (' + [o.mOff ? t.nMealOff(o.mOff) : '', o.mPart ? t.nMealPart(o.mPart) : ''].filter(Boolean).join(prefs.lang === 'en' ? ', ' : '، ') + ')' : ''));
    if (o.miss) p.push(t.nMiss(o.miss));
    if (o.half) p.push(t.nHalf(o.half));
    if (o.xk) p.push(t.nXtra(o.xk));
    return p;
  }
  function exSet(k, kind, on) {
    var cur = exGet(k).replace(kind, '') + (on ? kind : '');
    cur = (cur.indexOf('b') >= 0 ? 'b' : '') + (cur.indexOf('s') >= 0 ? 's' : '');
    state.ex[k] = cur;   // '' = not done (kept, so a merge with an older copy can't tick it again)
  }
  function fmtShort(d) { var t = T_(); return prefs.lang === 'ar' ? d.getDate() + ' ' + t.mon[d.getMonth()] : t.mon[d.getMonth()] + ' ' + d.getDate(); }
  // signed numbers stay left-to-right inside Arabic text, so the sign sits before the digits
  function signed(n) { var x = (n > 0 ? '+' : n < 0 ? '−' : '') + fmtKg(Math.abs(n)); return prefs.lang === 'ar' ? '\u2066' + x + '\u2069' : x; }
  // a weight as the scale shows it: 103.25, or 103.3 when there is no second decimal (never 103.30)
  function fmtKg(w) { var r = Math.round(w * 100) / 100; return Math.abs(r * 10 - Math.round(r * 10)) < 1e-6 ? r.toFixed(1) : r.toFixed(2); }
  // A weigh-in later in the day reads higher than that morning would have (the day's food and water are still in you),
  // so it counts as wtGap() kg less: w is what a weigh-in counts as, raw what the scale said, pm whether it was later in
  // the day, adj whether anything came off.
  // Nov 30: the gap is Seif's own, not a flat kilo (a flat kilo put 102.65 on the scale on Nov 29 at ≈101.65, under
  // mornings of 102.75 the day before and 103 the day after). Each later-in-the-day weigh-in with a morning one in the
  // 3 days before it and in the 3 days after it is one measured gap: the scale's number minus that day's morning weight
  // on the straight line between those two mornings. Mornings alone move about half a kilo from one day to the next, so
  // one gap is rough: WT_PM0 (a usual gap) counts as one more of them, and the average is kept between 0 and 1.5 kg,
  // to the nearest 0.05 kg like the scale.
  var WT_PM0 = 0.5, wtPick = null, wtGapMemo = null;
  function wtPm(k) { return !!(state && state.wtAt && state.wtAt[k] === 'pm'); }
  function approx(w) { var x = '≈' + fmtKg(w); return prefs.lang === 'ar' ? '⁦' + x + '⁩' : x; }
  function wtGap() {
    if (!state || !state.wt) return WT_PM0;
    var sig = JSON.stringify([state.wt, state.wtAt || {}]);
    if (wtGapMemo && wtGapMemo.sig === sig) return wtGapMemo.v;
    var ks = Object.keys(state.wt).filter(function (k) { return state.wt[k] > 0; }).sort(), sum = WT_PM0, n = 1;
    ks.forEach(function (k, i) {
      if (!wtPm(k)) return;
      var a = null, b = null, j;
      for (j = i - 1; j >= 0 && !a; j--) if (!wtPm(ks[j])) a = ks[j];
      for (j = i + 1; j < ks.length && !b; j++) if (!wtPm(ks[j])) b = ks[j];
      if (!a || !b) return;
      var d = parseYmd(k), da = diffDays(parseYmd(a), d), db = diffDays(d, parseYmd(b));
      if (da < 1 || da > 3 || db < 1 || db > 3) return;
      sum += state.wt[k] - (state.wt[a] + (state.wt[b] - state.wt[a]) * da / (da + db)); n++;
    });
    var v = Math.round(Math.max(0, Math.min(1.5, sum / n)) * 20) / 20;
    wtGapMemo = { sig: sig, v: v };
    return v;
  }
  // what raw kg on the scale later in the day counts as
  function wtCounts(raw) { return Math.round((raw - wtGap()) * 100) / 100; }
  // the gap in words (150 g; 1.2 kg from a kilo up), or '' when nothing comes off
  function wtGapTxt() {
    var g = wtGap(), en = prefs.lang === 'en';
    return !(g > 0) ? '' : g < 1 ? Math.round(g * 1000) + (en ? ' g' : ' جرام') : fmtKg(g) + (en ? ' kg' : ' كيلو');
  }
  function weighIns() {
    if (!state || !state.wt) return [];
    return Object.keys(state.wt).sort().filter(function (k) { return state.wt[k] > 0; }).map(function (k) {
      var raw = state.wt[k], pm = wtPm(k), w = pm ? wtCounts(raw) : raw;
      return { k: k, d: parseYmd(k), w: w, raw: raw, pm: pm, adj: pm && w !== raw };
    });
  }
  // one weigh-in per plan week: the first one of that week (Sunday's, unless it was missed); Nov 29: the first one in
  // the morning if the week has one, so a Sunday weighed later in the day gives way to Monday morning's
  function weeklyOf(list) {
    var out = [], at = {};
    list.forEach(function (e) {
      var wk = ymd(sundayOf(e.d));
      if (!Object.prototype.hasOwnProperty.call(at, wk)) { at[wk] = out.length; out.push(e); }
      else if (out[at[wk]].pm && !e.pm) out[at[wk]] = e;
    });
    return out;
  }
  // How fast the weight is going down: this week's weigh-in against the one from 3 Sundays ago (if that Sunday was
  // missed, the nearest one 18 to 35 days back). One number can be a kilo off from water alone; two numbers 3 weeks
  // apart cannot hide a real stall. lost = kg lost between the two; stalled = under 0.2 kg a week (0.6 kg in 3 weeks).
  function paceAt(wk, i) {
    if (i < 1) return null;
    var cur = wk[i], best = null, bd = 0;
    for (var j = i - 1; j >= 0; j--) {
      var d = diffDays(wk[j].d, cur.d);
      if (d > 35) break;
      if (d >= 18 && (!best || Math.abs(d - 21) < Math.abs(bd - 21))) { best = wk[j]; bd = d; }
    }
    if (!best) return null;
    var lost = Math.round((best.w - cur.w) * 10) / 10, weeks = bd / 7;
    return { lost: lost, perWeek: lost / weeks, weeks: Math.max(1, Math.round(weeks)), stalled: lost < 0.2 * weeks - 1e-9 };
  }
  // 0 = losing; 1 = stalled; 2 = still stalled the Sunday after
  function plateauStage(wk) {
    var i = wk.length - 1, a = paceAt(wk, i);
    if (!a || !a.stalled) return 0;
    var b = paceAt(wk, i - 1);
    return b && b.stalled ? 2 : 1;
  }
  // The days on which every ingredient gets weighed, worked out from the weigh-ins so nobody has to remember:
  // the 7 days from a Sunday weigh-in that showed a stall, and the day a "weigh for one day" line (99, 89 kg) is crossed.
  var WEIGH_DAY_LINES = [99, 89];
  function weighDay(day) {
    var list = weighIns();
    if (!list.length || !day) return null;
    var wk = weeklyOf(list), i = wk.length - 1, pc = paceAt(wk, i);
    if (pc && plateauStage(wk) === 1) {
      var n = diffDays(wk[i].d, day) + 1;
      if (n >= 1 && n <= 7) return { kind: 'week', n: n, lost: pc.lost, weeks: pc.weeks };
    }
    var k = ymd(day), before = Infinity, line = 0;
    list.forEach(function (e) {
      if (e.k === k) WEIGH_DAY_LINES.forEach(function (l) { if (e.w <= l && before > l && l > line) line = l; });
      else if (e.k < k) before = Math.min(before, e.w);
    });
    return line ? { kind: 'day', line: line } : null;
  }
  // Under the Sunday weigh-in box: what the page made of this week's number.
  function weighCheckHtml() {
    var t = T_(), list = weighIns(), today = ymd(clock().day);
    if (!state || !state.wt || !(state.wt[today] > 0)) return '';
    var wk = weeklyOf(list), pc = paceAt(wk, wk.length - 1), st = plateauStage(wk), txt;
    if (!pc) txt = t.chkEarly;
    else if (st === 2) txt = t.chkStall2;
    else if (st === 1) txt = t.chkStall(t.stallWhy(pc.lost, pc.weeks));
    else txt = t.chkOk(pc.lost.toFixed(1), pc.weeks, pc.perWeek.toFixed(1));
    // Nov 29: weighed later in the day, so it counts a little less (Nov 30: by Seif's own gap), and tomorrow morning's
    // weigh-in can take its place
    if (wtPm(today) && wk[wk.length - 1].k === today) txt += ' ' + t.chkPm(wtGapTxt());
    return '<p class="wchk">' + ICON_CHECK + '<span>' + esc(txt) + '</span></p>';
  }
  function planLines() {
    var b = blockAt(prefs.lang, weekKeys().cur, 0, 0), tb = null;
    b.body.forEach(function (e) { if (!tb && e.t === 'table') tb = e; });
    if (!tb) return [];
    return tb.rows.map(function (r) { return { w: parseFloat(stripTags(r[0])), exp: stripTags(r[1]), text: r[2] }; }).filter(function (l) { return l.w > 0; });
  }
  function expectedAt(w) {
    var best = null;
    planLines().forEach(function (l) { if (l.w < w && (!best || l.w > best.w)) best = l; });
    return best ? best.exp : '';
  }
  function pendingNotes() {
    var list = weighIns();
    if (!list.length) return [];
    var t = T_(), out = [], ack = state.ack || {}, minW = Math.min.apply(null, list.map(function (e) { return e.w; }));
    planLines().forEach(function (l) {
      if (minW <= l.w && !ack['L' + l.w]) out.push({ id: 'L' + l.w, html: '<b>' + esc(t.crossedPre(l.w)) + '</b> ' + l.text + '.' });
    });
    var wk = weeklyOf(list), st = plateauStage(wk), wd = weighDay(clock().day);
    if (wd && wd.kind === 'week') out.push({ id: '', html: esc(t.weighWeek(wd.n, t.stallWhy(wd.lost, wd.weeks))) });
    if (st === 2) {
      var id = 'P2|' + wk[wk.length - 1].k;
      if (!ack[id]) out.push({ id: id, html: esc(t.plat2) });
    }
    return out;
  }
  function notesHtml() {
    var items = pendingNotes(), t = T_();
    if (!items.length) return '';
    return '<section class="todo" aria-labelledby="noteT"><h3 class="todo-t" id="noteT">' + esc(t.noteH) + '</h3><ul>' + items.map(function (x) {
      return '<li><span>' + x.html + '</span>' + (x.id ? '<button type="button" class="btn sm" data-act="ack" data-id="' + esc(x.id) + '"' + (decided ? '' : ' disabled') + '>' + esc(t.gotIt) + '</button>' : '') + '</li>';
    }).join('') + '</ul></section>';
  }
  function weighFormHtml(todayOnly, dayK) {
    var t = T_(), c = clock(), list = weighIns(), dis = decided ? '' : ' disabled', now = new Date();
    var calK = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    // today, unless a card asks for its own day (Nov 25: not the week's Sunday any more; the date can still be changed)
    var def = todayOnly && dayK ? dayK : calK;
    var thatDay = todayOnly && dayK && dayK !== ymd(c.day);
    var cur = state && state.wt ? state.wt[def] : null;
    var kgIn = '<input type="number" id="' + (todayOnly ? 'wtKgToday' : 'wtKg') + '" inputmode="decimal" step="0.05" min="30" max="300"' + (cur ? ' value="' + fmtKg(cur) + '"' : '') + dis + '>';
    var btn = '<button type="submit" class="btn primary"' + dis + '>' + esc(t.wtSave) + '</button>';
    // Nov 29: in the morning after the toilet, or later in the day: the last pick, else what that day was saved as, else morning
    var when = wtWhenHtml(todayOnly ? 'T' : 'P', wtPick ? wtPick === 'pm' : !!(cur > 0 && wtPm(def)), dis);
    if (todayOnly) return '<form class="wt-form" data-form="wt" data-date="' + def + '" novalidate><label class="fld">' + esc(thatDay ? t.wtThatDay : t.wtToday) + kgIn + '</label>' + when + btn +
      '<button type="button" class="btn quiet" data-act="tab" data-v="prog">' + esc(t.seeChart) + '</button></form>';
    return '<form class="wt-form" data-form="wt" novalidate><label class="fld">' + esc(t.wtDate) + '<input type="date" id="wtDate" value="' + def + '" max="' + calK + '"' + dis + '></label>' +
      '<label class="fld">' + esc(t.wtKg) + kgIn + '</label>' + when + btn + '</form>';
  }
  function wtWhenHtml(id, pm, dis) {
    var t = T_();
    return '<div class="fld wt-when"><span id="wtWhen' + id + '">' + esc(t.wtWhen) + '</span><div class="seg" role="group" aria-labelledby="wtWhen' + id + '">' +
      '<button type="button" data-act="wt-when" data-v="am" aria-pressed="' + !pm + '"' + dis + '>' + esc(t.wtAm) + '</button>' +
      '<button type="button" data-act="wt-when" data-v="pm" aria-pressed="' + pm + '"' + dis + '>' + esc(t.wtPm) + '</button></div></div>' +
      '<p class="note wt-pm"' + (pm ? '' : ' hidden') + '>' + esc(t.wtPmHint(wtGapTxt())) + '</p>';
  }
  function tilesHtml(list) {
    var t = T_(), first = list[0], last = list[list.length - 1], diff = Math.round((first.w - last.w) * 100) / 100;
    var wk = weeklyOf(list), pc = paceAt(wk, wk.length - 1), exp = expectedAt(last.w);
    var unit = '<small> ' + esc(t.kg) + '</small>';
    return '<div class="tiles">' +
      '<div class="tile"><span class="t-l">' + esc(t.wtNow) + '</span><span class="t-v">' + (last.adj ? approx(last.w) : fmtKg(last.w)) + unit + '</span><span class="t-d">' + esc(fmtDate(last.d) + (last.pm ? ' · ' + t.wtPmD : '')) + '</span></div>' +
      '<div class="tile"><span class="t-l">' + esc(diff >= 0 ? t.wtLost : t.wtGained) + '</span><span class="t-v">' + fmtKg(Math.abs(diff)) + unit + '</span><span class="t-d">' + esc(t.wtSince(fmtShort(first.d))) + '</span></div>' +
      '<div class="tile"><span class="t-l">' + esc(t.wtPace(pc ? pc.weeks : 3)) + '</span><span class="t-v">' + (pc ? Math.abs(pc.perWeek).toFixed(1) + unit : '–') + '</span><span class="t-d">' +
      esc(pc ? (pc.perWeek >= 0 ? t.perWeekLost : t.perWeekGained) + (exp ? ' · ' + t.wtExpect(exp) : '') : t.wtPaceNeed) + '</span></div></div>';
  }
  function wtTableHtml(list) {
    var t = T_(), rows = '', dis = decided ? '' : ' disabled';
    for (var i = list.length - 1; i >= 0; i--) {
      var e = list[i], ch = i > 0 ? Math.round((e.w - list[i - 1].w) * 100) / 100 : null;
      var sp = i > 0 ? slipParts(slips(ymd(addDays(list[i - 1].d, 1)), ymd(addDays(e.d, -1)))) : [];
      rows += '<tr><td>' + esc(fmtDate(e.d)) +
        '<button type="button" class="wt-at' + (e.pm ? ' is-pm' : '') + '" data-act="wt-at" data-k="' + e.k + '" aria-label="' + esc(t.wtWhenAria(fmtDate(e.d), e.pm)) + '" title="' + esc(e.pm ? t.wtPm : t.wtAm) + '"' + dis + '>' + (e.pm ? ICON_MOON : ICON_SUN) + '<span>' + esc(e.pm ? t.wtPmS : t.wtAmS) + '</span></button>' +
        (sp.length ? '<small class="since">' + esc(t.since(sp)) + '</small>' : '') + '</td><td>' + (e.adj ? approx(e.w) + '<small class="scale">' + esc(t.wtScale(fmtKg(e.raw))) + '</small>' : fmtKg(e.w)) + '</td><td>' + (ch == null ? '' : esc(signed(ch))) + '</td><td><button type="button" class="btn quiet sm" data-act="wt-del" data-k="' + e.k + '" aria-label="' + esc(t.delAria(fmtDate(e.d))) + '"' + dis + '>' + esc(t.del) + '</button></td></tr>';
    }
    return '<details class="wt-all" data-open="wt"' + (openSet.wt ? ' open' : '') + '><summary>' + esc(t.wtAll) + ' (' + list.length + ')' + CHEV + '</summary><div class="tbl-wrap"><table class="wt-table"><thead><tr><th>' +
      esc(t.colDate) + '</th><th>' + esc(t.colKg) + '</th><th>' + esc(t.colChg) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></details>';
  }
  // Dec 3: Done / Partly done / Didn't do it for one workout, and what fell short when partly done (the same marks as the
  // workout's own card). where: 'pick' (under the grid on Progress)
  // a past day of the plan, not off it: a workout there that nobody marked counts as done (as everywhere on the page)
  function exAuto(k) { return k < ymd(clock().day) && !!(state && state.start) && k >= state.start && !offOn(k); }
  function exChoiceHtml(k, kind, where) {
    var t = T_(), st = exSt(k, kind), dis = decided ? '' : ' disabled';
    function btn(act, on, icon, lbl, cls) {
      return '<button type="button" class="btn sm ' + cls + '" data-act="' + act + '" data-date="' + k + '" data-kind="' + kind + '" data-in="' + where + '" aria-pressed="' + on + '"' + dis + '>' + icon + '<span>' + esc(lbl) + '</span></button>';
    }
    var h = '<div class="card-tools">' + btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b') + btn('ex-part', st === 'part', ICON_PART, t.exPartBtn, 'ex-p') + btn('ex-no', st === 'no', ICON_X, t.exNoBtn, 'ex-n') + '</div>';
    if ((where === 'pick' || where === 'prev') && !st && exAuto(k)) h += '<p class="note">' + esc(t.exAutoNote) + '</p>';
    if (st === 'part') {
      var why0 = exPart(k, kind) || [];
      h += '<div class="ex-why"><span class="log-t">' + esc(t.exWhyH) + '</span><div class="card-tools">' + EXWHY[kind].map(function (r) {
        return '<button type="button" class="btn sm ex-w" data-act="ex-why" data-date="' + k + '" data-kind="' + kind + '" data-in="' + where + '" data-r="' + r + '" aria-pressed="' + (why0.indexOf(r) >= 0) + '"' + dis + '>' + ICON_CHECK + '<span>' + esc(t.exWhy[r]) + '</span></button>';
      }).join('') + '</div></div>';
    }
    return h;
  }
  function exPickLbl(k, kind) { var t = T_(); return fmtDate(parseYmd(k)) + ' · ' + (kind === 'b' ? t.exBike : t.exStr); }
  // Dec 4: a day's meals under its week's grid on Progress, each one partly followed or not followed (the same marks as on
  // its card), for any day since the plan began; the whole day at once; and the way to that day's cards. (Left open:
  // exWeekHtml closes it.)
  function dietPickHtml(k) {
    var t = T_(), d = parseYmd(k), dow = d.getDay(), W = ymd(sundayOf(d)), dis = decided ? '' : ' disabled', lbl = fmtDate(d) + ' · ' + t.dietRow, rows = '';
    orderOf(dow).forEach(function (bi) {
      var mb = META.days[dow].blocks[bi];
      if (mb.cat !== 'meal' || !blockShown(W, dow, bi)) return;
      var b = blockAt(prefs.lang, W, dow, bi), mv = mealIs(k, bi), nm = mealLbl(k, dow, bi);
      if (b.hidden) return;
      var mbtn = function (v, l) {
        return '<button type="button" class="btn sm meal-b" data-act="meal" data-k="' + k + '" data-bi="' + bi + '" data-v="' + v + '" aria-pressed="' + (mv === v) + '"' + dis + '>' + (v === 2 ? ICON_X : ICON_PART) + '<span>' + esc(l) + '</span></button>';
      };
      rows += '<li><span class="dp-m"><b>' + esc(nm) + '</b> · ' + esc(shortTitle(stripTags(b.title))) + '</span><span class="card-tools" role="group" aria-label="' + esc(nm) + '">' + mbtn(1, t.mealPart) + mbtn(2, t.mealOff) + '</span></li>';
    });
    var fl = dietFlag(k), back = W >= addK(weekKeys().cur, -7);
    return '<div class="ex-pick diet-pick" role="group" aria-label="' + esc(lbl) + '"><span class="log-t">' + esc(lbl) + '</span><ul class="dp-list">' + rows + '</ul>' +
      '<div class="card-tools"><button type="button" class="btn sm meal-b" data-act="diet" data-k="' + k + '" aria-pressed="' + fl + '"' + dis + '>' + ICON_X + '<span>' + esc(t.dayDiet) + '</span></button></div>' +
      '<p class="note">' + esc(t.mealHint) + '</p>' + (back ? '<p class="note">' + esc(t.dpGo) + '</p>' : '') +
      '<div class="row"><button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + k + '">' + esc(t.openDay) + '</button></div>';
  }
  // the box picked on Progress ({k, kind}), whose choices show under its week's grid
  var exPickSel = null;
  function exWeekHtml(W, label) {
    var t = T_(), todayK = ymd(clock().day), dis = decided ? '' : ' disabled', nb = 0, ns = 0, i, st0 = state && state.start ? state.start : '';
    var h = '<div class="ex-grid" role="group" aria-label="' + esc(label) + '"><span></span>';
    for (i = 0; i < 7; i++) h += '<span class="hd">' + esc(t.wkMin[i]) + '</span>';
    ['b', 's'].forEach(function (kind) {
      h += '<span class="rl">' + esc(kind === 'b' ? t.exBike : t.exStr) + '</span>';
      for (var j = 0; j < 7; j++) {
        var date = addDays(W, j), k = ymd(date);
        if (kind === 's' && STR_DAYS.indexOf(j) < 0) { h += '<span class="ex-none" aria-hidden="true"></span>'; continue; }
        var est = exSt(k, kind), auto = !est && exAuto(k), on = est === 'done' || est === 'part' || auto;
        if (on) { if (kind === 'b') nb++; else ns++; }
        if (!on && offOn(k)) { h += '<span class="ex-none ex-off" title="' + esc(t.exOffDay) + '" aria-label="' + esc(t.exOffDay + ', ' + fmtDate(date)) + '">–</span>'; continue; }
        var isSel = !!(exPickSel && exPickSel.k === k && exPickSel.kind === kind);
        h += '<button type="button" class="ex-c' + (k === todayK ? ' is-today' : '') + (isSel ? ' is-sel' : '') + (auto ? ' is-auto' : '') + (est === 'no' ? ' is-no' : est === 'part' ? ' is-part' : '') + '" data-act="ex-cyc" data-date="' + k + '" data-kind="' + kind + '" data-st="' + (auto ? 'auto' : est) + '" aria-expanded="' + isSel + '" aria-pressed="' + (est === 'part' ? 'mixed' : est === 'done') + '" aria-label="' +
          esc(t.exAria(kind === 'b' ? t.exBike : t.exStr, fmtDate(date), auto ? 'auto' : est, est === 'part' ? exWhyText(exPart(k, kind)) : '')) + '"' + (k > todayK ? ' disabled' : dis) + '>' + (est === 'no' ? ICON_X : est === 'part' ? ICON_PART : ICON_CHECK) + '</button>';
      }
    });
    // the diet (Dec 4): a day's box opens that day's meals under the grid, each one marked partly followed or not
    // followed, like a workout's box; a day off the plan is set on the day itself
    h += '<span class="rl">' + esc(t.dietRow) + '</span>';
    for (i = 0; i < 7; i++) {
      var dd = addDays(W, i), dk = ymd(dd), ds = dietIs(dk), mc3 = mealCount(dk), fl = dietFlag(dk), nm3 = mc3.off + mc3.part;
      if (ds === 'off') { h += '<span class="ex-none ex-off" title="' + esc(t.exOffDay) + '" aria-label="' + esc(t.dietAria(fmtDate(dd), ds)) + '">–</span>'; continue; }
      var dSel = !!(exPickSel && exPickSel.k === dk && exPickSel.kind === 'd');
      h += '<button type="button" class="ex-c diet-c' + (dk === todayK ? ' is-today' : '') + (dSel ? ' is-sel' : '') + (nm3 ? ' is-no meal-n' : fl ? ' is-no' : '') + '" data-act="ex-cyc" data-date="' + dk + '" data-kind="d" aria-expanded="' + dSel + '" aria-label="' +
        esc(nm3 ? t.dietAriaM(fmtDate(dd), mc3.off, mc3.part) : t.dietAria(fmtDate(dd), fl ? 'part' : ds)) + '"' + (dk > todayK || (st0 && dk < st0) ? ' disabled' : dis) + '>' + (nm3 ? nm3 : ICON_X) + '</button>';
    }
    var sel = exPickSel && exPickSel.k >= ymd(W) && exPickSel.k <= ymd(addDays(W, 6)) && exPickSel.k <= todayK && !(exPickSel.kind === 'd' && (offOn(exPickSel.k) || (st0 && exPickSel.k < st0))) ? exPickSel : null;
    if (sel && sel.kind === 'd') h += '</div>' + dietPickHtml(sel.k);
    else if (sel) h += '</div><div class="ex-pick" role="group" aria-label="' + esc(exPickLbl(sel.k, sel.kind)) + '"><span class="log-t">' + esc(exPickLbl(sel.k, sel.kind)) + '</span>' + exChoiceHtml(sel.k, sel.kind, 'pick');
    return { html: h + '</div>', b: nb, s: ns };
  }
  function exerciseHtml() {
    var t = T_(), sun = sundayOf(clock().day);
    var h = '<section class="chart-card" aria-labelledby="exH"><div class="chart-h"><h3 id="exH" class="sec-t">' + esc(t.exSecT) + '</h3><span class="note">' + esc(t.exSub) + '</span></div>';
    // Dec 3 (late): where the bike and the strength circuit stand today, from the sessions done
    var lv = '';
    ['b', 's'].forEach(function (kind) { var tr = trainInfo(kind, ymd(clock().day)); if (tr) lv += '<li><b>' + esc(kind === 'b' ? t.exBike : t.exStr) + '</b> ' + esc(t.trainNow(tr)) + '</li>'; });
    if (lv) h += '<ul class="train-now">' + lv + '</ul>';
    // Dec 15: several days marked at once (a week or more nothing was marked on, say)
    if (state && state.start && !notStartedYet()) h += '<div class="mm-open"><button type="button" class="btn sm" data-act="mm-open"' + (decided ? '' : ' disabled') + '>' + ICON_CAL + '<span>' + esc(t.mmBtn) + '</span></button></div>';
    [[sun, t.exThis], [addDays(sun, -7), t.exLast]].forEach(function (x) {
      var w = exWeekHtml(x[0], x[1]);
      h += '<div class="ex-week"><div class="ex-wh"><span class="sub">' + esc(x[1]) + '</span><span class="note">' + esc(t.exCount(w.b, w.s)) + '</span></div>' + w.html + weekSlipsHtml(x[0]) + '</div>';
    });
    // Dec 3 (late): the weeks before, each opening to its own boxes, so a workout of any week of the plan can be changed
    var olds = '';
    for (var n = 2; n <= 9; n++) {
      var W = addDays(sun, -7 * n), id = 'exw-' + ymd(W);
      if (!state || !state.start || ymd(addDays(W, 6)) < state.start) break;
      var ow = exWeekHtml(W, t.weekOf(fmtShort(W)));
      olds += '<details class="wt-all ex-oldw" data-open="' + id + '"' + (openSet[id] ? ' open' : '') + '><summary><span>' + esc(t.weekOf(fmtShort(W))) + '</span><span class="note">' + esc(t.exCount(ow.b, ow.s)) + CHEV + '</span></summary>' +
        '<div class="ex-oldb">' + ow.html + weekSlipsHtml(W) + '</div></details>';
    }
    if (olds) h += '<div class="ex-week"><span class="sub">' + esc(t.exEarlier) + '</span><div class="ex-old">' + olds + '</div></div>';
    return h + '</section>';
  }
  // ---------- Dec 15: several days marked at once ----------
  // The days of the plan in the last weeks (today and before, not days off the plan) to pick from, then what to mark on
  // all of them: the bike and the strength circuit (done, partly done with what fell short, not done, or no mark), the
  // diet for the whole day (not quite followed, or followed: that also takes the meals' marks off), and one meal by its
  // time of day (partly followed, not followed, or no mark). What is left alone stays as it is; a day without that
  // workout or that meal is left as it is too. sheet: {sel: {day: true}, b, s: 'done' | 'part' | 'no' | 'clr' | null,
  // bWhy, sWhy, diet: 'part' | 'ok' | null, meal: {B|L|S|D: 1 | 2 | 0 | null}}
  var MM_TYPES = ['B', 'L', 'S', 'D'];
  function mmOk(k) { return !!(state && state.start) && k >= state.start && k <= ymd(clock().day) && !offOn(k); }
  function mmDays() { var s = sheet && sheet.sel ? sheet.sel : {}; return Object.keys(s).filter(function (k) { return s[k] && mmOk(k); }).sort(); }
  function mmAny(s) { return !!(s.b || s.s || s.diet || MM_TYPES.some(function (ty) { return s.meal[ty] != null; })); }
  function mmSheetHtml() {
    var t = T_(), s = sheet, c = clock(), todayK = ymd(c.day), sun = sundayOf(c.day), dis = decided ? '' : ' disabled', days = mmDays(), n = days.length, i, j;
    var first = sundayOf(state && state.start ? parseYmd(state.start) : c.day), lim = addDays(sun, -63);
    if (first < lim) first = lim;
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.mmTitle) + '</h2>' + closeBtnHtml() + '</div><p class="note">' + esc(t.mmLede) + '</p>';
    h += '<div class="mm-cal" role="group" aria-label="' + esc(t.mmDaysAria) + '"><span></span>';
    for (i = 0; i < 7; i++) h += '<span class="hd">' + esc(t.wkMin[i]) + '</span>';
    for (var W = first; ymd(W) <= ymd(sun); W = addDays(W, 7)) {
      var ks = [], all = true;
      for (j = 0; j < 7; j++) { var kj = ymd(addDays(W, j)); if (mmOk(kj)) { ks.push(kj); if (!s.sel[kj]) all = false; } }
      h += '<button type="button" class="mm-wk" data-act="mm-week" data-w="' + ymd(W) + '" aria-pressed="' + (ks.length > 0 && all) + '" aria-label="' + esc(t.mmWeekAria(fmtShort(W))) + '"' + (ks.length ? dis : ' disabled') + '>' + esc(fmtShort(W)) + '</button>';
      for (j = 0; j < 7; j++) {
        var dd = addDays(W, j), k = ymd(dd);
        if (offOn(k) && state.start && k >= state.start && k <= todayK) { h += '<span class="mm-off" title="' + esc(t.exOffDay) + '" aria-label="' + esc(t.dietAria(fmtDate(dd), 'off')) + '">–</span>'; continue; }
        h += '<button type="button" class="mm-d' + (k === todayK ? ' is-today' : '') + '" data-act="mm-day" data-k="' + k + '" aria-pressed="' + !!s.sel[k] + '" aria-label="' + esc(fmtDate(dd, true)) + '"' + (mmOk(k) ? dis : ' disabled') + '>' + dd.getDate() + '</button>';
      }
    }
    h += '</div><div class="mm-sel"><span class="note">' + esc(n ? t.mmPicked(n) : t.mmNeedDays) + '</span>' +
      (n ? '<button type="button" class="btn quiet sm" data-act="mm-clear">' + esc(t.mmUnpick) + '</button>' : '') + '</div>';
    function chip(g, v, on, icon, lbl, cls, off) {
      return '<button type="button" class="btn sm ' + cls + '" data-act="mm-set" data-g="' + g + '" data-v="' + v + '" aria-pressed="' + on + '"' + (off ? ' disabled' : dis) + '>' + icon + '<span>' + esc(lbl) + '</span></button>';
    }
    // how many of the days picked have it (a strength circuit, a lunch)
    function count(f) { return days.filter(function (k) { return f(parseYmd(k).getDay()); }).length; }
    function only(m) { return n && m < n ? '<p class="note">' + esc(t.mmOnly(m)) + '</p>' : ''; }
    ['b', 's'].forEach(function (kind) {
      var v = s[kind], why = s[kind + 'Why'], m = count(function (d) { return dayKinds(d).indexOf(kind) >= 0; }), off = n > 0 && !m;
      h += '<div class="mm-row" role="group" aria-label="' + esc(kind === 'b' ? t.exBike : t.mmStrH) + '"><span class="log-t">' + esc(kind === 'b' ? t.exBike : t.mmStrH) + '</span><div class="card-tools">' +
        chip(kind, 'done', v === 'done', ICON_CHECK, t.exDoneT, 'ex-b', off) + chip(kind, 'part', v === 'part', ICON_PART, t.exPartBtn, 'ex-p', off) +
        chip(kind, 'no', v === 'no', ICON_X, t.exNoBtn, 'ex-n', off) + chip(kind, 'clr', v === 'clr', '', t.mmClr, 'mm-clr', off) + '</div>' + only(m);
      if (v === 'part') h += '<div class="ex-why"><span class="log-t">' + esc(t.exWhyH) + '</span><div class="card-tools">' + EXWHY[kind].map(function (r) {
        return '<button type="button" class="btn sm ex-w" data-act="mm-why" data-g="' + kind + '" data-r="' + r + '" aria-pressed="' + (why.indexOf(r) >= 0) + '"' + dis + '>' + ICON_CHECK + '<span>' + esc(t.exWhy[r]) + '</span></button>';
      }).join('') + '</div></div>';
      h += '</div>';
    });
    h += '<div class="mm-row" role="group" aria-label="' + esc(t.mmDietH) + '"><span class="log-t">' + esc(t.mmDietH) + '</span><div class="card-tools">' +
      chip('diet', 'part', s.diet === 'part', ICON_X, t.mmDietPart, 'meal-b') + chip('diet', 'ok', s.diet === 'ok', ICON_CHECK, t.mmDietOk, 'ex-b') + '</div>' +
      (s.diet === 'ok' ? '<p class="note">' + esc(t.mmDietNote) + '</p>' : '') + '</div>';
    h += '<div class="mm-row mm-meals"><span class="log-t">' + esc(t.mmMealH) + '</span>';
    MM_TYPES.forEach(function (ty) {
      var m = count(function (d) { return mealBiOf(d, ty) != null; }), v = s.meal[ty];
      if (n && !m) return;
      h += '<div class="mm-meal" role="group" aria-label="' + esc(t.mmMeal[ty]) + '"><span class="mm-mt">' + esc(t.mmMeal[ty]) + '</span><div class="card-tools">' +
        chip(ty, 1, v === 1, ICON_PART, t.mealPart, 'meal-b') + chip(ty, 2, v === 2, ICON_X, t.mealOff, 'meal-b') + chip(ty, 0, v === 0, '', t.mmClr, 'mm-clr') + '</div>' + only(m) + '</div>';
    });
    h += '</div>';
    var ready = n > 0 && mmAny(s);
    return h + '<div class="mm-go"><button type="button" class="btn primary" data-act="mm-do"' + (ready ? dis : ' disabled') + '>' + esc(t.mmGo(n)) + '</button>' +
      (n && !ready ? '<span class="note">' + esc(t.mmNeedWhat) + '</span>' : '') + '</div>';
  }
  function mmApply() {
    var s = sheet, days = mmDays();
    if (!s || s.type !== 'mm' || !days.length || !mmAny(s)) return;
    if (!state) state = blankState();
    var before = clone(state);
    if (!state.diet) state.diet = {};
    if (!state.meal) state.meal = {};
    days.forEach(function (k) {
      var d = parseYmd(k).getDay(), kinds = dayKinds(d);
      ['b', 's'].forEach(function (kind) {
        var v = s[kind];
        if (!v || kinds.indexOf(kind) < 0) return;
        exPut(k, kind, v === 'clr' ? '' : v === 'no' ? 'no' : 'done');
        if (v === 'part') exPartPut(k, kind, EXWHY[kind].filter(function (r) { return s[kind + 'Why'].indexOf(r) >= 0; }));
      });
      if (s.diet === 'part') state.diet[k] = 1;
      else if (s.diet === 'ok') {
        if (state.diet[k]) state.diet[k] = 0;
        var o = state.meal[k];
        if (o) Object.keys(o).forEach(function (bi) { if (o[bi]) o[bi] = 0; });
      }
      MM_TYPES.forEach(function (ty) {
        var v = s.meal[ty], bi = mealBiOf(d, ty);
        if (v == null || bi == null || (v === 0 && !mealIs(k, bi))) return;
        if (!state.meal[k]) state.meal[k] = {};
        state.meal[k][bi] = v;
      });
    });
    commit();
    finish(T_().mmDone(days.length), everyUndo(before));
  }
  function progViewHtml() {
    var t = T_(), list = weighIns(), h = '<h2>' + esc(t.tabs.prog) + '</h2>' + notesHtml();
    h += '<section class="chart-card" aria-labelledby="wtH"><div class="chart-h"><h3 id="wtH" class="sec-t">' + esc(t.wtTitle) + '</h3><span class="note">' + esc(t.wtSub) + '</span></div>';
    if (!list.length) h += '<p class="note">' + esc(t.wtEmpty) + '</p>';
    h += weighFormHtml(false);
    if (list.length) {
      var first = list[0], last = list[list.length - 1], next = null;
      planLines().forEach(function (l) { if (l.w < last.w && (next == null || l.w > next)) next = l.w; });
      h += tilesHtml(list) + '<div class="chart" id="wtChart" role="group" aria-label="' + esc(t.chartAria(fmtShort(first.d), fmtShort(last.d), fmtKg(first.w), fmtKg(last.w))) + '"></div>';
      var from0 = state && state.start && state.start < first.k ? state.start : first.k, sl = slips(from0, ymd(clock().day));
      h += legendHtml(sl) + '<p class="note stick">' + esc(t.stick(fmtShort(parseYmd(from0)), slipParts(sl))) + '</p>' + dayListHtml(from0);
      if (next != null) h += '<p class="note">' + esc(t.wtNext(next, (Math.round((last.w - next) * 10) / 10).toFixed(1))) + '</p>';
      h += wtTableHtml(list);
    }
    return h + '</section>' + exerciseHtml();
  }
  function legendHtml(sl) {
    var t = T_(), it = [];
    if (sl.off) it.push('<span><i class="sw-off"></i>' + esc(t.lgOff) + '</span>');
    if (sl.bPart) it.push('<span><i class="sw-part"></i>' + esc(t.lgPart) + '</span>');
    if (sl.bNo) it.push('<span><i class="sw-no"></i>' + esc(t.lgNo) + '</span>');
    if (sl.miss) it.push('<span><i class="sw-miss"></i>' + esc(t.lgMiss) + '</span>');
    if (sl.half) it.push('<span><i class="sw-half"></i>' + esc(t.lgHalf) + '</span>');
    if (sl.xk) it.push('<span><i class="sw-xt"></i>' + esc(t.lgXtra) + '</span>');
    return it.length ? '<div class="chart-lg" aria-hidden="true">' + it.join('') + '</div>' : '';
  }
  function drawChart() {
    var host = $('#wtChart');
    if (!host) return;
    var list = weighIns();
    if (!list.length) { host.innerHTML = ''; return; }
    var t = T_(), W = Math.max(260, Math.floor(host.clientWidth || 320)), H = 224;
    var m = { l: 34, r: 64, t: 16, b: 26 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    var first = list[0], last = list[list.length - 1];
    var t0 = first.d.getTime(), t1 = Math.max(last.d.getTime(), addDays(first.d, 28).getTime());
    var ws = list.map(function (e) { return e.w; }), lines = planLines().map(function (l) { return l.w; });
    var next = null;
    lines.forEach(function (l) { if (l < last.w && (next == null || l > next)) next = l; });
    var yMax = Math.ceil(Math.max.apply(null, ws) + 0.5), yMin = Math.floor(Math.min(Math.min.apply(null, ws), next == null ? 1e9 : next) - 1);
    var ticks = [], v;
    if (yMax - yMin <= 12) for (v = yMin; v <= yMax; v++) ticks.push(v);
    else for (v = Math.ceil((yMin - 4) / 5) * 5 + 4; v <= yMax; v += 5) ticks.push(v);
    function X(ms) { return m.l + (ms - t0) / (t1 - t0) * pw; }
    function Y(w) { return m.t + (yMax - w) / (yMax - yMin) * ph; }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">';
    var dayW = Math.max(2, pw / ((t1 - t0) / 864e5)), todayK = ymd(clock().day);
    for (var bd = new Date(first.d.getTime()); bd.getTime() <= t1 && ymd(bd) <= todayK; bd = addDays(bd, 1)) {
      var bk = ymd(bd), ds = dayBand(bk), bx = X(bd.getTime()) - dayW / 2, miss = 0, half = 0;
      if (state && state.start && bk < state.start) continue;
      if (ds) s += '<rect class="band-' + ds + '" x="' + Math.max(m.l, bx).toFixed(1) + '" y="' + m.t + '" width="' + Math.min(dayW, m.l + pw - Math.max(m.l, bx)).toFixed(1) + '" height="' + ph + '"/>';
      if (ds !== 'off') dayKinds(bd.getDay()).forEach(function (kind) { var es = exSt(bk, kind); if (es === 'no') miss++; else if (es === 'part') half++; });
      if (miss || half) s += '<line class="' + (miss ? 'miss' : 'half') + '" x1="' + (bx + dayW / 2).toFixed(1) + '" x2="' + (bx + dayW / 2).toFixed(1) + '" y1="' + (m.t + ph - 7) + '" y2="' + (m.t + ph) + '"/>';
      // (Dec 9) food eaten on top of the plan: a bar down from the top of the day, longer the more calories it was
      var ek = ds !== 'off' ? xtDay(bk) : 0;
      if (ek) {
        var eh = Math.round(7 + 23 * Math.min(1, ek / 1000)), ew = Math.max(2, Math.min(5, dayW * 0.6));
        s += '<rect class="xt" x="' + (bx + dayW / 2 - ew / 2).toFixed(1) + '" y="' + m.t + '" width="' + ew.toFixed(1) + '" height="' + eh + '" rx="' + (ew / 2).toFixed(1) + '"/>';
      }
    }
    ticks.forEach(function (tv) {
      var y = Y(tv).toFixed(1);
      s += '<line class="' + (lines.indexOf(tv) >= 0 ? 'pl' : 'grid') + '" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<text x="' + (m.l - 6) + '" y="' + (Y(tv) + 4).toFixed(1) + '" text-anchor="end">' + tv + '</text>';
    });
    lines.forEach(function (l) {
      if (l >= yMin && l <= yMax) s += '<text class="pl-t" x="' + (m.l + 6) + '" y="' + (Y(l) - 5).toFixed(1) + '">' + esc(t.lineLbl(l)) + '</text>';
    });
    var spanW = diffDays(first.d, new Date(t1)) / 7, xs = Math.max(1, Math.ceil(spanW / 3));
    for (var k = 0; k * xs <= spanW + 0.01; k++) {
      var dt = addDays(first.d, k * xs * 7), x = X(dt.getTime());
      s += '<text x="' + x.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="' + (k === 0 ? 'start' : x > m.l + pw - 24 ? 'end' : 'middle') + '">' + esc(fmtShort(dt)) + '</text>';
    }
    if (list.length > 1) s += '<path class="ln" d="' + list.map(function (e, i) { return (i ? 'L' : 'M') + X(e.d.getTime()).toFixed(1) + ' ' + Y(e.w).toFixed(1); }).join(' ') + '"/>';
    s += '<line class="xh" x1="0" x2="0" y1="' + m.t + '" y2="' + (m.t + ph) + '" visibility="hidden"/>';
    list.forEach(function (e, i) {
      s += '<circle class="pt' + (e.pm ? ' pm' : '') + '" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(fmtDate(e.d) + ': ' + (e.adj ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg + (e.pm ? ', ' + t.wtLate(fmtKg(e.raw)) : '')) + '" cx="' + X(e.d.getTime()).toFixed(1) + '" cy="' + Y(e.w).toFixed(1) + '" r="' + (i === list.length - 1 ? 5 : 4) + '"/>';
    });
    s += '<text class="end" x="' + (X(last.d.getTime()) + 10).toFixed(1) + '" y="' + (Y(last.w) + 4).toFixed(1) + '">' + fmtKg(last.w) + ' ' + esc(t.kg) + '</text>';
    s += '<rect class="hit" x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg><div class="tip" hidden></div>';
    host.innerHTML = s;
    var svg = host.querySelector('svg'), tip = host.querySelector('.tip'), xh = host.querySelector('.xh'), hit = host.querySelector('.hit');
    // i: a weigh-in; dd: a day without one (Nov 27: what that day had, under it)
    function show(i, dd) {
      var e = i != null ? list[i] : null, day = e ? e.d : dd, x = X(day.getTime()), sc = (host.clientWidth || W) / W, hw = host.clientWidth || W, ls = dayLines(ymd(day), false);
      xh.setAttribute('x1', x.toFixed(1)); xh.setAttribute('x2', x.toFixed(1)); xh.setAttribute('visibility', 'visible');
      tip.textContent = '';
      var b = document.createElement('b'); b.textContent = e ? (e.adj ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg : fmtDate(day); tip.appendChild(b);
      if (e) tip.appendChild(document.createTextNode(fmtDate(e.d)));
      if (e && e.pm) { var d1 = document.createElement('div'); d1.textContent = t.wtLate(fmtKg(e.raw)); tip.appendChild(d1); }
      if (e && i > 0) { var d2 = document.createElement('div'); d2.textContent = t.tipChange(signed(Math.round((e.w - list[i - 1].w) * 100) / 100)); tip.appendChild(d2); }
      ls.forEach(function (l) { var d3 = document.createElement('div'); d3.className = 'tl-l'; d3.textContent = l; tip.appendChild(d3); });
      if (!e && !ls.length) { var d4 = document.createElement('div'); d4.textContent = t.tipNone; tip.appendChild(d4); }
      tip.classList.toggle('wide', ls.length > 0);
      tip.hidden = false;
      tip.style.left = Math.min(Math.max(x * sc, 76), hw - 76) + 'px';
      tip.style.top = Math.max((e ? Y(e.w) : m.t + ph * 0.45) * sc - 12, 58) + 'px';
    }
    function hide() { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); }
    // the weigh-in nearest the finger; but a day under it that slipped (shaded, or a workout tick) is that day (Nov 27)
    function pick(evt) {
      var r = svg.getBoundingClientRect(), px = (evt.clientX - r.left) * W / (r.width || W), best = 0, bd = 1e9;
      list.forEach(function (e, i) { var dx = Math.abs(X(e.d.getTime()) - px); if (dx < bd) { bd = dx; best = i; } });
      var n = Math.round((px - m.l) / pw * (t1 - t0) / 864e5), dd = addDays(first.d, Math.max(0, n)), dk = ymd(dd);
      if (dk <= todayK && dayLines(dk, true).length) {
        for (var j = 0; j < list.length; j++) if (list[j].k === dk) return show(j);
        return show(null, dd);
      }
      show(best);
    }
    hit.addEventListener('pointermove', pick);
    hit.addEventListener('pointerdown', pick);
    hit.addEventListener('pointerleave', function (evt) { if (evt.pointerType !== 'touch') hide(); });
    $$('.pt', host).forEach(function (el) {
      el.addEventListener('focus', function () { show(+el.getAttribute('data-i')); });
      el.addEventListener('blur', hide);
    });
  }

  // ---------- buying day by day ----------
  // The week does not have to be bought in one go. In "day by day" mode every purchase has the moment it is first needed
  // (the card that cooks or packs it) and a latest moment to order it, and the page reminds in time for the delivery.
  var ICON_DROP = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2c-3.1 4.1-6.2 7.5-6.2 11a6.2 6.2 0 0 0 12.4 0c0-3.5-3.1-6.9-6.2-11z"/></svg>';
  var ICON_CART = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.4l2.3 10.5h10.1L20 7H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>';
  var buyCache = null, buyRows = {};
  function buyDay() { return !!(state && state.buy && state.buy.mode === 'day'); }
  // Monday's and Wednesday's dinner: 'same' (cooked that evening) or 'ahead' (the evening before); per date, else the default.
  // A choice ending in '-p' was made after the food was bought (and bagged) the other way: the shopping stays as it was,
  // and Monday's cards say where the chicken is (the fridge or the freezer)
  function cookDef() { var c = state && state.cook; return c && c.def === 'ahead' ? 'ahead' : 'same'; }
  function cookRaw(dateK) { var c = state && state.cook; return (c && c.x && c.x[dateK]) || ''; }
  function cookAt(dateK) { var v = cookRaw(dateK); return v ? v.replace('-p', '') : cookDef(); }
  function cookOther(m) { return m === 'ahead' ? 'same' : 'ahead'; }
  function buyModeAt(dateK) { var v = cookRaw(dateK); return /-p$/.test(v) ? cookOther(cookAt(dateK)) : cookAt(dateK); }
  // while the shopping list is worked out (cookBuy > 0), the cards are taken as the food was bought
  var cookBuy = 0;
  function buyCookFor(k) { return { mon: buyModeAt(addK(k, 1)), wed: buyModeAt(addK(k, 3)) }; }
  function cookFor(k) {
    if (cookBuy) return buyCookFor(k);
    var m = addK(k, 1), o = { mon: cookAt(m), wed: cookAt(addK(k, 3)) };
    if (buyModeAt(m) !== o.mon) o.monP = true;
    return o;
  }
  function cookSig(k) { return [cookRaw(addK(k, 1)), cookRaw(addK(k, 3)), cookDef()]; }
  // has the food for that dinner been bought the way the plan has it now? Buying for the week: from Saturday's bagging.
  // Day by day: once the line that brings the chicken (the evening before's, when cooked ahead) is ticked, or its last
  // moment to order has passed
  function cookFixed(dateK) {
    var date = parseYmd(dateK), k = ymd(sundayOf(date)), sun = parseYmd(k), now = Date.now();
    if (!buyDay()) return now >= tsAt(addDays(sun, -1), META.days[6].blocks[2].win[0]);
    var d = date.getDay() - (buyModeAt(dateK) === 'ahead' ? 1 : 0), pre = k + '|chk|' + d, g = state.buy.got || {};
    if (Object.keys(g).some(function (key) { return g[key] && (key === pre || key.indexOf(pre + '.') === 0); })) return true;
    if (isGot({ key: pre, k: k, id: 'chk', d: d, each: true, own: false })) return true;
    // Sunday's chicken stays in the fridge (it is bought for lunch, or for the 7 PM card); the rest is cooked from frozen
    var arr = arrFor(k), due = d === 0 ? (ENG.recipeAt('L', 0, arr) === 'C' ? META.days[0].blocks[SWD.block.L[0]].win[0] : META.days[0].blocks[3].win[0]) : 0;
    var ob = orderBy(addDays(sun, d), d, due, d !== 0);
    return now >= tsAt(ob.date, ob.m);
  }
  // a new default: the coming office-day dinners that went with the old one go with the new one (one changed just for
  // that day stays as it is); those whose food is already bought keep their shopping. Call before setting the default.
  function cookRedefault(old, def) {
    var c = clock(), set = {};
    for (var i = 0; i <= 9; i++) {
      var dt = addDays(c.day, i), dow = dt.getDay(), dk = ymd(dt);
      if ((dow !== 1 && dow !== 3) || cookAt(dk) !== old) continue;
      set[dk] = buyModeAt(dk) !== def && cookFixed(dk) ? def + '-p' : '';
    }
    Object.keys(set).forEach(function (dk) { state.cook.x[dk] = set[dk]; });
  }
  // a dinner cooked another way: when its food is already bought, the shopping stays as it was
  function setCook(dateK, mode) {
    var v = mode !== buyModeAt(dateK) && cookFixed(dateK) ? mode + '-p' : mode;
    state.cook.x[dateK] = v === cookDef() ? '' : v;
  }
  // until Nov 22 the plan always cooked those dinners the evening before: what was already bought that way keeps its shopping
  function cookMigrate() {
    if (!state || !state.cook || !state.cook.mig) return;
    delete state.cook.mig;
    state.cook.def = 'ahead';
    cookRedefault('ahead', 'same');
    state.cook.def = 'same';
    // saved without making this copy the newer one: a merge with the account copy still goes by the last real change
    lsSet(LS_STATE, state);
    if (docRef) { dirty = true; scheduleFlush(250); }
  }
  // a line that got bigger after a change stays bought only for what it was: it is unticked
  function gotSnap() {
    var o = {};
    buyAll().forEach(function (x) { if (x.got) o[x.key] = { n: x.n, g: x.g }; });
    return o;
  }
  function untickGrown(snap) {
    var n = 0;
    buyCache = null;
    buyAll().forEach(function (x) { var b = snap[x.key]; if (b && (x.n > b.n || x.g > b.g)) { state.buy.got[x.key] = 0; n++; } });
    buyCache = null;
    return n;
  }
  // a beach weekend: Friday's and Saturday's food is bought for Thursday night's cooler bag
  function beachOn(k) { return !!(state && state.buy && state.buy.beach && state.buy.beach[k] === 1); }
  // a day marked "not following the plan": no make-up there, no purchases for it, and the damage-control rules on top
  function offOn(dateK) { return !!(state && state.off && state.off[dateK] === 1); }
  function offDay(k, d) { return offOn(addK(k, d)); }
  // the weekend the beach switch is about: this one until Thursday, then the next one
  function beachWk() { var wk = weekKeys(); return clock().dow <= 4 ? wk.cur : wk.next; }
  var COOLER = (function () { var bl = META.days[4].blocks; for (var i = 0; i < bl.length; i++) if (bl[i].beach) return i; return -1; })();
  function leadMin() { return state && state.buy && state.buy.lead ? state.buy.lead : 120; }
  function tsAt(date, m) { return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, m).getTime(); }
  function fmtClock(m, lang) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'), h12 = h % 12 === 0 ? 12 : h % 12;
    if ((lang || prefs.lang) === 'en') return h12 + ':' + mm + (h < 12 ? ' AM' : ' PM');
    return h12 + ':' + mm + ' ' + (h >= 5 && h < 12 ? 'الصبح' : h >= 12 && h < 15 ? 'الضهر' : h >= 15 && h < 18 ? 'العصر' : 'بالليل');
  }
  // the card whose start a purchase has to beat: an office lunch is packed in the morning
  function dueCard(d, bi) { return META.days[d].type === 'office' && bi === 4 ? 2 : bi; }
  function wakeOf(d) { var M = META.days[d]; return M.type === 'off' ? 600 : M.blocks[0].win[0]; }
  // the latest moment to order: the delivery time before the card. The evening before for mornings, for office days,
  // and for meat and fish the plan cooks from frozen (they need the night in the freezer).
  function orderBy(date, d, due, night) {
    var raw = due - leadMin();
    if (night || META.days[d].type === 'office' || raw < wakeOf(d)) return { date: addDays(date, -1), m: 1260 };
    return { date: date, m: raw };
  }
  function isGot(x) {
    var g = state && state.buy ? state.buy.got : null;
    if (g && Object.prototype.hasOwnProperty.call(g, x.key)) return !!g[x.key];
    var wb = state && state.buy ? state.buy.wkb : null, from = wb ? wb[wkGroup(x.key)] : null;
    if (x.each && from != null && x.d >= from) return true;
    // ticked on the whole-week list (or the first-week list): that covers every day of that week
    if (x.own) return false;
    var row = ENG.BUY[x.id].row;
    if (state && state.weekly && state.weekly.key === addK(x.k, -1) && state.weekly.items['w0-' + row]) return true;
    if (state && state.start === x.k && state.first && state.first['f0-' + row]) return true;
    return false;
  }
  // every purchase from today to a week from now, in the order it is needed
  function buyAll() {
    if (buyCache) return buyCache;
    cookBuy++;
    try { return buyAll0(); } finally { cookBuy--; }
  }
  function buyAll0() {
    var c = clock(), now = Date.now(), today = c.day, last = addDays(today, 7), out = [];
    var S0 = state && state.mode === 'new' && state.start ? parseYmd(state.start) : null;
    var weeks = [ymd(sundayOf(today))], k2 = ymd(sundayOf(last));
    if (k2 !== weeks[0]) weeks.push(k2);
    weeks.forEach(function (k) {
      var sun = parseYmd(k), map = {}, wkMap = subMap(addK(k, -1), null);
      for (var d = 0; d < 7; d++) (function (d) {
        var date = addDays(sun, d);
        if (S0 && date < S0) return;
        if (offOn(ymd(date))) return;
        META.days[d].blocks.forEach(function (mb, bi) {
          if ((mb.cat !== 'meal' && mb.cat !== 'prep') || mb.beach || mb.shop) return;
          if (!blockShown(k, d, bi)) return;
          var blk = blockAt('en', k, d, bi), cmap = blk._x.map;
          if (blk.hidden) return;
          ENG.needsOf(blk).forEach(function (n) {
            var each = !!ENG.BUY[n.id].each, bch = each && d >= 5 && COOLER >= 0 && beachOn(k);
            // a replacement made for some meals only (not the whole week) is a purchase of its own. The key names the food
            // whenever it isn't the plan's, so a tick is for that food: replaced after ticking, the line shows as not bought
            var alt = cmap[n.id] || '', own = alt !== (wkMap[n.id] || '') ? '.' + (alt || 'orig') : '';
            var bd = bch ? 4 : d, dc = bch ? COOLER : dueCard(d, bi), win = META.days[bd].blocks[dc].win;
            var key = k + '|' + n.id + '|' + (bch ? 'b' : each ? d : 'w') + (own || (alt ? '.' + alt : '')), x = map[key];
            function card() { if (!x.cards.some(function (c) { return c[0] === d && c[1] === bi; })) x.cards.push([d, bi]); }
            if (x && !each) { if (x.days.indexOf(d) < 0) x.days.push(d); card(); return; }   // bought once: its first use sets the date
            if (!x) x = map[key] = { key: key, k: k, id: n.id, each: each, beach: bch, d: bd, date: bch ? addDays(sun, 4) : date, bi: dc, due: win[0], end: win[1], n: 0, g: 0, m: 0, s: 0, pcs: [], frz: false, days: [d],
              alt: alt, own: !!own, map: cmap, cards: [] };
            card();
            if (win[0] < x.due) { x.due = win[0]; x.end = win[1]; x.bi = dc; }
            x.n += n.n; x.g += n.g || 0;
            if (n.sz === 's') x.s += n.n; else if (n.sz === 'm') x.m += n.n;
            (n.pcs || []).forEach(function (g) { x.pcs.push({ g: g, frz: !!n.frz }); });
            if (n.frz) x.frz = true;
          });
        });
      })(d);
      var grp = {};
      Object.keys(map).forEach(function (key) { var x = map[key]; if (!x.each) return; var gk = wkGroup(key); x.grp = grp[gk] || (grp[gk] = []); x.grp.push(x); x.got = isGot(x); });
      Object.keys(map).forEach(function (key) {
        var x = map[key];
        x.wkFirst = !!x.grp && x.grp.every(function (y) { return y.d >= x.d; });
        if (x.date < today || x.date > last) return;      // an earlier first use: it is in the house already
        x.night = x.frz && (x.id === 'chk' || x.id === 'sar' || x.id === 'mac');
        x.ob = orderBy(x.date, x.d, x.due, x.night);
        x.obTs = tsAt(x.ob.date, x.ob.m); x.dueTs = tsAt(x.date, x.due);
        x.off = diffDays(today, x.date);
        x.got = isGot(x);
        x.st = now >= tsAt(x.date, x.end) ? 'past' : now >= x.obTs ? 'late' : 'soon';
        out.push(x);
      });
    });
    out.sort(function (a, b) { return a.dueTs - b.dueTs || ENG.BUY[a.id].row - ENG.BUY[b.id].row; });
    return (buyCache = out);
  }
  // "1.5 kg" / "850 g" / "1.5 كيلو" / "850 جرام" -> grams
  function measureG(m) {
    var s = stripTags(m).replace(/,/g, ''), r = /([\d.]+)\s*(kg|كيلو)/.exec(s);
    if (r) return Math.round(+r[1] * 1000);
    r = /(\d+)\s*(g|جرام)/.exec(s);
    return r ? +r[1] : 0;
  }
  function chkCount(alt, g) {
    if (!(g > 0) || (alt && alt !== 'bone' && alt !== 'leg')) return '';
    var leg = alt === 'leg', n = Math.max(0.5, Math.ceil(g / (leg ? 255 : alt === 'bone' ? 250 : 200) * 2 - 0.15) / 2), w = Math.floor(n), h = n > w;
    if (prefs.lang === 'en') return 'about ' + (w || '') + (h ? '½' : '') + ' ' + (leg ? (n > 1 ? 'legs' : 'leg') : (n > 1 ? 'breasts' : 'breast'));
    var one = leg ? 'ورك' : 'صدر', s = w === 0 ? 'نص ' + one : w === 1 ? one + (h ? '' : ' واحد') : w === 2 ? (leg ? 'وركين' : 'صدرين') : w + ' ' + (leg ? 'وراك' : 'صدور');
    return 'حوالي ' + s + (h && w > 0 ? ' ونص' : '');
  }
  // "2026-11-15|egg|3" -> "2026-11-15|egg" (a replacement for some meals keeps its own: "2026-11-15|qar.regular")
  function wkGroup(key) { var p = key.split('|'), alt = p[2].split('.')[1]; return p[0] + '|' + p[1] + (alt ? '.' + alt : ''); }
  function wkLines(x) { return (x.grp || []).filter(function (y) { return y.d >= x.d; }); }
  function keyDay(key) { var d = (key.split('|')[2] || '').split('.')[0]; return d === 'b' ? 4 : /^[0-6]$/.test(d) ? +d : -1; }
  function rowsOf(k) { return buyRows[k] || (buyRows[k] = shopGroups('w', addK(k, -1))[0].rows); }
  function ownRows(map) { var key = '~' + JSON.stringify(map); return buyRows[key] || (buyRows[key] = ENG.listGroups(prefs.lang, 'weekly', ENG.resolve(map), {})[0].rows); }
  function gList(a) {
    if (prefs.lang !== 'en') return a.join(' و') + ' جرام';
    var b = a.map(function (g) { return g + ' g'; });
    return b.length > 1 ? b.slice(0, -1).join(', ') + ' and ' + b[b.length - 1] : b[0];
  }
  // Nov 29: fresh produce is bought by weight, so its lines say about what it weighs as well as how many. Grams a piece
  // as bought (the nutrition uses the same onions; a pepper or a carrot in place of tomatoes or cucumbers has its own)
  var PCW = { tomM: 120, tomS: 100, cuc: 100, oniM: 100, oniS: 70, gar: 40, lem: 30, ora: 200, apple: 170, banana: 120, guava: 120, mandarin: 80, plum: 60 };
  function wtTxt(g) {
    var en = prefs.lang === 'en';
    if (g >= 1000) return (Math.round(g / 100) / 10).toFixed(1).replace(/\.0$/, '') + (en ? ' kg' : ' كيلو');
    return (g >= 300 ? Math.round(g / 50) * 50 : Math.max(10, Math.round(g / 10) * 10)) + (en ? ' g' : ' جرام');
  }
  // "17 medium and 4 small" -> "17 medium and 4 small, about 2.4 kg" (left alone if it already gives a weight)
  function withWt(amt, g) {
    var s = stripTags(amt);
    if (!(g > 0) || /\d\s*(kg|g)\b|كيلو|جرام/.test(s)) return amt;
    return amt + (prefs.lang === 'en' ? ', about ' : '، حوالي ') + wtTxt(g);
  }
  function fruitW(subs) { return PCW[subs && subs.ora ? subs.ora.id : 'ora'] || 0; }
  // name, amount and "when it arrives" for one line of the list
  function buyParts(x) {
    var t = T_(), en = prefs.lang === 'en', sfx = en ? '' : 'A';
    // a line of its own (a replacement for some meals only) is named as the week's list would name it
    var p = rowParts((x.own ? ownRows(x.map) : rowsOf(x.k))[ENG.BUY[x.id].row], 'items'), amt = p.measure, note = '';
    var subs = ENG.resolve(x.own ? x.map : subMap(addK(x.k, -1), null)), n = x.n;
    if (x.own && x.g) amt = x.g + (en ? ' g' : ' جرام');
    function f(str) { return ENG.fill(str, prefs.lang, subs, {}); }
    function arSm(c) { return c === 1 ? '1 صغيرة' : c + ' صغيرين'; }
    if (x.id === 'chk') {
      amt = x.n + (en ? ' g' : ' جرام');
      var cc = chkCount(x.alt, x.n);
      if (cc) amt += ' · ' + cc;
      var fr = [], fz = [];
      x.pcs.forEach(function (q) { (q.frz ? fz : fr).push(q.g); });
      if (fr.length && fz.length) note = t.buyCutMix(gList(fr.concat(fz)), gList(fr), gList(fz));
      else { var a = fr.length ? fr : fz, place = fr.length ? t.fridge : t.freezer; note = a.length > 1 ? t.buyCut(gList(a), place) : t.buyBag1(place); }
    } else if (x.id === 'mus') {
      amt = subs.mus ? f(x.n === 1 ? '⟦mus.one' + sfx + '⟧' : x.n === 2 ? '⟦mus.two' + sfx + '⟧' : x.n + ' × ⟦mus.one' + sfx + '⟧')
        : en ? x.n + (x.n === 1 ? ' pack' : ' packs') + ' of 200 g' : (x.n === 1 ? 'علبة 200 جرام' : x.n + ' علب، 200 جرام كل علبة');
    } else if ((x.id === 'tom' || x.id === 'cuc') && subs[x.id]) {
      amt = withWt(n + f('⟦' + x.id + '.sfx' + sfx + '⟧'), n * (subs[x.id].pcg || 0));
    } else if (x.id === 'tom' || x.id === 'oni') {
      amt = en ? [x.m ? x.m + ' medium' : '', x.s ? x.s + ' small' : ''].filter(Boolean).join(' and ')
        : [x.m ? x.m + ' وسط' : '', x.s ? arSm(x.s) : ''].filter(Boolean).join(' و');
      amt = withWt(amt, x.id === 'tom' ? x.m * PCW.tomM + x.s * PCW.tomS : x.m * PCW.oniM + x.s * PCW.oniS);
    } else if (x.id === 'egg') amt = String(n);
    else if (x.id === 'cuc') amt = withWt(String(n), n * PCW.cuc);
    else if (x.id === 'ora') amt = withWt(String(n), n * fruitW(subs));
    else if ((x.id === 'qar' || x.id === 'ray') && x.g) amt = x.g + (en ? ' g' : ' جرام') + ' · ' + ENG.measure(x.id, subs[x.id] || null, x.g, prefs.lang);
    else if (x.id === 'yog' && n === 1) amt = f('⟦yog.cup' + sfx + '⟧');
    else if (x.id === 'yog') {
      // more than one cup: the week's line with that day's count ("5 big cups of 150 g" -> "2 big cups of 150 g")
      var ym;
      if ((ym = /^(\d+) (g|جرام)$/.exec(amt))) amt = 150 * n + ' ' + ym[2];
      else if ((ym = /^(\d+) (علبة|علب)/.exec(amt))) amt = amt.replace(ym[0], n + ' ' + (n > 2 && n < 11 ? 'علب' : 'علبة'));
      else if ((ym = /^(\d+) /.exec(amt))) amt = amt.replace(ym[0], n + ' ');
    }
    else if (x.id === 'brd') amt = n > 2 && !subs.brd ? (en ? n + ' loaves, about 90 g each' : n + (n > 10 ? ' رغيف' : ' أرغفة') + '، حوالي 90 جرام الرغيف') : f(n === 1 ? '⟦brd.one' + sfx + '⟧' : n === 2 ? '⟦brd.two' + sfx + '⟧' : n + ' × ⟦brd.one' + sfx + '⟧');
    else if (x.id === 'lem') amt = withWt(en ? (n === 1 ? '1 small baladi lemon' : n + ' small baladi lemons') : (n === 1 ? 'لمونة بلدي صغيرة' : n + ' لمونة بلدي صغيرة'), n * PCW.lem);
    else if (x.id === 'tun' || x.id === 'ful' || x.id === 'chp') amt = en ? (n === 1 ? '1 can' : n + ' cans') : (n === 1 ? 'علبة' : n + ' علب');
    else if (x.id === 'mol') amt = en ? (n === 1 ? '1 bag of 400 g' : n + ' bags of 400 g') : (n === 1 ? 'كيس 400 جرام' : n + ' كيس، 400 جرام كل كيس');
    // Nov 29: what is bought by count says what it weighs too (cans: how big)
    if (x.id === 'egg') amt = withWt(amt, n * 60);
    else if (x.id === 'brd') amt = withWt(amt, 90 * n);
    else if (x.id === 'mus') amt = withWt(amt, 200 * n);
    else if (x.id === 'tun') amt += en ? ' (about 130 g drained' + (n > 1 ? ' each)' : ')') : ' (حوالي 130 جرام مصفّية' + (n > 1 ? ' كل علبة)' : ')');
    else if (x.id === 'ful') amt += en ? ' (about 400 g' + (n > 1 ? ' each)' : ')') : ' (حوالي 400 جرام' + (n > 1 ? ' كل علبة)' : ')');
    else if (x.id === 'chp') amt += en ? ' (about 400 g' + (n > 1 ? ' each' : '') + '; 240 g drained)' : ' (حوالي 400 جرام' + (n > 1 ? ' كل علبة' : '') + '، 240 جرام بعد التصفية)';
    if ((x.id === 'sar' || x.id === 'mac') && x.frz) note = t.buyFishBag;
    else if (x.id === 'shr') note = x.own ? t.buyBag1(t.freezer) : t.buyShr(f('⟦shr.#200⟧'));
    else if (x.id === 'mol') note = t.buyMol;
    else if (x.id === 'brd' && x.frz) note = t.buyBrd;
    if (x.night) note += (note ? ' ' : '') + t.buyFrz;
    return { name: p.name, ar: p.ar, amt: amt, note: note };
  }
  // the short name for reminders: "Chicken breast, boneless, skinless" is just "Chicken breast" there
  function buyName(x) { return stripTags(buyParts(x).name).split(/,|،/)[0].trim(); }
  function obText(x) {
    var t = T_(), off = diffDays(clock().day, x.ob.date);
    var day = off <= 0 ? (x.ob.m >= 1080 ? t.buyDayTonight : t.buyDayToday) : off === 1 ? t.buyDayTomorrow : t.buyDayOn(t.wkLong[x.ob.date.getDay()]);
    return t.buyBy(fmtClock(x.ob.m), day);
  }
  function buyRowHtml(x, showDay) {
    var t = T_(), p = buyParts(x), late = !x.got && x.st === 'late' && x.off <= 1, nbHere = !x.got ? nbBtn(x.k, x.id, p.name) : '';
    var when = x.beach ? esc(t.buyCoolerAt(fmtClock(x.due))) : D_().days[x.d].blocks[x.bi].when, day = x.off === 0 ? t.buyToday : x.off === 1 ? t.buyTomorrow : t.wkLong[x.d];
    var need = (showDay ? esc(day) + (when ? ' · ' : '') : '') + when, by = late ? t.buyByNow : obText(x);
    var cover = x.beach ? t.buyForCooler : x.each || x.days.length < 2 ? '' : x.days.length >= 5 ? t.buyWholeWeek : t.buyForDays(x.days.slice().sort().map(function (i) { return t.wkLong[i]; }));
    // bought a pack for the whole week (the shop had nothing smaller): one tap ticks this thing for the rest of that week
    var wl = x.each && !x.beach ? wkLines(x) : [], later = wl.filter(function (y) { return y !== x && !y.got; }), wkAmt = '';
    if (later.length) {
      var agg = Object.assign({}, x, { n: 0, g: 0, m: 0, s: 0, pcs: [] });
      wl.forEach(function (y) { agg.n += y.n; agg.g += y.g; agg.m += y.m; agg.s += y.s; agg.pcs = agg.pcs.concat(y.pcs); });
      wkAmt = buyParts(agg).amt;
    }
    return '<li class="' + (x.got ? 'is-done' : '') + (late ? ' is-late' : '') + '"><label class="chk"><input type="checkbox" data-buy="' + x.key + '"' + (x.got ? ' checked' : '') + (decided ? '' : ' disabled') + '>' +
      '<span><span class="nm">' + p.name + '</span>' + (p.ar ? '<bdi class="ar" lang="ar" dir="rtl">' + p.ar + '</bdi>' : '') +
      '<span class="amt">' + p.amt + (cover ? ' · ' + esc(cover) : '') + '</span>' +
      (p.note ? '<span class="bnote">' + esc(p.note) + '</span>' : '') +
      '<span class="bwhen">' + need + (need ? '<span class="sep"> · </span>' : '') + '<b>' + esc(by) + '</b></span></span></label>' +
      (ING[x.id] ? '<button type="button" class="rep' + (x.alt ? ' on' : '') + '" data-act="rep" data-ings="' + x.id + '" data-ctx="d" data-key="' + x.key + '" aria-label="' + esc(t.repAria(stripTags(p.name))) + '"' + (decided ? '' : ' disabled') + '>' + ICON_SWAP + '</button>' : '') + nbHere +
      (later.length ? '<button type="button" class="btn sm quiet buy-wk" data-act="buy-week" data-key="' + x.key + '"' + (decided ? '' : ' disabled') + '>' + '<span>' + esc((x.wkFirst ? t.buyWkBtn : t.buyWkRest) + ':') + ' <span class="wk-amt">' + wkAmt + '</span></span></button>' : '') + '</li>';
  }
  function buyModeHtml() {
    var t = T_(), day = buyDay(), dis = decided ? '' : ' disabled', lead = leadMin();
    var h = '<div class="set-list"><div class="set-row"><span class="lbl">' + esc(t.buyHow) + '<small>' + esc(t.buyHowSub) + '</small></span><div class="seg" role="group" aria-label="' + esc(t.buyHow) + '">' +
      '<button type="button" data-act="buy-mode" data-m="week" aria-pressed="' + !day + '"' + dis + '>' + esc(t.buyWeek) + '</button>' +
      '<button type="button" data-act="buy-mode" data-m="day" aria-pressed="' + day + '"' + dis + '>' + esc(t.buyDayM) + '</button></div></div>';
    if (day) h += '<div class="set-row"><span class="lbl">' + esc(t.buyLead) + '<small>' + esc(t.buyLeadSub) + '</small></span><div class="seg" role="group" aria-label="' + esc(t.buyLead) + '">' +
      [1, 2, 3].map(function (n) { return '<button type="button" data-act="buy-lead" data-n="' + n * 60 + '" aria-pressed="' + (lead === n * 60) + '"' + dis + '>' + esc(t.buyLeadOpt(n)) + '</button>'; }).join('') + '</div></div>';
    return h + '</div>';
  }
  function buyListHtml() {
    var t = T_(), c = clock(), all = buyAll(), can = decided, h = '<p class="lede">' + esc(t.buyLede) + '</p>' + (can ? '' : '<p class="chk-wait">' + esc(t.waiting) + '</p>');
    function sec(title, sub, L, cls) {
      var keys = L.filter(function (x) { return !x.got; }).map(function (x) { return x.key; });
      return '<div class="grp buy-sec ' + cls + '"><h3 class="grp-t">' + esc(title) + '</h3>' + (sub ? '<p class="note">' + esc(sub) + '</p>' : '') +
        '<ul class="chk-list">' + L.map(function (x) { return buyRowHtml(x, true); }).join('') + '</ul>' +
        (keys.length > 1 ? '<div class="row"><button type="button" class="btn sm" data-act="buy-all" data-keys="' + keys.join(',') + '"' + (can ? '' : ' disabled') + '>' + esc(t.buyAllBtn) + '</button></div>' : '') + '</div>';
    }
    var isNew = mode() === 'new' && state && state.start;
    var late = all.filter(function (x) { return !x.got && x.st === 'late' && x.off <= 1; });
    var near = all.filter(function (x) { return x.off <= 1 && x.st !== 'past' && late.indexOf(x) < 0; });
    if (late.length) h += sec(t.buyNowH, '', late, 'late');
    h += near.length ? sec(t.buyTodayH, t.buyTodaySub, near, '') : '<div class="grp"><h3 class="grp-t">' + esc(t.buyTodayH) + '</h3><p class="note">' + esc(t.buyNothing) + '</p></div>';
    // first week: the kitchen basics are bought once, before Day 1
    if (isNew) { var S = addK(state.start, -1), fg = shopGroups('f', S); h += '<div class="grp"><h3 class="grp-t">' + esc(t.buyOnceH) + '</h3></div>' + checklistHtml('f', fg.slice(1), S, null, 1); }
    var byDay = {}, order = [];
    all.forEach(function (x) { if (x.off < 2) return; var dk = ymd(x.date); if (!byDay[dk]) { byDay[dk] = []; order.push(dk); } byDay[dk].push(x); });
    if (order.length) h += '<div class="grp"><h3 class="grp-t">' + esc(t.buyLaterH) + '</h3>' + order.map(function (dk) {
      var L = byDay[dk], left = L.filter(function (x) { return !x.got; }).length, id = 'buy-' + dk;
      return '<details class="buy-day" data-open="' + id + '"' + (openSet[id] ? ' open' : '') + '><summary><span>' + esc(fmtDate(parseYmd(dk), true)) + '</span><span class="cnt">' + esc(left ? t.buyThings(left) : t.buyAllDone) + CHEV + '</span></summary>' +
        '<ul class="chk-list">' + L.map(function (x) { return buyRowHtml(x, false); }).join('') + '</ul></details>';
    }).join('') + '</div>';
    // the weekly kitchen basics are not bought day by day: only when they run low
    if (!isNew) { var S2 = shopKey(c.day), wg = shopGroups('w', S2); h += checklistHtml('w', [wg[1]], S2, S2, 1); }
    h += '<div class="row"><button type="button" class="btn quiet" data-act="clear-list" data-l="d"' + (can ? '' : ' disabled') + '>' + esc(t.clearAll) + '</button></div>';
    return h;
  }
  // on the Plan tab: what is not ticked and due today or tomorrow
  function buyBannerHtml() {
    if (!buyDay() || !decided) return '';
    var t = T_(), all = buyAll(), sep = prefs.lang === 'en' ? ', ' : '، ', lines = [];
    var late = all.filter(function (x) { return !x.got && x.st === 'late' && x.off <= 1; });
    var soon = all.filter(function (x) { return !x.got && x.st === 'soon' && x.off <= 1; });
    if (!late.length && !soon.length) return '';
    if (late.length) lines.push('<b>' + esc(t.buyBanNow(late.slice(0, 4).map(buyName).join(sep) + (late.length > 4 ? ' ' + t.buyMore(late.length - 4) : ''))) + '</b>');
    if (soon.length) lines.push(esc(t.buyBanSoon(soon.length, obText(soon.slice().sort(function (a, b) { return a.obTs - b.obTs; })[0]))));
    return '<section class="todo" aria-labelledby="buyT"><h3 class="todo-t" id="buyT">' + esc(t.buyBanH) + '</h3><ul><li><span>' + lines.join(' ') + '</span>' +
      '<button type="button" class="btn sm" data-act="tab" data-v="groc">' + esc(t.buyOpen) + '</button></li></ul></section>';
  }
  function buyMissing(k, d, bi) {
    return buyAll().filter(function (x) { return x.k === k && x.d === d && x.bi === bi && !x.got && x.st !== 'past' && x.off <= 1; });
  }
  // Saturday without the big shop: the card keeps the rice and drops the bagging of a week's meat and fish
  function riceOnly(b, first) {
    var t = T_(), ol = null;
    b.body.forEach(function (e) { if (e.t === 'ol' && !ol) ol = e; });
    if (ol && ol.items.length >= 8) {
      ol.items.splice(2, 3);
      ol.items[0] = ol.items[0].replace(/^(Rice first, because it cooks by itself\. |الرز الأول، عشان بيستوى لوحده\. )/, '');
    }
    b.title = first ? t.buyRiceT0 : t.buyRiceT; b.note = t.buyRiceN;
    return b;
  }
  // "just this time": Monday's (Wednesday's) dinner cooked Sunday (Tuesday) evening, or on the day. On the 7 PM card until
  // 9:30 PM that evening; on the dinner itself until the end of that dinner
  function cookSwHtml(ctx) {
    var t = T_(), d = ctx.d, bi = ctx.bi, target = null, onPrep = false;
    if ((d === 0 || d === 2) && bi === 3) { target = d + 1; onPrep = true; }
    else if ((d === 1 || d === 3) && bi === 6) target = d;
    if (target == null || ctx.past) return '';
    var dateK = addK(ctx.k, target), ahead = cookAt(dateK) === 'ahead', day = t.wkLong[target], prev = t.wkLong[target - 1];
    var now = Date.now(), prepEnd = tsAt(addDays(parseYmd(ctx.k), target - 1), 1290), dinEnd = tsAt(addDays(parseYmd(ctx.k), target), 1380);
    if (now > dinEnd) return '';
    var txt, btn, v;
    if (onPrep) {
      if (now > prepEnd) return '';
      if (ahead) { txt = t.cookSw7Ahead(day); btn = t.cookSw7AheadBtn(day); v = 'same'; }
      else { txt = t.cookSw7Same(day); btn = t.cookSw7SameBtn(day); v = 'ahead'; }
    } else if (ahead) {
      if (now > prepEnd) { txt = t.cookSwDinAhead; btn = t.cookSwDinAheadBtn; }
      else { txt = t.cookSwDinAheadEarly(prev, day); btn = t.cookSw7AheadBtn(day); }
      v = 'same';
    } else {
      if (now > prepEnd) return '';
      txt = t.cookSwDinSame(prev); btn = t.cookSwDinSameBtn(prev); v = 'ahead';
    }
    return '<div class="cook-sw"><p>' + esc(txt) + '</p><div class="row"><button type="button" class="btn sm" data-act="cook-x" data-k="' + dateK + '" data-v="' + v + '"' +
      (decided ? '' : ' disabled') + '>' + esc(btn) + '</button></div></div>';
  }
  function beachCardHtml(k, date) {
    var t = T_(), dis = decided ? '' : ' disabled';
    if (date < clock().day || !beachOn(k)) return '';
    return '<div class="beach-q"><p>' + esc(buyDay() ? t.buyBeachOn : t.beachOnWk) + '</p><div class="row">' +
      '<button type="button" class="btn sm" data-act="beach" data-k="' + k + '" data-v="0"' + dis + '>' + esc(t.buyBeachOff) + '</button></div></div>';
  }
  function shopDayHtml(S) {
    var t = T_(), wg = shopGroups('w', S);
    return '<p>' + esc(t.buyShopCard) + '</p>' + checklistHtml('w', [wg[1]], S, S, 1) +
      '<div class="row"><button type="button" class="btn" data-act="tab" data-v="groc">' + esc(t.buyOpenList) + '</button></div>';
  }
  function onBuy(key, on, input) {
    if (!state) state = blankState();
    // a line ticked by "Bought the whole week's": unticking it unticks that whole pack's lines
    var wx = buyAll().filter(function (y) { return y.key === key; })[0], wg = wkGroup(key), from = state.buy.wkb ? state.buy.wkb[wg] : null;
    if (!on && wx && wx.each && from != null && wx.d >= from) {
      Object.keys(state.buy.got).forEach(function (k2) { if (wkGroup(k2) === wg && keyDay(k2) >= from) state.buy.got[k2] = 0; });
      wkLines(wx).concat(wx.grp.filter(function (y) { return y.d >= from; })).forEach(function (y) { state.buy.got[y.key] = 0; });
      delete state.buy.wkb[wg];
      buyCache = null; commit(); render();
      toast(T_().buyWkUndo(buyName(wx)));
      return;
    }
    state.buy.got[key] = on ? 1 : 0;
    buyCache = null;
    commit();
    var li = input.closest('li');
    if (li) { li.classList.toggle('is-done', on); if (on) li.classList.remove('is-late'); }
  }

  // ---------- plan timing ----------
  function bikeMins(wk) { return [30, 30, 35, 40, 45, 50, 60][Math.min(Math.max(wk || 4, 0), 6)]; }
  function visible(mb, k, d, bi) {
    if (k == null) k = weekKeys().cur;
    if (mb.beach && !beachOn(k)) return false;
    if (d != null && !blockShown(k, d, bi)) return false;
    return !(((mb.cat === 'wake' || mb.cat === 'sleep') && !prefs.wake) || (mb.cat === 'exercise' && !prefs.ex));
  }
  // cards with nothing to do this week: the 7 PM card when neither tonight's dinner nor tomorrow's is cooked then; Saturday's
  // bagging when buying day by day (nothing is bought for the week)
  function blockShown(k, d, bi) {
    if (d === 0 && bi === 3) return cookFor(k).mon === 'ahead' || (ENG.recipeAt('D', 0, arrFor(k)) === 'L' && !altAt(k, 0, SWD.block.D[0]));
    if (d === 2 && bi === 3) return cookFor(k).wed === 'ahead';   // Nov 25: only Wednesday's dinner, when it is cooked the evening before
    if (d === 6 && bi === 2) return !buyDay();
    if ((d === 1 || d === 3) && bi === 8 && altAt(k, d, 6)) return false;
    return true;
  }
  // a card added after the others is shown in its place in the day
  function orderOf(d) { var o = META.days[d].order; if (o) return o; var a = []; for (var i = 0; i < META.days[d].blocks.length; i++) a.push(i); return a; }
  function windowOf(mb, wk) { var w = mb.win.slice(); if (mb.bike) w[1] = w[0] + bikeMins(wk); return w; }
  // dateK (Dec 15): the day, for a workout moved to another time of it (it has no clock time, so it is left out here)
  function nowNext(di, m, wk, dateK) {
    var bl = META.days[di].blocks, ord = orderAt(di, dateK), mv = tmMoved(di, dateK), k = weekKeys().cur, now = -1, next = -1, i, j, at = -1;
    function ok(i) { return visible(bl[i], k, di, i) && !mv[i]; }
    // inside a block's window wins; otherwise a block starting within 15 minutes counts as now (in the day's order)
    for (j = 0; j < ord.length; j++) { i = ord[j]; if (!ok(i)) continue; var w = windowOf(bl[i], wk); if (m >= w[0] && m < w[1]) { now = i; at = j; } }
    if (now < 0) for (j = 0; j < ord.length; j++) { i = ord[j]; if (!ok(i)) continue; if (m >= bl[i].win[0] - 15 && m < bl[i].win[0]) { now = i; at = j; break; } }
    for (j = (at >= 0 ? at + 1 : 0); j < ord.length; j++) { i = ord[j]; if (!ok(i)) continue; if (now >= 0 || bl[i].win[0] > m) { next = i; break; } }
    return { now: now, next: next };
  }

  // ---------- Dec 15: a workout at another time of its day ----------
  // state.exAt[day][kind]: 'wake' (before breakfast), 'brk' (after breakfast), 'lun' (after lunch: not where the workout
  // comes after lunch anyway, and not on office days, which have no lunch), 'din' (after dinner). Its card moves to that
  // place in the day and says when, with its own timing line, and the cards around it stop saying "after the bike" or
  // "before the strength circuit" where that no longer holds. The food and the week's make-up don't change. A moved card
  // has no clock time, so the Now/Next line leaves it out.
  function tmSlots(d) { return TM_SLOTS.filter(function (sl) { return sl !== 'lun' || (SWD.block.L[d] != null && META.days[d].type !== 'off'); }); }
  function tmOf(dateK, kind) {
    var o = dateK && state && state.exAt ? state.exAt[dateK] : null, v = o ? o[kind] : '';
    if (!v || !YMD.test(dateK)) return null;
    var d = parseYmd(dateK).getDay();
    return dayKinds(d).indexOf(kind) >= 0 && tmSlots(d).indexOf(v) >= 0 ? v : null;
  }
  // a day's card for one kind of workout
  function exBi(d, kind) { var r = null; META.days[d].blocks.forEach(function (mb, bi) { if (r == null && mb.cat === 'exercise' && exKind(d, bi) === kind) r = bi; }); return r; }
  // a day's meal by its time of day: B breakfast, L lunch, S the office snack, D dinner (an office day's at home too)
  function mealBiOf(d, ty) {
    if (ty === 'S') return d === 1 || d === 3 ? 4 : null;
    if (ty === 'D') return SWD.block.D[d] != null ? SWD.block.D[d] : d === 1 || d === 3 ? 6 : null;
    var v = SWD.block[ty] ? SWD.block[ty][d] : null;
    return v == null ? null : v;
  }
  // the card a moved workout goes next to: breakfast (before it or after it), lunch or dinner
  function tmRef(d, sl) { return mealBiOf(d, sl === 'lun' ? 'L' : sl === 'din' ? 'D' : 'B'); }
  // a day's moved workouts: card -> where
  function tmMoved(d, dateK) {
    var o = {};
    ['s', 'b'].forEach(function (kind) { var sl = tmOf(dateK, kind), bi = sl ? exBi(d, kind) : null; if (bi != null && tmRef(d, sl) != null) o[bi] = sl; });
    return o;
  }
  // the day's cards in order, a moved workout in its new place (the circuit before the bike when both go to one place)
  function orderAt(d, dateK) {
    var ord = orderOf(d).slice(), mv = tmMoved(d, dateK), moved = ord.filter(function (bi) { return mv[bi]; });
    if (!moved.length) return ord;
    ord = ord.filter(function (bi) { return !mv[bi]; });
    TM_SLOTS.forEach(function (sl) {
      var grp = moved.filter(function (bi) { return mv[bi] === sl; }), at = ord.indexOf(tmRef(d, sl));
      if (grp.length) Array.prototype.splice.apply(ord, [at < 0 ? ord.length : sl === 'wake' ? at : at + 1, 0].concat(grp));
    });
    return ord;
  }
  // what a moved card says, and what the cards around it say instead (the plan's own words, both languages)
  var TM_TX = {
    en: {
      timing: 'Timing:', sep: ', ',
      when: { wake: 'Before breakfast', brk: '1½ to 2 hours after breakfast', lun: '1½ to 2 hours after lunch', din: '1½ to 2 hours after dinner', after: 'Straight after' },
      pre: { wake: 'Before breakfast is fine: drink a cup of water (about 250 g) first', brk: 'At least 1½ hours after breakfast', lun: 'At least 1½ hours after lunch', din: 'At least 1½ hours after dinner', after: 'Straight after the strength circuit is fine' },
      post: { wake: 'and breakfast can come straight after', brkL: 'and lunch can come straight after', brkS: 'and the snack can come straight after', lun: 'and dinner can come straight after', din: 'and at least 1 hour before lights out', bike: 'and the bike can follow straight after' },
      lunS: ', and at least 1½ hours before the strength circuit.', lunB: ', and at least 1½ hours before the bike.', snB: ', and at least 30 minutes before the bike.',
      sThenB: ', and the bike can follow straight after.', sThenD: ', and dinner can come straight after.',
      bAfterS: 'Straight after the strength circuit is fine,', bAfterL: 'At least 1½ hours after lunch,', whenAfterS: 'Straight after', whenAfterL: '1½ to 2 hours after lunch',
      dinB: 'Any time after the bike (no need to wait), and at least', dinS: 'Any time after the strength circuit (no need to wait), and at least', dinNone: 'At least',
      dinWhenB: 'After the bike, before ', dinWhen: 'Before ', riceWhenB: 'When you get home, before the bike', riceWhen: 'When you get home',
      riceB: 'Now the bike: the rice looks after itself.', rice: 'The rice looks after itself.',
      cookB: /Start cooking as soon as you're off the bike; you eat in about (\d+) minutes\./,
      cookHome: function (n) { return 'Start cooking as soon as you get home; you eat in about ' + n + ' minutes.'; },
      cookAt: function (at, n) { return 'Start cooking at about ' + at + '; you eat in about ' + n + ' minutes.'; },
      lightsB: ', and 1 hour after the bike.',
      boxS: 'Any time before the strength circuit; it takes about 25 minutes.', box: 'Any time this evening; it takes about 25 minutes.'
    },
    ar: {
      timing: 'التوقيت:', sep: '، ',
      when: { wake: 'قبل الفطار', brk: 'بعد الفطار بساعة ونص لساعتين', lun: 'بعد الغدا بساعة ونص لساعتين', din: 'بعد العشا بساعة ونص لساعتين', after: 'على طول بعدها' },
      pre: { wake: 'قبل الفطار عادي: اشرب كوباية مية (حوالي 250 جرام) الأول', brk: 'على الأقل ساعة ونص بعد الفطار', lun: 'على الأقل ساعة ونص بعد الغدا', din: 'على الأقل ساعة ونص بعد العشا', after: 'على طول بعد تمارين القوة عادي' },
      post: { wake: 'والفطار ممكن ييجي على طول بعدها', brkL: 'والغدا ممكن ييجي على طول بعدها', brkS: 'والتصبيرة ممكن تيجي على طول بعدها', lun: 'والعشا ممكن ييجي على طول بعدها', din: 'وعلى الأقل ساعة قبل النوم', bike: 'والعجلة ممكن تيجي على طول بعدها' },
      lunS: '، وعلى الأقل ساعة ونص قبل تمارين القوة.', lunB: '، وعلى الأقل ساعة ونص قبل العجلة.', snB: '، وعلى الأقل نص ساعة قبل العجلة.',
      sThenB: '، والعجلة ممكن تيجي على طول بعدها.', sThenD: '، والعشا ممكن ييجي على طول بعدها.',
      bAfterS: 'على طول بعد تمارين القوة عادي،', bAfterL: 'على الأقل ساعة ونص بعد الغدا،', whenAfterS: 'على طول بعدها', whenAfterL: 'بعد الغدا بساعة ونص لساعتين',
      dinB: 'في أي وقت بعد العجلة (مش لازم تستنى)، وعلى الأقل', dinS: 'في أي وقت بعد تمارين القوة (مش لازم تستنى)، وعلى الأقل', dinNone: 'على الأقل',
      dinWhenB: 'بعد العجلة، قبل ', dinWhen: 'قبل ', riceWhenB: 'أول ما توصل البيت، قبل العجلة', riceWhen: 'أول ما توصل البيت',
      riceB: 'دلوقتي العجلة: الرز بيستوى لوحده.', rice: 'الرز بيستوى لوحده.',
      cookB: /ابدأ الطبخ أول ما تنزل من على العجلة؛ هتاكل بعد حوالي (\d+) دقيقة\./,
      cookHome: function (n) { return 'ابدأ الطبخ أول ما توصل البيت؛ هتاكل بعد حوالي ' + n + ' دقيقة.'; },
      cookAt: function (at, n) { return 'ابدأ الطبخ حوالي ' + at + '؛ هتاكل بعد حوالي ' + n + ' دقيقة.'; },
      lightsB: '، وساعة بعد العجلة.',
      boxS: 'في أي وقت قبل تمارين القوة؛ بياخد حوالي 25 دقيقة.', box: 'في أي وقت بالليل؛ بياخد حوالي 25 دقيقة.'
    }
  };
  // a card of day d on dateK, with that day's moved workouts: a moved workout's when and timing line; the other cards'
  // lines that named a workout no longer there
  function tmFix(b, lang, dateK, d, bi) {
    var sb = tmOf(dateK, 'b'), ss = tmOf(dateK, 's');
    if (!sb && !ss) return b;
    var X = TM_TX[lang] || TM_TX.en, mb = META.days[d].blocks[bi], kinds = dayKinds(d), hasS = kinds.indexOf('s') >= 0, hasB = kinds.indexOf('b') >= 0;
    // still between lunch (or the office snack) and dinner; both in one place, the bike straight after the circuit
    var bStay = !sb || sb === 'lun', sStay = !ss || ss === 'lun', together = hasS && hasB && sb === ss;
    b = Object.assign({}, b);
    if (mb.cat === 'exercise') {
      var kind = exKind(d, bi), sl = kind === 'b' ? sb : ss;
      if (sl) {
        var follows = kind === 'b' && together, followed = kind === 's' && together;
        var post = followed ? X.post.bike : sl === 'brk' ? (mealBiOf(d, 'L') != null ? X.post.brkL : X.post.brkS) : X.post[sl];
        b.when = follows ? X.when.after : X.when[sl];
        b.gap = '<strong>' + X.timing + '</strong> ' + (follows ? X.pre.after : X.pre[sl]) + X.sep + post + '.';
        return b;
      }
    }
    function rep(f, from, to) { if (typeof b[f] === 'string' && b[f].indexOf(from) >= 0) b[f] = b[f].split(from).join(to); }
    if (!sStay) rep('gap', X.lunS, bStay && hasB ? X.lunB : '.');
    if (!bStay) { rep('gap', X.lunB, '.'); rep('gap', X.snB, '.'); }
    if (sb !== ss) rep('gap', X.sThenB, X.sThenD);
    if (ss) { rep('gap', X.bAfterS, X.bAfterL); if (b.when === X.whenAfterS) b.when = X.whenAfterL; }
    if (!bStay) rep('gap', X.dinB, sStay && hasS ? X.dinS : X.dinNone);
    if (sb) {
      if (typeof b.when === 'string' && b.when.indexOf(X.dinWhenB) === 0) b.when = X.dinWhen + b.when.slice(X.dinWhenB.length);
      if (b.when === X.riceWhenB) b.when = X.riceWhen;
    }
    if (sb === 'wake' || sb === 'brk') rep('gap', X.lightsB, '.');
    if (ss) rep('gap', X.boxS, X.box);
    // the steps: cooking once off the bike, the rice that cooks while you ride
    if (sb && Array.isArray(b.body)) {
      var din = mealBiOf(d, 'D'), at = din != null ? META.days[d].blocks[din].win[0] : null, office = META.days[d].type === 'office';
      var fx = function (s) {
        if (typeof s !== 'string') return s;
        return s.split(X.riceB).join(X.rice).replace(X.cookB, function (m0, n) { return office || at == null ? X.cookHome(n) : X.cookAt(fmtClock(at - +n, lang), n); });
      };
      b.body = b.body.map(function (e) {
        if (!e) return e;
        if (typeof e.html === 'string') { var h2 = fx(e.html); return h2 === e.html ? e : Object.assign({}, e, { html: h2 }); }
        if (Array.isArray(e.items)) { var it = e.items.map(fx); return it.some(function (x, i) { return x !== e.items[i]; }) ? Object.assign({}, e, { items: it }) : e; }
        return e;
      });
    }
    return b;
  }

  // ---------- rendering helpers ----------
  var CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function stripTags(s) { return String(s).replace(/<[^>]+>/g, '').trim(); }
  function baseName(g) { return prefs.lang === 'en' ? ING[g].en : ING[g].ar; }
  function altName(a) { return prefs.lang === 'en' ? a.en : a.ar; }
  function tableKind(head) {
    var h0 = stripTags(head[0]), h1 = head[1] ? stripTags(head[1]) : '';
    if (h1 === 'بالمصري') return head.length >= 4 ? 'ing' : 'items';
    if (h0 === 'المكون') return 'ing';
    if (h0 === 'الحاجة' || h0 === 'حاجات المطبخ') return 'items';
    if (h0 === 'Exercise' || h0 === 'التمرين') return 'weekcols';
    if (h0 === 'Week' || h0 === 'الأسبوع') return 'weekrows';
    return 'generic';
  }
  function rowParts(r, kind) {
    if (prefs.lang === 'en') return { name: r[0], ar: r[1] || '', measure: r[2] || '', grams: kind === 'ing' ? (r[3] || '') : '' };
    return { name: r[0], ar: '', measure: r[1] || '', grams: kind === 'ing' ? (r[2] || '') : '' };
  }
  // a replacement picked for every week is the plan now: no "instead of" on every line (Nov 25)
  function permOn(g) { return !!(state && state.sub && state.sub.perm && state.sub.perm[g] && state.sub.perm[g] !== 'orig'); }
  function wasHtml(chg) { chg = (chg || []).filter(function (g) { return !permOn(g); }); return chg.length ? '<span class="was">' + esc(T_().insteadOf(chg.map(baseName).join(prefs.lang === 'en' ? ', ' : '، '))) + '</span>' : ''; }
  // rc: where a replacement made from this table applies: {k, d, bi, ti} for a plan block, {s} for a shopping list
  function repBtn(tags, rc, ri, name, on) {
    var at = rc.s ? ' data-ctx="g" data-s="' + rc.s + '" data-row="' + (rc.ti || 0) + '-' + ri + '"'
      : ' data-ctx="m" data-w="' + rc.k + '" data-d="' + rc.d + '" data-bi="' + rc.bi + '" data-ti="' + rc.ti + '" data-ri="' + ri + '"';
    return '<button type="button" class="rep' + (on ? ' on' : '') + '" data-act="rep" data-ings="' + tags.join(',') + '"' + at +
      ' aria-label="' + esc(T_().repAria(stripTags(name))) + '"' + (decided ? '' : ' disabled') + '>' + ICON_SWAP + '</button>';
  }
  // ---------- not getting something this week, and what was cancelled but can still be had (Nov 23) ----------
  // minutes into week k now: before it -1, after it the whole week
  function weekNow(k) { var c = clock(), cur = weekKeys().cur; return k === cur ? c.dow * 1440 + c.m : k > cur ? -1 : 10080; }
  function nbOn(k, g) { var x = state && state.nobuy && state.nobuy[k] ? state.nobuy[k][g] : null; return !!(x && x.u < 0); }
  // the food as the week's list names it ("Almonds, raw" -> "Almonds"; what replaces it, when something does)
  function foodName(k, g) {
    var B = ENG.BUY[g], r = B ? rowsOf(k)[B.row] : null;
    return r ? stripTags(rowParts(r, 'items').name).split(/,|،/)[0].trim() : g;
  }
  function cardHasFood(b, g) {
    var e = null;
    (b.body || []).forEach(function (x) { if (!e && x.t === 'table' && x.kinds) e = x; });
    return !!(e && e.kinds.some(function (kd) { return kd && !/^x-/.test(kd) && ENG.partsOfKind(kd).indexOf(g) >= 0; }));
  }
  // the meals and cooking after `from` (minutes into week k) that have food g, as the plan has them without the mark
  function mealsWith(k, g, from) {
    var out = [], x = clone(state || blankState());
    if (x.nobuy && x.nobuy[k]) delete x.nobuy[k][g];
    withState(x, function () {
      for (var d = 0; d < 7; d++) META.days[d].blocks.forEach(function (mb, bi) {
        if ((mb.cat !== 'meal' && mb.cat !== 'prep') || mb.beach || mb.shop) return;
        var st = d * 1440 + mb.win[0];
        if (st <= from || offDay(k, d) || !blockShown(k, d, bi)) return;
        var b = blockAt('en', k, d, bi);
        if (!b.hidden && cardHasFood(b, g)) out.push({ d: d, bi: bi, st: st, meal: mb.cat === 'meal' });
      });
    });
    return out;
  }
  function mealName(k, d, bi) {
    var b = blockAt(prefs.lang, k, d, bi), t = T_(), l = b.label || shortTitle(stripTags(b.title));
    return prefs.lang === 'en' ? t.wkLong[d] + ' ' + l.toLowerCase() : l + ' يوم ' + t.wkLong[d];
  }
  function joinList(a) {
    if (a.length < 2) return a.join('');
    return prefs.lang === 'en' ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.slice(0, -1).join('، ') + ' و' + a[a.length - 1];
  }
  function whenText(st) { var t = T_(); return t.wkLong[Math.floor(st / 1440) % 7] + ' ' + fmtClock(st % 1440); }
  // what marking it does to the week: who makes it up (this week, next week) and what can't be made up
  function nbEffect(k, g) {
    var x = clone(state || blankState()), before = clone(state || blankState()), W0 = mkWeek(k), W1 = null, N1 = null;
    if (!x.nobuy) x.nobuy = {};
    if (!x.nobuy[k]) x.nobuy[k] = {};
    x.nobuy[k][g] = { a: weekNow(k), u: -1 };
    withState(x, function () { if (k === weekKeys().cur) anchorMk(before); W1 = mkWeek(k); N1 = mkWeek(addK(k, 7)); });
    var newShort = W1.short.filter(function (n) { return W0.short.indexOf(n) < 0; });
    var changed = Object.keys(W1.byMeal).filter(function (id) { return JSON.stringify(W1.byMeal[id]) !== JSON.stringify(W0.byMeal[id] || null); }).length;
    var left = newShort.filter(function (n) { return N1.short.indexOf(n) >= 0; });
    return { changed: changed, short: newShort, left: left, carried: mkLeft(W1) && !holdOn(k), kcal: Math.round((W0.kcal - W1.kcal) / 7) };
  }
  function nbSheetHtml() {
    var t = T_(), s = sheet, k = s.k, g = s.g, nm = foodName(k, g), now = weekNow(k), dis = decided ? '' : ' disabled';
    var ms = mealsWith(k, g, now).filter(function (m) { return m.meal; }), fx = nbEffect(k, g);
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.nbTitle(nm.toLowerCase())) + '</h2>' + closeBtnHtml() + '</div>';
    h += '<p>' + esc(ms.length ? t.nbOff(joinList(ms.map(function (m) { return mealName(k, m.d, m.bi); }))) : t.nbOffNone) + '</p>';
    if (ms.length) {
      h += '<p class="note">' + esc(!fx.short.length ? t.nbOk(fx.changed) : fx.carried && !fx.left.length ? t.nbNext(nutList(fx.short)) : t.nbShort(nutList(fx.left.length ? fx.left : fx.short))) + '</p>';
      if (fx.kcal > 20) h += '<p class="note">' + esc(t.nbKcal(fx.kcal)) + '</p>';
    }
    h += '<div class="row sh-acts"><button type="button" class="btn primary" data-act="nb-do"' + dis + '>' + esc(t.nbDo) + '</button>' +
      (ING[g] ? '<button type="button" class="btn" data-act="nb-rep"' + dis + '>' + esc(t.nbRep) + '</button>' : '') +
      '<button type="button" class="btn quiet" data-act="sheet-close">' + esc(t.nbCancel) + '</button></div>';
    return h;
  }
  function nbSet(k, g, on) {
    if (!state) state = blankState();
    if (!state.nobuy) state.nobuy = {};
    var w = state.nobuy[k] || (state.nobuy[k] = {}), now = weekNow(k), before = clone(state);
    if (on) w[g] = { a: now, u: -1 };
    else if (w[g]) w[g].u = Math.max(now, w[g].a + 1);
    if (k === weekKeys().cur) anchorMk(before);
    commit();
    return afterChange(before, null);
  }
  function nbBtn(k, g, name) {
    return '<button type="button" class="nbx" data-act="nb" data-k="' + k + '" data-g="' + g + '" aria-label="' + esc(T_().nbAria(stripTags(name))) + '"' + (decided ? '' : ' disabled') + '>' + ICON_X + '</button>';
  }
  // the row of the week's list that is food g
  var ROWFOOD = null;
  function rowFood(ri) {
    if (!ROWFOOD) { ROWFOOD = {}; Object.keys(ENG.BUY).forEach(function (g) { ROWFOOD[ENG.BUY[g].row] = g; }); }
    return ROWFOOD[ri] || null;
  }
  // a line marked "I didn't have it" can be had later the same day: until that day's lights out
  function skipOpen(k, d) {
    var cur = weekKeys().cur, c = clock();
    if (k !== cur) return k > cur;
    if (d !== c.dow) return d > c.dow;
    var sl = null; META.days[d].blocks.forEach(function (mb) { if (mb.cat === 'sleep') sl = mb.win[0]; });
    return c.m < (sl == null ? 1680 : sl);
  }
  function sleepAt(d) { var sl = 1680; META.days[d].blocks.forEach(function (mb) { if (mb.cat === 'sleep') sl = mb.win[0]; }); return sl; }
  // today's "didn't have it" lines and this week's "not getting it" foods, while they can still be undone
  function cancHtml(k, d) {
    var t = T_(), items = [], dis = decided ? '' : ' disabled', arr = arrFor(k);
    if (skipOpen(k, d)) META.days[d].blocks.forEach(function (mb, bi) {
      if (mb.cat !== 'meal') return;
      var keys = skipFor(k, d, bi, arr, altAt(k, d, bi)) || [], map = ctxFor(k, d, bi).map;
      keys.forEach(function (key) {
        var nm = skipName(key, map), N = nm.charAt(0).toUpperCase() + nm.slice(1);
        items.push('<li><span><b>' + esc(N) + '</b> · ' + esc(t.cancSkip(mealName(k, d, bi), fmtClock(sleepAt(d)))) + '</span><button type="button" class="btn sm" data-act="skip" data-w="' + k + '" data-d="' + d + '" data-bi="' + bi + '" data-key="' + esc(key) + '" data-name="' + esc(N) + '"' + dis + '>' + esc(t.cancHad) + '</button></li>');
      });
    });
    var nb = state && state.nobuy && state.nobuy[k] ? state.nobuy[k] : {};
    Object.keys(nb).forEach(function (g) {
      if (nb[g].u >= 0) return;
      var ms = mealsWith(k, g, weekNow(k));
      if (!ms.length) return;   // too late: nothing left this week has it
      var lastM = ms.filter(function (m) { return m.meal; }).pop() || ms[ms.length - 1];
      items.push('<li><span><b>' + esc(foodName(k, g)) + '</b> · ' + esc(t.cancNb(mealName(k, lastM.d, lastM.bi))) + '</span><button type="button" class="btn sm" data-act="nb-undo" data-k="' + k + '" data-g="' + g + '"' + dis + '>' + esc(t.cancGot) + '</button></li>');
    });
    if (!items.length) return '';
    return '<section class="todo canc" aria-labelledby="cancT"><h3 class="todo-t" id="cancT">' + esc(t.cancH) + '</h3><p class="note">' + esc(t.cancLede) + '</p><ul>' + items.join('') + '</ul></section>';
  }
  // ---------- buying all at once from the middle of a week (Nov 23) ----------
  // what the rest of this week still needs (the day-by-day lines not bought yet), less what earlier days left over:
  // a line bought for an earlier day that wasn't eaten after all ("didn't have it", or not bought for the week)
  function restOfWeek(k) {
    var from = state && state.buy && state.buy.rest ? state.buy.rest[k] : null;
    if (from == null) return null;
    var lines = buyAll().filter(function (x) { return x.k === k && x.st !== 'past'; }), agg = {}, order = [];
    lines.forEach(function (x) {
      var id = x.id + (x.alt ? '.' + x.alt : ''), a = agg[id];
      if (!a) { a = agg[id] = { key: id, k: k, id: x.id, alt: x.alt, own: x.own, map: x.map, each: x.each, d: x.d, date: x.date, bi: x.bi, due: x.due, n: 0, g: 0, m: 0, s: 0, pcs: [], frz: false, keys: [], got: true, days: [], cards: [], left: 0 }; order.push(id); }
      a.n += x.n; a.g += x.g; a.m += x.m; a.s += x.s; a.pcs = a.pcs.concat(x.pcs || []); a.frz = a.frz || x.frz;
      a.keys.push(x.key); if (!x.got) a.got = false;
      if (a.days.indexOf(x.d) < 0) a.days.push(x.d);
    });
    // left over from the days before: bought (ticked) for a card, then not had
    var now = weekNow(k), c = clock();
    for (var d = 0; d < 7; d++) META.days[d].blocks.forEach(function (mb, bi) {
      if (mb.cat !== 'meal' || d * 1440 + mb.win[0] > now) return;
      var x = ctxFor(k, d, bi), sk = skipFor(k, d, bi, x.arr, null), dr = dropFor(k, d, bi);
      if (!sk && !dr) return;
      var had = {}, plan = {};
      ENG.needsOf(blockAt('en', k, d, bi)).forEach(function (n) { had[n.id] = (had[n.id] || 0) + n.n; });
      var y = clone(state); delete y.skip[k + '|' + d + '-' + bi];
      withState(y, function () { ENG.needsOf(ENG.dayBlock('en', d, bi, { arr: x.arr, perm: arrFor(x.next), store: x.store, subs: ENG.resolve(x.map), up: upFor(x.shopK), cook: cookFor(k) })).forEach(function (n) { plan[n.id] = (plan[n.id] || 0) + n.n; }); });
      Object.keys(plan).forEach(function (g) {
        var spare = plan[g] - (had[g] || 0), key = k + '|' + g + '|' + (ENG.BUY[g] && ENG.BUY[g].each ? d : 'w');
        if (spare > 0 && state.buy.got[key] && agg[g]) agg[g].left += spare;
      });
    });
    var out = order.map(function (id) { return agg[id]; }).filter(function (a) { return a.n - a.left > 0 || a.got; });
    out.forEach(function (a) { if (a.left) { var f = (a.n - a.left) / a.n; a.n -= a.left; a.g = Math.round(a.g * f); a.m = Math.round(a.m * f); a.s = Math.round(a.s * f); } });
    return { from: from, items: out };
  }
  function restHtml(k, below) {
    var R = restOfWeek(k), t = T_(), dis = decided ? '' : ' disabled';
    if (!R) return '';
    var fromTxt = whenText(R.from < 0 ? 0 : R.from);
    var h = '<section class="buy-sec rest" aria-labelledby="restT"><h3 class="grp-t" id="restT">' + esc(t.restH) + '</h3><p class="note">' + esc(t.restLede(fromTxt, below)) + '</p>';
    if (!R.items.length) return h + '<p class="note">' + esc(t.restNone) + '</p></section>';
    h += '<ul class="chk-list">' + R.items.map(function (a) {
      var p = buyParts(a);
      return '<li class="' + (a.got ? 'is-done' : '') + '"><label class="chk"><input type="checkbox" data-act="rest-tick" data-keys="' + esc(a.keys.join(',')) + '"' + (a.got ? ' checked' : '') + dis + '>' +
        '<span><span class="nm">' + p.name + '</span><span class="amt">' + p.amt + '</span>' + (p.note ? '<span class="bnote">' + esc(p.note) + '</span>' : '') +
        (a.left ? '<span class="bnote">' + esc(t.restLeft(String(a.left))) + '</span>' : '') + '</span></label><span class="ing-btns">' +
        (ING[a.id] ? '<button type="button" class="rep' + (a.alt ? ' on' : '') + '" data-act="rep" data-ings="' + a.id + '" data-ctx="r" data-s="' + addK(k, -1) + '" data-k="' + k + '" aria-label="' + esc(t.repAria(stripTags(p.name))) + '"' + dis + '>' + ICON_SWAP + '</button>' : '') +
        (a.got ? '' : nbBtn(k, a.id, p.name)) + '</span></li>';
    }).join('') + '</ul></section>';
    return h;
  }
  function hadBtn(rc, key, name) {
    var t = T_(), nm = stripTags(name);
    return '<button type="button" class="btn sm had" data-act="skip" data-w="' + rc.k + '" data-d="' + rc.d + '" data-bi="' + rc.bi + '" data-key="' + key + '" data-name="' + esc(nm) + '" aria-pressed="true" aria-label="' + esc(t.unskipAria(nm)) + '"' + (decided ? '' : ' disabled') + '>' + esc(t.skipHad) + '</button>';
  }
  function skipBtn(rc, key, name, on) {
    var t = T_(), nm = stripTags(name);
    return '<button type="button" class="skip' + (on ? ' on' : '') + '" data-act="skip" data-w="' + rc.k + '" data-d="' + rc.d + '" data-bi="' + rc.bi + '" data-key="' + key + '" data-name="' + esc(nm) + '"' +
      ' aria-pressed="' + on + '" aria-label="' + esc(on ? t.unskipAria(nm) : t.skipAria(nm)) + '"' + (decided ? '' : ' disabled') + '>' + (on ? ICON_UNDO : ICON_X) + '</button>';
  }
  function ingHtml(tb, kind, rc) {
    var t = T_();
    var reps = !!(rc && !rc.old && tb.tags && tb.tags.some(function (x) { return tagList(x).length; }));
    var skips = !!(rc && rc.meal && !rc.old && tb.kinds && tb.kinds.some(Boolean));
    var lis = tb.rows.map(function (r, ri) {
      var p = rowParts(r, kind), main = p.grams || p.measure, sub = p.grams ? p.measure : '', sk = !!(tb.sk && tb.sk[ri]), dk = !!(tb.dk && tb.dk[ri]);
      var part = tb.skp && tb.skp[ri] && rc && rc.k ? joinList(tb.skp[ri].map(function (g) { return foodName(rc.k, g).toLowerCase(); })) : '';
      // (Nov 27: the sardines in place of the mackerel: their button picks the fish, or the kind of sardines)
      var tg0 = tb.repFish && tagList(tb.tags[ri]).join() === 'sar' ? ['mac', 'sar'] : tagList(tb.tags[ri]);
      var chg = tb.chg && tb.chg[ri] ? tb.chg[ri] : [], tags = reps ? tg0.filter(function (g) { return !(rc.own && rc.own[g]) && !(ING[g] && ING[g].noRep); }) : [];
      // Dec 10: a line that says what it is itself ("half of it is yours", "in place of half the chicken"), in a cell
      // after the usual ones, in place of "instead of …"
      var lab = kind === 'ing' ? r[prefs.lang === 'en' ? 4 : 3] : '', was = lab ? '<span class="was">' + esc(lab) + '</span>' : wasHtml(chg);
      var btn = reps || skips ? '<span class="ing-btns">' + (tags.length && !sk ? repBtn(tags, rc, ri, p.name, chg.length) : '') +
        (skips && tb.kinds[ri] && !dk ? (sk && skipOpen(rc.k, rc.d) ? hadBtn(rc, tb.kinds[ri], p.name) : skipBtn(rc, tb.kinds[ri], p.name, sk)) : '') + '</span>' : '';
      return '<li' + (sk ? ' class="is-skip"' : '') + '><span class="ing-name"><span>' + p.name + '</span>' + (p.ar ? '<bdi class="ar" lang="ar" dir="rtl">' + p.ar + '</bdi>' : '') + was +
        (sk ? '<span class="skp">' + esc(dk ? t.nbRowCard : t.skipRow) + '</span>' : '') + (part ? '<span class="skp">' + esc(t.nbPart(part)) + '</span>' : '') + '</span>' +
        '<span class="ing-amt"><b>' + main + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</span>' + btn + '</li>';
    }).join('');
    return '<div><div class="sub">' + (kind === 'ing' ? t.ing : t.items) + '</div><ul class="ing' + (reps || skips ? ' has-rep' : '') + '">' + lis + '</ul></div>';
  }
  // An Arabic name followed by its English one in brackets, as in "كوبري (Glute Bridge)": in a narrow table cell the
  // English goes on its own left-to-right line, so a line break can never split the brackets the wrong way round.
  function nameCell(c) {
    var m = /^([^()<]+) \(([A-Za-z][A-Za-z -]*)\)$/.exec(c);
    return m ? m[1] + '<span class="en-name" dir="ltr" lang="en">' + m[2] + '</span>' : c;
  }
  // Dec 3 (late): the bike's and the strength circuit's numbers go by the sessions of that kind done, one at a time, not
  // by the calendar: every 7 rides (a week of the bike) or 3 strength circuits (a week of them) move them up a week, so a
  // ride done yesterday already counts today. One done in part counts as half; one not marked counts as done, as
  // everywhere on the page (days still ahead too: a day ahead shows the numbers it will have if every workout until then
  // happens); days off the plan add nothing. A week or more without a single one (days off the plan included) brings
  // them back down a week (Dec 15: before, it took two weeks; Seif asked for a little easier, and only at the start), and
  // one more for each full week of the break after the second (4 weeks off: 3 weeks back, as before), never below
  // week 1. They stop at the last week that changes anything (the bike's hard minutes come in week 8, the strength
  // circuit's harder versions in week 5), so a break always brings back numbers that are really easier.
  var trainMemo = null, TRAIN_TOP = { b: 8, s: 5 };
  function trainPer(kind) { var n = 0; for (var d = 0; d < 7; d++) if (dayKinds(d).indexOf(kind) >= 0) n++; return n || 1; }
  function trainInfo(kind, dateK) {
    if (!state || !state.start || !dateK) return null;
    var sig = JSON.stringify([state.start, state.ex || {}, state.exP || {}, state.off || {}]), key = kind + '|' + dateK;
    if (!trainMemo || trainMemo.sig !== sig) trainMemo = { sig: sig, v: {} };
    if (trainMemo.v[key]) return trainMemo.v[key];
    var s = parseYmd(state.start), cal = Math.max(1, weekNo(parseYmd(dateK)) || 1), per = trainPer(kind), top = TRAIN_TOP[kind] || 99;
    var got = 0, last = null, d, k, st, c, weeks = [];
    // the days without a session of this kind before day dd, since the last one: a week or more takes weeks back
    function brk(dd) {
      var g = last ? diffDays(last, dd) - 1 : 0, n = g >= 7 ? Math.max(1, Math.floor(g / 7) - 1) : 0, was = Math.floor(got / per);
      if (n > 0) got = Math.max(0, got - n * per);
      return { gap: g, back: was - Math.floor(got / per) };
    }
    for (d = s; (k = ymd(d)) < dateK; d = addDays(d, 1)) {
      if (offOn(k) || dayKinds(d.getDay()).indexOf(kind) < 0) continue;
      st = exSt(k, kind); c = st === 'no' ? 0 : st === 'part' ? 0.5 : 1;
      if (!c) continue;
      brk(d);
      got = Math.min(got + c, (top - 1) * per);
      last = d;
    }
    var now = brk(parseYmd(dateK)), tw = 1 + Math.floor(got / per);
    // each plan week already over, for the weigh-ins (a stall only counts after a week with most of its rides done)
    for (var i = 1; i < cal; i++) {
      var planned = 0, done = 0;
      for (var j = 0; j < 7; j++) {
        var dj = addDays(s, 7 * (i - 1) + j), kj = ymd(dj);
        if (offOn(kj) || dayKinds(dj.getDay()).indexOf(kind) < 0) continue;
        planned++;
        var sj = exSt(kj, kind);
        done += sj === 'no' ? 0 : sj === 'part' ? 0.5 : 1;
      }
      var need = Math.floor(planned / 2) + 1;
      weeks.push({ planned: planned, done: done, need: need, ok: planned > 0 && done >= need });
    }
    return (trainMemo.v[key] = { kind: kind, tw: tw, cal: cal, per: per, got: got, top: tw >= top, more: tw >= top ? 0 : tw * per - got,
      back: now.back, run: Math.floor(now.gap / 7), gap: now.gap, weeks: weeks, last: weeks.length ? weeks[weeks.length - 1] : null });
  }
  function trainWk(kind, dateK) { var o = trainInfo(kind, dateK); return o ? o.tw : null; }
  // under a workout's "this week" list: how many more to the next week's numbers (and a break that took some back)
  function trainNoteHtml(tr) {
    if (!tr) return '';
    var t = T_(), s = (tr.back ? t.trainBack(tr.back, tr.gap, tr.kind) + ' ' : '') + (tr.top ? '' : t.trainRule(tr.kind, tr.per, tr.more, tr.tw + 1));
    return s ? '<p class="note train-note">' + esc(s.trim()) + '</p>' : '';
  }

  // ---------- today's numbers only: the week tables become "this week" lists; the whole table sits behind "All weeks" ----------
  // Extra bike levels earned from the weigh-ins, so nobody has to remember them: each weight line whose instruction is
  // "one notch higher", and each Sunday that was still stalled.
  function bikeBumps() {
    var list = weighIns(), n = 0;
    if (!list.length) return 0;
    var minW = Math.min.apply(null, list.map(function (e) { return e.w; }));
    planLines().forEach(function (l) { if (minW <= l.w && /notch|درجة/.test(stripTags(l.text))) n++; });
    var wk = weeklyOf(list), tr = trainInfo('b', ymd(clock().day));
    for (var i = 1; i < wk.length; i++) {
      // Dec 3: a stalled weigh-in only counts when the week before it had most of its rides done: a harder ride is no
      // answer to rides that didn't happen
      var a = paceAt(wk, i), b = paceAt(wk, i - 1), pw = (weekNo(wk[i].d) || 0) - 1, wr = tr && pw >= 1 ? tr.weeks[pw - 1] : null;
      if (a && a.stalled && b && b.stalled && (!tr || (wr && wr.ok))) n++;
    }
    return n;
  }
  // tb: the bike's Week | Minutes | Pace table, steps: that card's steps (the hard minutes are written there).
  function bikeToday(tb, steps, wk) {
    var w = Math.max(1, wk || 1), row = null, lvl = null, rpm = null;
    tb.rows.forEach(function (r) {
      if ((parseInt(stripTags(r[0]).replace(/\D+/g, ''), 10) || 1) > w) return;
      row = r;
      var m = /(\d)\D+?(\d{2})\s*[–-]\s*(\d{2,3})/.exec(stripTags(r[2]));
      if (m) { lvl = +m[1]; rpm = [+m[2], +m[3]]; }
    });
    if (!row || lvl == null) return null;
    var mins = parseInt(stripTags(row[1]), 10), adj = state && state.bk ? state.bk.adj : 0, want = lvl + bikeBumps() + adj;
    var level = Math.max(1, Math.min(8, want)), over = Math.min(2, Math.max(0, want - 8)), hard = [];
    (steps || []).forEach(function (x) {
      var t = stripTags(x), m = /^(?:From week|من الأسبوع) (\d+)/.exec(t);
      if (!m || w < +m[1]) return;
      var nums = t.slice(t.lastIndexOf('.', t.length - 2) + 1).match(/\d+/g);
      if (nums) hard = nums.map(Number).filter(function (n) { return n > 5 && n < mins - 3; });
    });
    return { week: w, mins: mins, level: level, rpm: (rpm[0] + 5 * over) + '–' + (rpm[1] + 5 * over), hard: hard, hardLevel: Math.min(8, level + 2), adj: adj, top: over > 0 };
  }
  function allWeeksHtml(tb) {
    var th = tb.head.map(function (h) { return '<th>' + h + '</th>'; }).join('');
    var trs = tb.rows.map(function (r) { return '<tr>' + r.map(function (c, ci) { return '<td>' + (ci === 0 ? nameCell(c) : c) + '</td>'; }).join('') + '</tr>'; }).join('');
    return '<details class="allw"><summary>' + esc(T_().allWeeks) + '</summary><div class="tbl-wrap"><table class="tbl"><thead><tr>' + th + '</tr></thead><tbody>' + trs + '</tbody></table></div></details>';
  }
  function weekTableHtml(tb, how, wk, steps, tr) {
    var t = T_(), w = Math.max(1, wk || 1), li = function (a, b, cls) { return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><b class="tv">' + b + '</b></li>'; }, rows = '';
    // Dec 3: the numbers are the week the workouts done have reached (tr), which can be behind the plan week
    var wkLbl = function (n) { return !tr ? t.thisWeek(n) : tr.top && tr.cal >= tr.tw ? t.thisWeek(tr.cal) : tr.tw !== tr.cal ? t.thisWeekT(n, tr.cal) : t.thisWeek(n); };
    if (how === 'col') {
      var ci = Math.min(w, tb.head.length - 1), dis = decided ? '' : ' disabled';
      rows = tb.rows.map(function (r, ri) {
        if (!tb.ex || ri >= EXB.length) return li(nameCell(r[0]), r[ci]);
        var nm = stripTags(r[0]).replace(/ \([A-Za-z][A-Za-z -]*\)$/, '');
        return '<li class="ex-row"><span>' + nameCell(r[0]) + '</span><b class="tv">' + r[ci] + '</b><button type="button" class="rep" data-act="ex-sw" data-s="' + EXB[ri].s + '" aria-label="' + esc(t.exSwapAria(nm)) + '"' + dis + '>' + ICON_SWAP + '</button></li>';
      }).join('');
      return '<div><div class="sub">' + esc(wkLbl(w)) + '</div><ul class="today-list">' + rows + '</ul>' + trainNoteHtml(tr) + allWeeksHtml(tb) + '</div>';
    }
    var bt = bikeToday(tb, steps, wk);
    if (!bt) return '<div>' + allWeeksHtml(tb) + '</div>';
    // the easy start and finish: level 1 at the plan's easy RPM (the steps say the same)
    rows = li(esc(t.bkFirst(5)), esc(t.bkRide(1, '60–65'))) + li(esc(t.bkMain(5, bt.mins - 3)), esc(t.bkRide(bt.level, bt.rpm)), 'main') +
      (bt.hard.length ? li(esc(t.bkHardAt(bt.hard)), esc(t.bkHard(bt.hardLevel))) : '') + li(esc(t.bkLast(3)), esc(t.bkRide(1, '60–65'))) + li(esc(t.bkTotal), esc(t.mins(bt.mins)), 'tot');
    var dis = decided ? '' : ' disabled';
    var adj = '<div class="bk-adj"><span class="q">' + esc(t.bkAdjQ(bt.level)) + '</span><span class="row">' +
      '<button type="button" class="btn sm" data-act="bk-adj" data-n="-1"' + (bt.level <= 1 ? ' disabled' : dis) + '>' + esc(t.bkEasier) + '</button>' +
      '<button type="button" class="btn sm" data-act="bk-adj" data-n="1"' + (bt.level >= 8 ? ' disabled' : dis) + '>' + esc(t.bkHarder) + '</button></span></div>' +
      '<p class="note">' + esc(t.bkAdjHint) + (bt.adj ? ' ' + esc(t.bkAdjNow(bt.adj)) : '') + (bt.top ? ' ' + esc(t.bkTop) : '') + '</p>';
    return '<div><div class="sub">' + esc(wkLbl(bt.week)) + '</div><ul class="today-list">' + rows + '</ul>' + trainNoteHtml(tr) + adj + allWeeksHtml(tb) + '</div>';
  }
  function genericTableHtml(tb, cls) {
    var th = tb.head.map(function (h) { return '<th>' + h + '</th>'; }).join('');
    var trs = tb.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('');
    return '<div class="' + cls + '"><div class="tbl-wrap"><table class="tbl"><thead><tr>' + th + '</tr></thead><tbody>' + trs + '</tbody></table></div></div>';
  }
  // A video for each strength exercise. A how-to step starts with the exercise's name and a colon; in Arabic the
  // real (English) name follows the Arabic one in brackets, so one list serves both languages. Each link opens a
  // YouTube search for that name, which keeps working when single videos are taken down.
  var VIDS = [
    ['chair squat', 'chair squat proper form'], ['incline push-up', 'incline push up proper form'], ['door-frame row', 'doorway row exercise'],
    ['doorway row', 'doorway row exercise'], ['reverse lunge', 'reverse lunge proper form'], ['glute bridge', 'glute bridge proper form'],
    ['crunch', 'crunch exercise proper form'], ['plank', 'forearm plank proper form']
  ];
  var VIDS_IN = [['B-stance squat', 'b stance squat bodyweight'], ['single-leg glute bridge', 'single leg glute bridge proper form']];
  EXB.forEach(function (x) { EXALT[x.s].forEach(function (a) { VIDS.push([a.en.toLowerCase(), a.q]); }); });
  VIDS.push(['superman pull', 'superman pull exercise'], ['lunge', 'forward lunge proper form'], ['hip thrust', 'hip thrust on couch bodyweight']);
  function exAltOf(slot) { var id = state && state.exAlt ? state.exAlt[slot] : null; return id ? exFind(slot, id) : null; }
  function exFind(slot, id) { var L = EXALT[slot] || []; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function exName(x) { return prefs.lang === 'en' ? x.en : x.ar; }
  // the strength card with the picks put in: its row, its step, and what you need
  function applyEx(b, lang) {
    var tb = null, ol = null, need = -1;
    b.body.forEach(function (e, i) {
      if (e.t === 'table' && !tb && e.rows.length >= 8 && stripTags(e.rows[0][0]) === EXB[0][lang]) tb = i;
      else if (e.t === 'ol' && ol == null) ol = i;
      else if (e.t === 'p' && need < 0 && /^(You need:|محتاج:)/.test(stripTags(e.html))) need = i;
    });
    if (tb == null) return b;
    var TB = b.body[tb] = Object.assign({}, b.body[tb]), any = false, needs = [];
    TB.rows = TB.rows.slice(); TB.ex = 1;
    var O = ol != null ? (b.body[ol] = Object.assign({}, b.body[ol], { items: b.body[ol].items.slice() })) : null;
    EXB.forEach(function (x, i) {
      var a = exAltOf(x.s);
      [].concat((a || x).need || []).forEach(function (n) { if (n && needs.indexOf(n) < 0) needs.push(n); });
      if (!a) return;
      any = true;
      var r = TB.rows[i].slice(), reps = a.reps ? a.reps[lang] : null;
      r[0] = a[lang];
      if (reps) for (var c = 1; c < r.length; c++) r[c] = reps[Math.min(c, reps.length) - 1];
      TB.rows[i] = r;
      if (O) for (var j = 0; j < O.items.length; j++) if (stripTags(O.items[j]).indexOf(x[lang] + ':') === 0) { O.items[j] = esc(a.step[lang]); break; }
    });
    if (!any) return b;
    if (O) for (var j2 = 0; j2 < O.items.length; j2++) if (/^(From week 5|من الأسبوع 5)/.test(stripTags(O.items[j2]))) { O.items[j2] += T[lang].exProg; break; }
    if (need >= 0) {
      var N = T[lang].exNeed, order = ['chair', 'counter', 'wall', 'stair', 'sofa', 'bag', 'rug'], L = order.filter(function (k) { return needs.indexOf(k) >= 0; }).map(function (k) { return N[k]; });
      var line = lang === 'en' ? 'You need: ' + (L.length > 2 ? L.slice(0, -1).join(', ') + ', and ' + L[L.length - 1] : L.join(' and ')) + '.'
        : 'محتاج: ' + (L.length > 2 ? L.slice(0, -1).join('، ') + '، و' + L[L.length - 1] : L.join(' و')) + '.';
      b.body[need] = Object.assign({}, b.body[need], { html: line });
    }
    return b;
  }
  function vidLink(q, label) {
    return '<a class="vid" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener noreferrer">' + ICON_PLAY + '<span>' + esc(label) + '</span></a>';
  }
  function stepVideos(x) {
    var txt = stripTags(x), low = txt.toLowerCase(), t = T_(), head = low.split(':')[0], out = '';
    if (low.indexOf(':') > 0) for (var i = 0; i < VIDS.length; i++) {
      if (head === VIDS[i][0] || head.slice(-VIDS[i][0].length - 2) === '(' + VIDS[i][0] + ')') { out = vidLink(VIDS[i][1], t.watch); break; }
    }
    if (!out) VIDS_IN.forEach(function (v) { if (low.indexOf(v[0].toLowerCase()) >= 0) out += vidLink(v[1], t.watchOf(v[0])); });
    return out ? '<span class="vids">' + out + '</span>' : '';
  }
  function stepsHtml(ol, cls, wk) {
    // wk is given only for the exercise cards that carry week numbers; there, a step for a later week stays hidden until that week
    var items = wk == null ? ol.items : ol.items.filter(function (x) { var m = /^(?:From week|من الأسبوع) (\d+)/.exec(stripTags(x)); return !m || wk >= +m[1]; });
    return '<div class="' + cls + '"><div class="sub">' + T_().steps + '</div><ol class="steps" style="counter-reset: st ' + (ol.start - 1) + '">' +
      items.map(function (x) { return '<li><span>' + x + stepVideos(x) + '</span></li>'; }).join('') + '</ol></div>';
  }
  function hintHtml() { return '<p class="hint">' + ICON_SWAP + '<span>' + esc(T_().repHint) + '</span></p>'; }
  function shopGroups(list, S) {
    var key = list === 'f' ? 'first' : 'weekly', subs = ENG.resolve(subMap(S, null)), ex = ENG.mkExtras(mkWeek(addK(S, 1)).byMeal, subs), up = upFor(S);
    var g = ENG.listGroups(prefs.lang, key, subs, ex, up), ge = prefs.lang === 'en' ? g : ENG.listGroups('en', key, subs, ex, up);
    g.forEach(function (o, gi) { o.sig = ge[gi].rows.map(function (r) { return stripTags(r[0]) + '|' + stripTags(r[r.length - 1]); }); });
    var rows = g[0] && g[0].rows;
    if (rows) {
      var cell = function (id) { var r = rows[ENG.BUY[id].row]; return r ? stripTags(r[r.length - 1]) : ''; };
      var setW = function (id, grams) { var r = rows[ENG.BUY[id].row]; if (r) r[r.length - 1] = withWt(r[r.length - 1], grams); };
      var num = function (id) { var m = /\d+/.exec(cell(id)); return m ? +m[0] : 0; };
      var om = /(\d+)\s*(medium|وسط)/.exec(cell('oni')), os = /(\d+)\s*(small|صغير)/.exec(cell('oni'));
      setW('oni', (om ? +om[1] : 0) * PCW.oniM + (os ? +os[1] : 0) * PCW.oniS);
      if (!subs.gar) setW('gar', num('gar') * PCW.gar);
      setW('lem', num('lem') * PCW.lem);
      setW('ora', num('ora') * fruitW(subs));
      setW('egg', num('egg') * 60);
      var tnr = rows[ENG.BUY.tun.row];
      if (tnr && !/\(/.test(stripTags(tnr[tnr.length - 1]))) tnr[tnr.length - 1] += prefs.lang === 'en' ? ' (about 130 g drained each)' : ' (حوالي 130 جرام مصفّية كل علبة)';
    }
    return g;
  }
  // a tick on the shopping list holds what the line said then; if the line changes later, it shows as not bought yet
  function tickOn(v, sig) { return v === true || v === 1 || (typeof v === 'string' && v === sig); }
  // S: shop key the replacements belong to; key: the weekly tick key
  function checklistHtml(list, groups, S, key, gi0) {
    var map = checkMap(list, key), can = decided, t = T_();
    var wk = S && (list === 'w' || list === 'f') ? addK(S, 1) : null, wkOpen = wk && wk >= weekKeys().cur;
    return groups.map(function (g, gi) {
      var kind = tableKind(g.head);
      return '<div class="grp">' + (g.label ? '<h3 class="grp-t">' + g.label + '</h3>' : '') + '<ul class="chk-list">' +
        g.rows.map(function (r, ri) {
          var id = list + (gi + (gi0 || 0)) + '-' + ri, p = rowParts(r, kind === 'ing' ? 'ing' : 'items'), sig = g.sig ? g.sig[ri] || '' : '';
          var v = map[id], on = tickOn(v, sig), moved = typeof v === 'string' && !on, why = g.mk && g.mk[ri] ? g.mk[ri] : '';
          var tags = tagList(g.tags && g.tags[ri]), chg = g.chg ? g.chg[ri] || [] : [];
          var cnt = tags.indexOf('chk') >= 0 && S && kind !== 'ing' ? chkCount(subMap(S, null).chk || '', parseInt(stripTags(p.measure).replace(/,/g, ''), 10)) : '';
          var qa = tags.indexOf('qar') >= 0 && S && kind !== 'ing' ? ENG.altOf('qar', subMap(S, null).qar) : null;
          var gq = qa && ENG.isGreek('qar', qa) && qa.mode !== 'cups' ? measureG(p.measure) : 0;
          if (gq) cnt = '';
          var food = wkOpen && gi + (gi0 || 0) === 0 ? rowFood(ri) : null, nbx = food && nbOn(wk, food);
          var btn = tags.length && S ? '<button type="button" class="rep' + (chg.length ? ' on' : '') + '" data-act="rep" data-ings="' + tags.join(',') + '" data-ctx="g" data-s="' + S + '" data-row="' + id + '" aria-label="' + esc(t.repAria(stripTags(p.name))) + '"' + (can ? '' : ' disabled') + '>' + ICON_SWAP + '</button>' : '';
          if (nbx) return '<li class="is-nb"><span class="chk"><span class="nb-dash" aria-hidden="true">–</span><span><span class="nm">' + p.name + '</span>' + (p.ar ? '<bdi class="ar" lang="ar" dir="rtl">' + p.ar + '</bdi>' : '') +
            '<span class="amt">' + esc(t.nbRow) + '</span></span></span><button type="button" class="btn sm" data-act="nb-undo" data-k="' + wk + '" data-g="' + food + '"' + (can ? '' : ' disabled') + '>' + esc(t.nbBack) + '</button></li>';
          if (food && !on) btn = '<span class="ing-btns">' + btn + nbBtn(wk, food, p.name) + '</span>';
          return '<li class="' + (on ? 'is-done' : '') + '"><label class="chk"><input type="checkbox" data-chk="' + list + '" data-id="' + id + '"' + (sig ? ' data-sig="' + esc(sig) + '"' : '') + (key ? ' data-key="' + key + '"' : '') + (on ? ' checked' : '') + (can ? '' : ' disabled') + '>' +
            '<span><span class="nm">' + p.name + '</span>' + (p.ar ? '<bdi class="ar" lang="ar" dir="rtl">' + p.ar + '</bdi>' : '') + '<span class="amt">' + p.measure + '</span>' + wasHtml(chg) +
            (why ? '<span class="bnote">' + esc(why) + '</span>' : '') + (cnt ? '<span class="bnote">' + esc(t.chkCountNote(cnt, subMap(S, null).chk === 'leg')) + '</span>' : '') + (gq ? '<span class="bnote">' + esc(t.cupNote(ENG.cups(gq, prefs.lang, true))) + '</span>' : '') +
            (moved ? '<span class="bnote warn">' + esc(t.tickChanged) + '</span>' : '') + '</span></label>' + btn + '</li>';
        }).join('') + '</ul></div>';
    }).join('');
  }
  function checkMap(list, key) {
    if (!state) return {};
    if (list === 'f') return state.first || {};
    if (list === 'p') return state.prep || {};
    return state.weekly && state.weekly.key === key ? state.weekly.items : {};
  }
  function countList(list, groups, key) {
    var map = checkMap(list, key), a = 0, b = 0;
    groups.forEach(function (g, gi) { g.rows.forEach(function (r, ri) { b++; if (tickOn(map[list + gi + '-' + ri], g.sig ? g.sig[ri] : '')) a++; }); });
    return [a, b];
  }
  function progHtml(list, groups, key) {
    var c = countList(list, groups, key), pct = c[1] ? Math.round(c[0] * 100 / c[1]) : 0;
    return '<div class="prog" data-prog="' + list + '"' + (key ? ' data-key="' + key + '"' : '') + '><div class="bar"><span style="width:' + pct + '%"></span></div><span class="prog-t">' + esc(T_().bought(c[0], c[1])) + '</span></div>';
  }

  function bodyHtml(body, ctx) {
    var kinds = body.filter(function (e) { return e.t === 'table'; }).map(function (e) { return tableKind(e.head); });
    var hasList = kinds.some(function (k) { return k !== 'generic'; }) || ctx.shop;
    var full = hasList ? 'full' : '';
    var h = '', ti = 0, allSteps = [];
    body.forEach(function (e) { if (e.t === 'ol') allSteps = allSteps.concat(e.items); });
    ctx.weekly = kinds.indexOf('weekcols') >= 0 || kinds.indexOf('weekrows') >= 0;
    body.forEach(function (e, ei) {
      if (e.t === 'p') h += /^<strong>(Your portion, cooked:|نصيبك بعد الطبخ:)<\/strong>/.test(e.html) ? '<p class="cooked">' + e.html + '</p>' : '<p class="' + full + '">' + e.html + '</p>';
      else if (e.t === 'ol') h += stepsHtml(e, full, ctx.weekly ? Math.max(1, ctx.wk || 1) : null);
      else if (e.t === 'ul') h += '<ul class="' + full + '">' + e.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      else if (e.t === 'table') {
        if (ctx.shop) {
          if (ti === 0) { var g = shopGroups('w', ctx.shopS); h += hintHtml() + progHtml('w', g, ctx.shopS) + checklistHtml('w', g, ctx.shopS, ctx.shopS); }
          ti++; return;
        }
        var k = tableKind(e.head);
        if (k === 'ing' || k === 'items') h += ingHtml(e, k, ctx.rc ? { k: ctx.rc.k, d: ctx.rc.d, bi: ctx.rc.bi, s: ctx.rc.s, ti: ei, meal: ctx.rc.meal, old: ctx.rc.old, own: ctx.rc.own } : null);
        else if (k === 'weekcols') h += weekTableHtml(e, 'col', ctx.wk, null, ctx.train);
        else if (k === 'weekrows') h += weekTableHtml(e, 'row', ctx.wk, allSteps, ctx.train);
        else h += genericTableHtml(e, full);
        ti++;
      }
    });
    return h;
  }
  function changesHtml(b) {
    var t = T_(), seen = {}, list = [];
    b.body.forEach(function (e) { (e.chg || []).forEach(function (l) { (l || []).forEach(function (g) { if (!seen[g]) { seen[g] = 1; list.push(g); } }); }); });
    var subs = ENG.resolve(b._x.map), own = b.alt ? (ENG.altDef(b.slot, b.alt) || {}).subs || {} : {};
    list = list.filter(function (g) { return subs[g] && !own[g] && !(permOn(g) && subs[g].id === state.sub.perm[g]); });
    if (!list.length) return '';
    var items = list.map(function (g) {
      var a = subs[g];
      if (!a) return '';
      return '<li><b>' + esc(altName(a)) + '</b> ' + esc(t.insteadOf(baseName(g))) + '.' + (a.note ? ' ' + esc(a.note[prefs.lang]) : '') + '</li>';
    }).join('');
    // what the rest of the week can't make up for a replacement on this card
    var W = mkWeek(b._x.k), sh = W.short.filter(function (n) { return list.some(function (g) { return lowers(g, subs[g], n); }); }), warn = '';
    if (sh.length) {
      var nx = state && state.mk && state.mk[b._x.k] ? mkWeek(addK(b._x.k, 7)) : null;
      var later = nx && sh.every(function (n) { return nx.short.indexOf(n) < 0; });
      warn = '<p class="note warn-t">' + esc(t.mkShort(nutList(sh))) + (later ? ' ' + esc(t.mkNext) : '') + '</p>' + (sh.indexOf('o3') >= 0 ? '<p class="note">' + esc(t.mkO3) + '</p>' : '');
    }
    return '<div class="chg"><div class="sub">' + esc(t.replacedH) + (b.kcalDelta ? ' · ' + esc(t.kcalDelta(b.kcalDelta)) : '') + '</div><ul>' + items + '</ul>' + warn + (b.skip ? '' : holdHtml(b._x.k)) + '</div>';
  }
  // the lines of this meal marked "I didn't have it"
  function skipHtml(b) {
    if (!b.skip || !b.skip.names.length) return '';
    var t = T_(), W = mkWeek(b._x.k), F = DATA.nut.cols, sh = mkShut(b._x.k) ? [] : W.short.filter(function (n) { return b.skip.v && b.skip.v[F.indexOf(n)] > 0; });
    return '<div class="chg skp-box"><div class="sub">' + esc(t.skipH) + (b.skip.kcal ? ' · ' + esc(t.kcalDelta(b.skip.kcal)) : '') + '</div><ul>' +
      b.skip.names.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul><p class="note">' + esc(t.skipWhy) + '</p>' +
      (sh.length ? '<p class="note warn-t">' + esc(t.mkShort(nutList(sh))) + '</p>' + (sh.indexOf('o3') >= 0 ? '<p class="note">' + esc(t.mkO3) + '</p>' : '') : '') + holdHtml(b._x.k) + '</div>';
  }
  // this week can't take all of it: next week does, unless all of it should stay in this week (bigger changes)
  function holdHtml(k) {
    if (!state || k !== weekKeys().cur) return '';
    var t = T_();
    if (holdOn(k)) return '<p class="note">' + esc(t.mkHeld) + '</p><div class="row"><button type="button" class="btn sm" data-act="mk-hold" data-k="' + k + '" data-on="0"' + (decided ? '' : ' disabled') + '>' + esc(t.mkHoldOff) + '</button></div>';
    if (!(state.mk && state.mk[k]) || !mkLeft(mkWeek(k))) return '';
    var x = clone(state); x.mkHold = Object.assign({}, x.mkHold || {}); x.mkHold[k] = 1;
    var fits = !mkLeft(withState(x, function () { return mkWeek(k); }));
    return '<p class="note">' + esc(t.mkSpill) + '</p>' + (fits ? '<div class="row"><button type="button" class="btn sm" data-act="mk-hold" data-k="' + k + '" data-on="1"' + (decided ? '' : ' disabled') + '>' + esc(t.mkHoldOn) + '</button></div>' : '');
  }
  // this card's share of the week's make-up
  function mkHtml(b) {
    if (!b.mk || !b.mk.items.length) return '';
    var t = T_(), W = mkWeek(b._x.k), names = W.alts.map(function (x) { var p = x.split('.'), a = ENG.altOf(p[0], p[1]); return a ? altName(a) : ''; }).filter(Boolean);
    W.skips.forEach(function (s) { s.keys.forEach(function (key) { names.push(t.becauseSkip(skipName(key, s.map), t.wkLong[s.d])); }); });
    Object.keys(W.drops || {}).forEach(function (g) { names.push(t.becauseDrop(skipName(g, W.drops[g]))); });
    (W.altMeals || []).forEach(function (a) { names.push(t.becauseAlt(a.slot, a.d)); });
    // (Dec 9) food eaten on top of the plan, this week's or what last week's left: each day's calories
    var others = names.length;
    (W.xtra || []).forEach(function (x) { names.push(t.becauseXtra(x.kcal, t.wkLong[x.d], x.k < W.k)); });
    return '<div class="chg mk"><div class="sub">' + esc(names.length && !others ? t.mkHeadX : t.mkHead) + (b.mk.kcal ? ' · ' + esc(t.kcalDelta(b.mk.kcal)) : '') + '</div><ul>' +
      b.mk.items.map(function (x) { return '<li>' + esc(stripTags(x)) + '</li>'; }).join('') + '</ul>' +
      (names.length ? '<p class="note">' + esc(t.mkBecause(names.join(prefs.lang === 'en' ? ', ' : '، '))) + '</p>' : '') + '</div>';
  }

  // another meal on this card: instead of what, what it needs that the shopping list hasn't, and the way back
  function altHtml(b, ctx) {
    if (!b.alt) return '';
    var t = T_(), en = prefs.lang === 'en', plan = blockAt(prefs.lang, ctx.k, ctx.d, ctx.bi, null, '');
    var h = '<div class="chg alt-box"><div class="sub">' + esc(t.altH) + '</div><p class="note alt-was">' + esc(t.altWas(stripTags(plan.title))) + '</p>';
    if (altOpen(ctx.k, ctx.d, ctx.bi)) {
      var ex = altExtra(ctx.k, ctx.d, ctx.bi, b.alt);
      if (ex.length) h += '<p class="note alt-nh">' + esc(t.altNeedsH) + '</p><ul>' + ex.map(function (x) {
        return '<li>' + esc(x.name) + (en && x.ar ? ' <bdi class="ar" lang="ar" dir="rtl">' + esc(x.ar) + '</bdi>' : '') + (x.amt ? ' · ' + esc(x.amt) : '') + '</li>';
      }).join('') + '</ul>';
      else h += '<p class="note">' + esc(t.altAllIn) + '</p>';
      h += '<p class="note">' + esc(t.altKeep) + ' ' + esc(t.altMade) + '</p>';
    } else h += '<p class="note">' + esc(t.altMade) + '</p>';
    if (!ctx.old && altCan(ctx.k, ctx.d, ctx.bi)) h += '<div class="row"><button type="button" class="btn sm" data-act="alt-x" data-w="' + ctx.k + '" data-d="' + ctx.d + '" data-bi="' + ctx.bi + '"' + (decided ? '' : ' disabled') + '>' + esc(t.altBack) + '</button></div>';
    return h + '</div>';
  }
  function cardHtml(b, mb, id, flags, ctx) {
    var t = T_();
    // Dec 3: a workout's numbers are the week its kind of workout has reached, not the plan week
    var tr0 = mb.cat === 'exercise' && ctx.dateK ? trainInfo(exKind(ctx.d, ctx.bi), ctx.dateK) : null;
    if (tr0) { var c0 = {}; for (var p0 in ctx) c0[p0] = ctx[p0]; c0.wk = tr0.tw; c0.train = tr0; ctx = c0; }
    var catLabel = mb.cat === 'meal' ? (b.label || t.cat.meal) : t.cat[mb.cat];
    var upd = updatedSet[ctx.k + '|' + ctx.d + '|' + ctx.bi];
    // Dec 15: a workout at another time of its day (that day only)
    var tmKind = mb.cat === 'exercise' && ctx.dateK && !offOn(ctx.dateK) && !(state && state.start && ctx.dateK < state.start) ? exKind(ctx.d, ctx.bi) : null, tmSl = tmKind ? tmOf(ctx.dateK, tmKind) : null;
    var kick = (b.when ? '<span>' + b.when + '</span>' : '') + '<span class="cat">' + catLabel + '</span>' +
      (b.swapped ? '<span class="mv">' + ICON_SWAP + esc(t.movedFrom(b.src)) + '</span>' : '') +
      (tmSl ? '<span class="upd tmx">' + ICON_CLOCK + esc(t.tmChip) + '</span>' : '') +
      (upd ? '<span class="upd">' + esc(t.updatedChip) + '</span>' : '') +
      (b.mk && b.mk.items.length ? '<span class="upd mkx">' + esc(t.mkChip) + '</span>' : '') +
      (b.alt ? '<span class="upd altx">' + ICON_MEAL + esc(t.altChip) + '</span>' : '');
    var side = '<span class="side"><span class="side-top">' + (b.kcal ? '<span class="kcal">' + b.kcal + '</span>' : '') +
      (flags.now ? '<span class="flag">' + t.now + '</span>' : flags.next ? '<span class="flag next">' + t.next + '</span>' : '') + '</span>' + CHEV + '</span>';
    var note = b.note || '';
    if (mb.cat === 'exercise') {
      // "about 20 minutes; 25 from week 4" becomes this week's figure; a bike card says minutes, level and RPM
      var nm = /^\D*(\d+)\D+(\d+)\D+(\d+)\D*$/.exec(stripTags(note)), wkN = Math.max(1, ctx.wk || 1);
      if (nm && /;|؛/.test(note)) note = esc(t.aboutMin(wkN >= +nm[3] ? nm[2] : nm[1]));
      var wtb = null, wst = [];
      b.body.forEach(function (e) { if (e.t === 'table' && tableKind(e.head) === 'weekrows') wtb = e; if (e.t === 'ol') wst = wst.concat(e.items); });
      var bt0 = wtb ? bikeToday(wtb, wst, ctx.wk) : null;
      if (bt0) note = esc(t.bkSum(bt0.mins, bt0.level, bt0.rpm));
    }
    var sum = '<summary><span class="k">' + kick + '</span><span class="ttl">' + b.title + '</span>' +
      (b.arName ? '<bdi class="arn ar" lang="ar" dir="rtl">' + b.arName + '</bdi>' : '') +
      ((note || b.kcalNote) ? '<span class="nt">' + [note, b.kcalNote ? '(' + b.kcalNote + ')' : ''].filter(Boolean).join(' · ') + '</span>' : '') +
      // the shortest gaps to the cards before and after it, for when the day doesn't go by the clock
      (b.gap && !ctx.shop ? '<span class="gap">' + ICON_CLOCK + '<span>' + b.gap.replace(/^<strong>[^<]*<\/strong>\s*/, '') + '</span></span>' : '') + side + '</summary>';
    var dis = decided ? '' : ' disabled';
    var swapB = b.slot && SWD.def[b.slot] && SWD.def[b.slot][ctx.d] && !ctx.past && !b.alt ? '<button type="button" class="btn sm" data-act="swap" data-slot="' + b.slot + '" data-d="' + ctx.d + '"' + dis + '>' + ICON_SWAP + '<span>' + esc(t.swapBtn) + '</span></button>' : '';
    var altB = mb.cat === 'meal' && ENG.altSlot(ctx.d, ctx.bi) && !ctx.old && altCan(ctx.k, ctx.d, ctx.bi) && (b.alt || altAny(ctx.k, ctx.d, ctx.bi)) ?
      '<button type="button" class="btn sm" data-act="alt" data-w="' + ctx.k + '" data-d="' + ctx.d + '" data-bi="' + ctx.bi + '"' + dis + '>' + ICON_MEAL + '<span>' + esc(b.alt ? t.altChange : t.altBtn) + '</span></button>' : '';
    var tmB = tmKind ? '<button type="button" class="btn sm" data-act="tm" data-k="' + ctx.dateK + '" data-d="' + ctx.d + '" data-kind="' + tmKind + '"' + dis + '>' + ICON_CLOCK + '<span>' + esc(tmSl ? t.tmChange : t.tmBtn) + '</span></button>' : '';
    var tools = swapB || altB || tmB ? '<div class="card-tools">' + swapB + altB + tmB + '</div>' : '';
    var isToday = !!ctx.today, tick = '', mealRow = '';
    // a meal eaten today or before: partly followed, or not followed (Nov 26)
    if (mb.cat === 'meal' && (isToday || ctx.past) && ctx.dateK && !offOn(ctx.dateK) && !(state && state.start && ctx.dateK < state.start)) {
      var mv = mealIs(ctx.dateK, ctx.bi), dis4 = decided ? '' : ' disabled';
      var mbtn = function (v, lbl) {
        return '<button type="button" class="btn sm meal-b" data-act="meal" data-k="' + ctx.dateK + '" data-bi="' + ctx.bi + '" data-v="' + v + '" aria-pressed="' + (mv === v) + '"' + dis4 + '>' + (v === 2 ? ICON_X : ICON_PART) + '<span>' + esc(lbl) + '</span></button>';
      };
      mealRow = '<div class="meal-log"><span class="log-t">' + esc(t.mealH) + '</span><div class="card-tools">' + mbtn(1, t.mealPart) + mbtn(2, t.mealOff) + '</div><p class="note meal-hint">' + esc(t.mealHint) + '</p></div>';
      if (mv) sum = sum.replace('<span class="cat">', '<span class="dn ' + (mv === 2 ? 'no' : 'part') + '">' + (mv === 2 ? ICON_X : ICON_PART) + esc(mv === 2 ? t.mealOffT : t.mealPartT) + '</span><span class="cat">');
    }
    // Dec 4: next week's meal on a tab whose day this week (or yesterday) is over: that day's meal, marked from here
    else if (mb.cat === 'meal' && ctx.prevK) {
      var pk = ctx.prevK, pd = parseYmd(pk), pv = mealIs(pk, ctx.bi), dis5 = decided ? '' : ' disabled', pt = '';
      try { pt = stripTags(blockAt(prefs.lang, ymd(sundayOf(pd)), ctx.d, ctx.bi).title); } catch (e) { pt = ''; }
      var pbtn = function (v, lbl) {
        return '<button type="button" class="btn sm meal-b" data-act="meal" data-k="' + pk + '" data-bi="' + ctx.bi + '" data-v="' + v + '" aria-pressed="' + (pv === v) + '"' + dis5 + '>' + (v === 2 ? ICON_X : ICON_PART) + '<span>' + esc(lbl) + '</span></button>';
      };
      mealRow = '<div class="meal-log prev-log"><span class="log-t">' + esc(t.prevMealH(fmtDate(pd), pk === ymd(addDays(clock().day, -1)), pt && pt !== stripTags(b.title) ? shortTitle(pt) : '')) + '</span>' +
        '<div class="card-tools">' + pbtn(1, t.mealPart) + pbtn(2, t.mealOff) + '<button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + pk + '" data-bi="' + ctx.bi + '">' + esc(t.openDay) + '</button></div></div>';
    }
    // exercise can be ticked today and on any past day (a day typed in afterwards)
    if (mb.cat === 'exercise' && ctx.dateK && offOn(ctx.dateK)) tick = '<p class="wgh">' + esc(t.exOffCard) + '</p>';
    if (mb.cat === 'exercise' && (isToday || ctx.past)) {
      var dk = ctx.dateK, kd = exKind(ctx.d, ctx.bi), est = exSt(dk, kd), on = est === 'done', no = est === 'no', pt = est === 'part', dis3 = decided ? '' : ' disabled';
      tick += '<div class="card-tools"><button type="button" class="btn sm ex-b" data-act="ex" data-date="' + dk + '" data-kind="' + kd + '" aria-pressed="' + on + '"' + dis3 + '>' + ICON_CHECK + '<span>' + esc(on ? (isToday ? t.exDoneToday : t.exDoneT) : t.exMark) + '</span></button>' +
        // Nov 27: done, but not all of it
        '<button type="button" class="btn sm ex-p" data-act="ex-part" data-date="' + dk + '" data-kind="' + kd + '" aria-pressed="' + pt + '"' + dis3 + '>' + ICON_PART + '<span>' + esc(t.exPartBtn) + '</span></button>' +
        '<button type="button" class="btn sm ex-n" data-act="ex-no" data-date="' + dk + '" data-kind="' + kd + '" aria-pressed="' + no + '"' + dis3 + '>' + ICON_X + '<span>' + esc(t.exNoBtn) + '</span></button></div>';
      if (pt) {
        var why0 = exPart(dk, kd);
        tick += '<div class="ex-why"><span class="log-t">' + esc(t.exWhyH) + '</span><div class="card-tools">' + EXWHY[kd].map(function (r) {
          return '<button type="button" class="btn sm ex-w" data-act="ex-why" data-date="' + dk + '" data-kind="' + kd + '" data-r="' + r + '" aria-pressed="' + (why0.indexOf(r) >= 0) + '"' + dis3 + '>' + ICON_CHECK + '<span>' + esc(t.exWhy[r]) + '</span></button>';
        }).join('') + '</div></div>';
      }
      if (on) sum = sum.replace('<span class="cat">', '<span class="dn">' + ICON_CHECK + esc(t.exDoneT) + '</span><span class="cat">');
      else if (pt) sum = sum.replace('<span class="cat">', '<span class="dn part">' + ICON_PART + esc(t.exPartT) + '</span><span class="cat">');
      else if (no) sum = sum.replace('<span class="cat">', '<span class="dn no">' + ICON_X + esc(t.exNoT) + '</span><span class="cat">');
      else if (ctx.past && exAuto(dk)) sum = sum.replace('<span class="cat">', '<span class="dn auto">' + ICON_CHECK + esc(t.exAutoT) + '</span><span class="cat">');
    }
    // Dec 4: next week's workout on a tab whose day this week (or yesterday) is over: that day's session, marked from here
    else if (mb.cat === 'exercise' && ctx.prevK) {
      var xk0 = ctx.prevK;
      mealRow = '<div class="meal-log prev-log"><span class="log-t">' + esc(t.prevMealH(fmtDate(parseYmd(xk0)), xk0 === ymd(addDays(clock().day, -1)), '')) + '</span>' +
        exChoiceHtml(xk0, exKind(ctx.d, ctx.bi), 'prev') +
        '<div class="card-tools"><button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + xk0 + '" data-bi="' + ctx.bi + '">' + esc(t.openDay) + '</button></div></div>';
    }
    var weigh = ctx.d === 0 && ctx.bi === 0 && (isToday || ctx.past) ? weighFormHtml(true, ctx.dateK) + (isToday ? weighCheckHtml() : '') : '';
    var wd = (mb.cat === 'meal' || mb.cat === 'prep') && !ctx.shop && !ctx.past ? weighDay(ctx.date) : null;
    if (wd) {
      weigh += '<p class="wgh">' + ICON_SCALE + '<span>' + esc(wd.kind === 'week' ? t.weighCardWeek(wd.n) : t.weighCardDay(wd.line)) + '</span></p>';
      // and a chip on the closed card, so the reminder is seen without opening it
      sum = sum.replace('</span><span class="ttl">', '<span class="upd wg">' + ICON_SCALE + esc(t.weighChip) + '</span></span><span class="ttl">');
    }
    // buying day by day: what this card needs and is not ticked yet
    var miss = buyDay() && decided && (mb.cat === 'meal' || mb.cat === 'prep') && !ctx.shop && !ctx.past && !b.alt ? buyMissing(ctx.k, ctx.d, ctx.bi) : [];
    if (miss.length) {
      var mLate = miss.some(function (x) { return x.st === 'late'; }), mFirst = miss.slice().sort(function (p, q) { return p.obTs - q.obTs; })[0];
      weigh += '<p class="wgh">' + ICON_CART + '<span>' + esc(t.buyCard(miss.map(buyName).join(prefs.lang === 'en' ? ', ' : '، '), mLate ? t.buyByNow : obText(mFirst))) + '</span></p>';
      sum = sum.replace('</span><span class="ttl">', '<span class="upd wg">' + ICON_CART + esc(t.buyChip(miss.length)) + '</span></span><span class="ttl">');
    }
    if (mb.beach && ctx.d === 4 && !ctx.past) weigh += beachCardHtml(ctx.k, ctx.date);
    weigh += cookSwHtml(ctx);
    var inner = ctx.shop && buyDay() ? shopDayHtml(b._x.shopK) : bodyHtml(b.body, { wk: ctx.wk, train: ctx.train, shop: ctx.shop, shopS: b._x.shopK, rc: { k: ctx.k, d: ctx.d, bi: ctx.bi, meal: mb.cat === 'meal', old: !!ctx.old, own: b.alt ? (ENG.altDef(b.slot, b.alt) || {}).subs || null : null } });
    var body = tools + mealRow + weigh + altHtml(b, ctx) + changesHtml(b) + skipHtml(b) + mkHtml(b) + inner + tick;
    return '<li class="tl cat-' + mb.cat + (flags.now ? ' is-now' : '') + (flags.next ? ' is-next' : '') + '" id="tl-' + id + '"><span class="tl-dot" aria-hidden="true"></span>' +
      '<details class="card" data-open="' + id + '"' + (openSet[id] ? ' open' : '') + '>' + sum + '<div class="card-body">' + body + '</div></details></li>';
  }

  // ---------- views ----------
  function welcomeHtml() {
    if (!decided) return '';
    var t = T_(), c = clock();
    if (welcomeStep === 'week' && (askDay1 || !state || !state.mode)) {
      var st = addDays(sundayOf(c.day), -(welcomeWeek - 1) * 7);
      return '<section class="welcome" aria-labelledby="wT"><h2 id="wT">' + esc(t.whichWeek) + '</h2>' +
        '<div class="stepper"><button type="button" data-act="ww-dec" aria-label="' + esc(t.dec) + '">−</button><output aria-live="polite">' + esc(t.week(welcomeWeek)) + '</output><button type="button" data-act="ww-inc" aria-label="' + esc(t.inc) + '">+</button></div>' +
        '<p class="note">' + esc(t.weekStarted(welcomeWeek, fmtDate(st, true))) + '</p>' +
        '<div class="row"><button type="button" class="btn primary" data-act="w-done">' + esc(t.done2) + '</button><button type="button" class="btn quiet" data-act="w-back">' + esc(t.back) + '</button></div></section>';
    }
    if (!askDay1 || !state || !state.start) return '';
    var d1 = parseYmd(state.start), off = diffDays(c.day, d1), dt = fmtDate(d1, true);
    var msg = off <= 0 ? t.day1Today(dt) : t.day1Is(off === 1 ? t.buyTomorrow.toLowerCase() : dt, off === 1 ? dt : '');
    return '<section class="welcome" aria-labelledby="wT"><h2 id="wT">' + esc(t.welcomeTitle) + '</h2><p>' + esc(msg) + '</p>' +
      '<div class="row"><button type="button" class="btn primary" data-act="w-ok">' + esc(t.ok) + '</button><button type="button" class="btn" data-act="w-already">' + esc(t.already) + '</button></div></section>';
  }
  function dayRef(it) {
    var df = diffDays(clock().day, addDays(parseYmd(it.w), it.d));
    if (prefs.lang === 'en') return df === 0 ? "today's" : df === 1 ? "tomorrow's" : ENG.POSS[it.d];
    return df === 0 ? 'النهارده' : df === 1 ? 'بكرة' : ENG.DAY_AR[it.d];
  }
  function todoText(it) {
    var en = prefs.lang === 'en', ref = dayRef(it), s;
    var fromA = it.from === 'fridge' ? 'التلاجة' : 'الفريزر', toA = it.to === 'fridge' ? 'للتلاجة' : 'للفريزر';
    if (it.k === 'chk') s = en ? (it.cond ? "If you've already bagged the chicken: move" : 'Move') + ' the ⟦chk.#200⟧ g ⟦chk.c⟧ ⟦chk.pc⟧ from the ' + it.from + ' to the ' + it.to + ". It's " + ref + ' lunch now.'
      : (it.cond ? 'لو كنت قسّمت الفراخ خلاص: ' : '') + 'انقل ⟦chk.pcA⟧ ⟦chk.AFA⟧ الـ⟦chk.#200⟧ جرام من ' + fromA + ' ' + toA + '، عشان بقت غدا ' + ref + '.';
    else if (it.k === 'ful') s = en ? 'Move the other half can of ful from the ' + it.from + ' to the ' + it.to + ". It's " + ref + ' breakfast now.'
      : 'انقل نص علبة الفول التاني من ' + fromA + ' ' + toA + '، عشان بقى فطار ' + ref + '.';
    else s = en ? 'Move the small box of ⟦chp.n⟧ from the ' + it.from + ' to the ' + it.to + ". It's " + ref + ' lunch now.'
      : 'انقل علبة ⟦chp.ANA⟧ الصغيرة من ' + fromA + ' ' + toA + '، عشان بقت لغدا ' + ref + '.';
    return ENG.fill(s, prefs.lang, ENG.resolve(subMap(addK(it.w, -1), null)), {});
  }
  function todoHtml() {
    if (!state || !state.sw || !state.sw.todo.length) return '';
    var t = T_(), today = ymd(clock().day);
    var items = state.sw.todo.filter(function (x) { return addK(x.w, x.d) >= today; });
    if (!items.length) return '';
    return '<section class="todo" aria-labelledby="todoT"><h3 class="todo-t" id="todoT">' + esc(t.doNow) + '</h3><ul>' + items.map(function (x) {
      return '<li><span>' + esc(todoText(x)) + '</span><button type="button" class="btn sm" data-act="todo-done" data-k="' + x.k + '" data-w="' + x.w + '">' + esc(t.gotIt) + '</button></li>';
    }).join('') + '</ul></section>';
  }

  // ---------- which days the day buttons show: the coming days, or a past week (back to the plan's first week, 12 at most) ----------
  function navMin() {
    var cur = weekKeys().cur, lim = addK(cur, -84);
    if (state && state.start) { var s0 = ymd(sundayOf(parseYmd(state.start))); if (s0 > lim) lim = s0; }
    return lim > cur ? cur : lim;
  }
  function navOk(k) { return YMD.test(k) && k >= navMin() && k <= weekKeys().cur; }
  // earlier: from the coming days to this week (last week on a Sunday, when this week is the coming days), then week by week
  function navStep(dir) {
    var cur = weekKeys().cur, sun = clock().dow === 0;
    if (dir < 0) {
      var to = navWk ? addK(navWk, -7) : (sun ? addK(cur, -7) : cur);
      if (to >= navMin()) navWk = to;
    } else if (navWk) {
      var nx = addK(navWk, 7);
      navWk = nx > cur || (nx === cur && sun) ? null : nx;
    }
  }
  function navHtml() {
    var t = T_(), c = clock(), cur = weekKeys().cur, sun = c.dow === 0, lbl, a, b2;
    var canPrev = navWk ? addK(navWk, -7) >= navMin() : (sun ? addK(cur, -7) : cur) >= navMin();
    if (!navWk) { lbl = t.navComing; a = c.day; b2 = addDays(c.day, 6); }
    else { lbl = navWk === cur ? t.navThis : navWk === addK(cur, -7) ? t.navLast : t.navWeekOf(fmtShort(parseYmd(navWk))); a = parseYmd(navWk); b2 = addDays(a, 6); }
    if (!canPrev && !navWk) return '';
    return '<div class="wknav" role="group" aria-label="' + esc(t.navAria) + '">' +
      '<button type="button" class="btn quiet sm" data-act="wk-prev" aria-label="' + esc(t.navPrevAria) + '"' + (canPrev ? '' : ' disabled') + '><span aria-hidden="true">' + (prefs.lang === 'ar' ? '›' : '‹') + '</span> ' + esc(t.navPrev) + '</button>' +
      '<span class="wk-lbl"><b>' + esc(lbl) + '</b><small>' + esc(fmtDate(a) + ' – ' + fmtDate(b2)) + '</small></span>' +
      '<button type="button" class="btn quiet sm" data-act="wk-next" aria-label="' + esc(t.navNextAria) + '"' + (navWk ? '' : ' disabled') + '>' + esc(t.navNext) + ' <span aria-hidden="true">' + (prefs.lang === 'ar' ? '‹' : '›') + '</span></button></div>';
  }
  // The day's water: the bottle is filled twice, and each fill has its own row of glass times, drunk one at each time
  // until it's empty. A fill line reads "<label>: time · time · ... . <how it ends>."
  function waterHtml(w) {
    var fills = w.fills.map(function (x) {
      var i = x.indexOf(': '), lbl = i > 0 ? x.slice(0, i) : '', rest = i > 0 ? x.slice(i + 2) : x;
      var j = rest.lastIndexOf('. ', rest.length - 2), times = j > 0 ? rest.slice(0, j) : rest, end = j > 0 ? rest.slice(j + 2) : '';
      return '<li class="w-fill"><div class="w-lbl">' + lbl + '</div><ul class="w-times">' + times.split(' · ').map(function (tm) { return '<li>' + tm + '</li>'; }).join('') + '</ul>' +
        (end ? '<div class="w-end">' + end + '</div>' : '') + '</li>';
    }).join('');
    return '<section class="water" aria-label="' + esc(stripTags(w.head).split(/[.:]/)[0]) + '">' + ICON_DROP + '<div class="w-body"><p>' + w.head + '</p><ol class="w-fills">' + fills + '</ol><p class="w-note">' + w.note + '</p></div>' +
      '<button type="button" class="w-hide" data-act="water-hide" aria-label="' + esc(T_().waterHideAria) + '">' + ICON_X + '</button></section>';
  }
  function planHtml() {
    var t = T_(), D = D_(), c = clock(), today = c.dow, lang = prefs.lang;
    if (selDay == null) selDay = today;
    if (navWk && !navOk(navWk)) navWk = null;
    var day = D.days[selDay], M = META.days[selDay];
    var W = navWk ? parseYmd(navWk) : weekOfDay(selDay), k = ymd(W), date = addDays(W, selDay);
    var viewWk = weekNo(date), todayK = ymd(c.day), dateK = ymd(date), isToday = dateK === todayK, past = dateK < todayK;
    var blocks = day.blocks.map(function (x, bi) { return blockAt(lang, k, selDay, bi); });
    if (buyDay() && selDay === 6) blocks[1].title = t.buyShopT;
    var h = todoHtml() + notesHtml() + buyBannerHtml();
    h += navHtml();
    h += '<div class="days" role="tablist" aria-label="' + esc(t.days) + '">';
    for (var i = 0; i < 7; i++) {
      var di = ymd(addDays(navWk ? parseYmd(navWk) : weekOfDay(i), i)), it = di === todayK, ip = di < todayK;
      h += '<button type="button" role="tab" class="day' + (it ? ' is-today' : '') + (ip ? ' is-past' : '') + '" data-act="day" data-d="' + i + '" aria-selected="' + (i === selDay) + '"' + (it ? ' aria-current="date"' : '') +
        ' aria-label="' + esc(t.day(i + 1) + ', ' + fmtDate(parseYmd(di), true) + (it ? ', ' + t.today : ip ? ', ' + t.pastDay : '')) + '"><span class="day-n">' + (i + 1) + '</span><span class="day-w">' + esc(t.wk[i]) + '</span></button>';
    }
    h += '</div>';
    h += '<div class="dayhead"><h2>' + esc(t.day(day.n)) + ' · ' + day.name + '</h2><div class="row"><span class="chip">' + day.kind + '</span><span class="chip">' + esc(fmtDate(date) + (k > weekKeys().cur ? ' · ' + t.nextWkChip : '')) + '</span>' +
      (viewWk ? '<span class="chip wk">' + esc(t.week(viewWk)) + '</span>' : '') +
      (isToday ? '<span class="chip">' + esc(t.today) + '</span>' : '<button type="button" class="btn quiet" style="padding:4px 10px;font-size:13px" data-act="today">' + esc(t.backToday) + '</button>') + '</div></div>';
    if (past) h += '<p class="past-note">' + ICON_CHECK + '<span>' + esc(k < addK(weekKeys().cur, -7) ? t.pastOld : t.pastNote) + '</span></p>';
    // Dec 4: a tab showing next week's day when this week's (or yesterday) is over: its meals' marks come here too
    var prevK = null, pk0 = ymd(addDays(date, -7));
    if (!navWk && !notStartedYet() && pk0 < todayK && (pk0 >= ymd(sundayOf(c.day)) || pk0 === ymd(addDays(c.day, -1))) && !(state && state.start && pk0 < state.start) && !offOn(pk0)) prevK = pk0;
    var isOff = offOn(dateK);
    if (!notStartedYet()) h += offHtml(dateK, isToday);
    if (!notStartedYet() && (isToday || past) && !offOn(dateK) && (!state || !state.start || dateK >= state.start)) h += dayLogHtml(dateK, selDay, isToday);
    if (isToday && !isOff && !notStartedYet()) h += cancHtml(k, selDay);
    if (day.water && day.water.head && !isOff && prefs.water) h += waterHtml(day.water);

    var flags = { now: -1, next: -1 };
    if (notStartedYet()) {
      h += '<div class="banner"><p>' + esc(t.notStarted(fmtDate(parseYmd(state.start), true))) + '</p></div>';
    } else if (isToday && !isOff) {
      flags = nowNext(selDay, c.m, trainWk('b', ymd(c.day)) || weekNo(c.day), todayK);
      var pick = flags.now >= 0 ? flags.now : flags.next;
      if (pick >= 0) {
        var b = blocks[pick], mb = M.blocks[pick];
        var lbl = mb.cat === 'meal' ? (b.label || t.cat.meal) + ': ' + b.title : b.title;
        h += '<button type="button" class="status" data-act="goto" data-b="' + pick + '"><span class="flag' + (flags.now >= 0 ? '' : ' next') + '">' + (flags.now >= 0 ? t.now : t.next) + '</span><span class="s-t">' + lbl + (b.when ? '<small>' + b.when + '</small>' : '') + '</span></button>';
      } else {
        var td = (today + 1) % 7, first = blockAt(lang, ymd(weekOfDay(td)), td, 0);
        h += '<div class="status done"><span class="s-t">' + esc(t.done) + '<small>' + t.tomorrow((first.when ? first.when + ' · ' : '') + first.title) + '</small></span></div>';
      }
    }

    h += '<div class="filters">' +
      '<label class="sw cat-wake"><input type="checkbox" class="switch" id="swWake"' + (prefs.wake ? ' checked' : '') + '><span class="cat-dot" aria-hidden="true"></span>' + esc(t.showWake) + '</label>' +
      '<label class="sw cat-exercise"><input type="checkbox" class="switch" id="swEx"' + (prefs.ex ? ' checked' : '') + '><span class="cat-dot" aria-hidden="true"></span>' + esc(t.showEx) + '</label>' +
      '<label class="sw cat-water"><input type="checkbox" class="switch" id="swWater"' + (prefs.water ? ' checked' : '') + '><span class="cat-dot" aria-hidden="true"></span>' + esc(t.showWater) + '</label>' +
      '<label class="sw"><input type="checkbox" class="box" id="cbSimple"' + (prefs.simple ? ' checked' : '') + '>' + esc(t.simple) + '</label></div>';

    h += '<ol class="timeline">';
    orderAt(selDay, dateK).forEach(function (bi) {
      var b = blocks[bi], mb = M.blocks[bi];
      if (!visible(mb, k, selDay, bi)) return;
      h += cardHtml(b, mb, selDay + '-' + bi, { now: flags.now === bi, next: flags.next === bi }, { wk: viewWk, shop: !!mb.shop, k: k, d: selDay, bi: bi, date: date, dateK: dateK, today: isToday, past: past, old: k < addK(weekKeys().cur, -7), prevK: prevK });
    });
    h += '</ol>';
    return h;
  }

  function grocHtml() {
    var t = T_(), c = clock(), lang = prefs.lang, h = '<h2>' + esc(t.groc) + '</h2>' + buyModeHtml() + altBuyHtml();
    if (buyDay()) return h + buyListHtml();
    var isNew = mode() === 'new' && state && state.start;
    var wait = decided ? '' : '<p class="chk-wait">' + esc(t.waiting) + '</p>';
    if (isNew) {
      var sat = addDays(parseYmd(state.start), -1), S = ymd(sat), fg = shopGroups('f', S);
      h += '<p class="lede">' + esc(t.grocFirst(fmtDate(sat, true))) + '</p>' + hintHtml();
      h += progHtml('f', fg, null) + wait + checklistHtml('f', fg, S, null);
    } else {
      var S2 = shopKey(c.day), wg = shopGroups('w', S2), curK = weekKeys().cur;
      // switched to all at once in the middle of this week: the rest of it, instead of the whole week's list (bought on
      // the Saturday before); on Saturday, the shopping day, next week's list comes after it
      var rest = state && state.buy && state.buy.rest && state.buy.rest[curK] != null;
      if (rest) h += restHtml(curK, addK(S2, 1) !== curK);
      if (!rest || addK(S2, 1) !== curK) {
        h += '<p class="lede">' + esc(t.grocFor(fmtDate(parseYmd(S2), true))) + ' ' + ENG.listIntro(lang, 'weekly', ENG.resolve(subMap(S2, null))).join(' ') + '</p>' + hintHtml();
        h += progHtml('w', wg, S2) + wait + checklistHtml('w', wg, S2, S2);
      }
    }
    h += '<div class="row"><button type="button" class="btn quiet" data-act="clear-list" data-l="' + (isNew ? 'f' : 'w') + '"' + (decided ? '' : ' disabled') + '>' + esc(t.clearAll) + '</button></div>';
    return h;
  }

  function outHtml() {
    var O = D_().out;
    var h = '<h2>' + O.title + '</h2><p class="lede">' + O.intro + '</p><div class="out-list">';
    O.rows.forEach(function (r) {
      h += '<article class="out-card"><h3>' + r[0] + '</h3><p>' + r[1] + '</p><div class="row"><span class="chip">' + stripTags(O.head[2]) + ': ' + r[2] + '</span></div></article>';
    });
    h += '</div>' + (O.outro ? '<p class="callout">' + O.outro + '</p>' : '');
    return h;
  }

  function startHtml() {
    var t = T_(), lang = prefs.lang;
    var d1 = state && state.start ? parseYmd(state.start) : nextSunday(clock().day);
    var sat = addDays(d1, -1), S = ymd(sat);
    var subs = ENG.resolve(subMap(S, null)), opts = { perm: arrFor(ymd(d1)), subs: subs, cook: buyCookFor(ymd(d1)), up: upFor(S) };
    var b0 = ENG.beforeBlock(lang, 0, opts), b1 = ENG.beforeBlock(lang, 1, opts), fg = shopGroups('f', S), byDay = buyDay();
    var h = '<h2>' + esc(t.startTitle) + '</h2><div class="banner"><p>' + t.startBanner(esc(fmtDate(d1, true)), esc(fmtDate(sat, true))) + '</p></div>';
    // 1. shopping
    h += '<article class="step-card"><h3>' + b0.title + '</h3>';
    b0.body.forEach(function (e) { if (e.t === 'ol') e.items.forEach(function (x) { h += '<p>' + x + '</p>'; }); });
    if (byDay) h = h.slice(0, h.lastIndexOf('<article class="step-card">')) + '<article class="step-card"><h3>' + b0.title + '</h3><p>' + esc(t.buyStart) + '</p><div class="row"><button type="button" class="btn primary" data-act="tab" data-v="groc">' + esc(t.buyOpenList) + '</button></div></article>';
    else h += progHtml('f', fg, null) + '<div class="row"><button type="button" class="btn primary" data-act="tab" data-v="groc">' + esc(t.openList) + '</button></div></article>';
    // 2. after shopping: bag the meat and fish (buying day by day, nothing is bought for the whole week)
    if (!byDay) {
      h += '<article class="step-card"><h3>' + b1.title + '</h3>' + (b1.note ? '<p class="note">' + b1.note + '</p>' : '') + changesHtmlLite(b1, subs);
      var stepNo = 0;
      b1.body.forEach(function (e, ei) {
        if (e.t === 'table') h += ingHtml(e, tableKind(e.head) === 'ing' ? 'ing' : 'items', { s: S, ti: ei });
        else if (e.t === 'p') h += '<p>' + e.html + '</p>';
        else if (e.t === 'ol') {
          var map = checkMap('p');
          h += '<div><div class="sub">' + esc(t.steps) + '</div><ol class="steps checks">' + e.items.map(function (x) {
            var id = (byDay ? 'p2-' : 'p1-') + (stepNo++), on = !!map[id];
            return '<li class="' + (on ? 'is-done' : '') + '"><input type="checkbox" id="c-' + id + '" data-chk="p" data-id="' + id + '"' + (on ? ' checked' : '') + (decided ? '' : ' disabled') + '><label for="c-' + id + '"><span>' + x + '</span></label></li>';
          }).join('') + '</ol></div>';
        }
      });
      h += '</article>';
    }
    h += '<div class="set-list"><div class="set-row"><span class="lbl">' + esc(t.moveDay1) + '<small>' + esc(fmtDate(d1, true)) + '</small></span><div class="row">' +
      '<button type="button" class="btn" data-act="d1-earlier">' + esc(t.earlier) + '</button><button type="button" class="btn" data-act="d1-later">' + esc(t.later) + '</button></div></div></div>';
    return h;
  }
  function changesHtmlLite(b, subs) { b._x = { map: {} }; Object.keys(subs).forEach(function (g) { b._x.map[g] = subs[g].id; }); return changesHtml(b); }

  function settingsHtml() {
    var t = T_(), c = clock(), wk = weekNo(c.day), lang = prefs.lang, dis = decided ? '' : ' disabled';
    var h = '<h2>' + esc(t.settings) + '</h2>' + saveSectionHtml() + '<h3 class="set-h">' + esc(t.setGen) + '</h3><div class="set-list">';
    h += '<div class="set-row"><span class="lbl">' + esc(t.language) + '</span><div class="seg" role="group" aria-label="' + esc(t.language) + '">' +
      '<button type="button" data-act="lang" data-l="en" aria-pressed="' + (prefs.lang === 'en') + '">English</button><button type="button" data-act="lang" data-l="ar" lang="ar" aria-pressed="' + (prefs.lang === 'ar') + '">عربي</button></div></div>';
    h += '<div class="set-row"><span class="lbl">' + esc(t.theme) + '<small>' + esc(t.themeSub) + '</small></span><div class="seg" role="group" aria-label="' + esc(t.theme) + '">' +
      ['auto', 'light', 'dark'].map(function (k) { return '<button type="button" data-act="theme-set" data-t="' + k + '" aria-pressed="' + (prefs.theme === k) + '">' + esc(t.themeOpt[k]) + '</button>'; }).join('') + '</div></div>';
    if (state && state.mode === 'new' && state.start) {
      h += '<div class="set-row"><span class="lbl">' + esc(t.day1) + '<small>' + esc(fmtDate(parseYmd(state.start), true)) + '</small></span><div class="row">' +
        '<button type="button" class="btn" data-act="d1-earlier">' + esc(t.earlier) + '</button><button type="button" class="btn" data-act="d1-later">' + esc(t.later) + '</button></div></div>';
    } else if (state && state.start && wk) {
      h += '<div class="set-row"><span class="lbl">' + esc(t.planWeek) + '<small>' + esc(t.weekInfo(fmtDate(parseYmd(state.start), true))) + '</small></span>' +
        '<div class="stepper"><button type="button" data-act="sw-dec" aria-label="' + esc(t.dec) + '"' + (wk <= 1 ? ' disabled' : '') + '>−</button><output aria-live="polite">' + esc(t.week(wk)) + '</output><button type="button" data-act="sw-inc" aria-label="' + esc(t.inc) + '">+</button></div></div>';
    } else {
      h += '<div class="set-row"><span class="lbl">' + esc(t.planWeek) + '<small>' + esc(t.notSet) + '</small></span><button type="button" class="btn" data-act="set-week"' + dis + '>' + esc(t.setWeek) + '</button></div>';
    }
    h += '<div class="set-row"><span class="lbl">' + esc(t.restart) + '<small>' + esc(t.restartSub) + '</small></span><button type="button" class="btn" data-act="restart"' + dis + '>' + esc(t.restartBtn) + '</button></div>';
    h += '<div class="set-row"><span class="lbl">' + esc(t.clearWeek) + '<small>' + esc(t.clearWeekSub) + '</small></span><button type="button" class="btn" data-act="clear-list" data-l="w"' + dis + '>' + esc(t.clearWeekBtn) + '</button></div>';
    h += '</div>';
    // swaps and replacements
    h += '<h3 class="set-h">' + esc(t.changesH) + '</h3><div class="set-list">';
    var p = permArr(), lines = [];
    ['B', 'L', 'D'].forEach(function (slot) {
      ENG.HOME[slot].forEach(function (d) { if (p[slot][d] !== d) lines.push(esc(t.slotDay(slot, d)) + ': ' + ENG.recipeInfo(lang, slot, d, p).title); });
    });
    h += '<div class="set-row"><span class="lbl">' + esc(t.permSwaps) + '<small>' + (lines.length ? lines.join('<br>') : esc(t.noneSwaps)) + '</small></span>' +
      (lines.length ? '<button type="button" class="btn" data-act="reset-perm"' + dis + '>' + esc(t.resetPerm) + '</button>' : '') + '</div>';
    var ps = state && state.sub ? state.sub.perm : {}, pk = Object.keys(ps);
    h += '<div class="set-row"><span class="lbl">' + esc(t.permSubs) + (pk.length ? '' : '<small>' + esc(t.noneSubs) + '</small>') + '</span></div>';
    pk.forEach(function (g) {
      var a = ENG.altOf(g, ps[g]);
      h += '<div class="set-row"><span class="lbl">' + esc(altName(a)) + '<small>' + esc(t.insteadOf(baseName(g))) + '</small></span><button type="button" class="btn sm" data-act="reset-sub" data-ing="' + g + '"' + dis + '>' + esc(t.undo) + '</button></div>';
    });
    var n = countOneOff();
    if (n) h += '<div class="set-row"><span class="lbl">' + esc(t.oneOff) + '<small>' + esc(t.oneOffN(n)) + '</small></span><button type="button" class="btn" data-act="reset-oneoff"' + dis + '>' + esc(t.clearOneOff) + '</button></div>';
    EXB.forEach(function (x) {
      var a = exAltOf(x.s);
      if (!a) return;
      h += '<div class="set-row"><span class="lbl">' + esc(stripTags(exName(a))) + '<small>' + esc(t.insteadOf(stripTags(exName(x)))) + '</small></span><button type="button" class="btn sm" data-act="ex-reset" data-s="' + x.s + '"' + dis + '>' + esc(t.undo) + '</button></div>';
    });
    h += '</div>';
    h += cookHtml() + awayHtml();
    return h;
  }
  // Monday's and Wednesday's dinner: the usual way, and the weeks switched just once
  function cookHtml() {
    var t = T_(), dis = decided ? '' : ' disabled', def = state && state.cook && state.cook.def === 'ahead' ? 'ahead' : 'same';
    var h = '<h3 class="set-h">' + esc(t.cookH) + '</h3><div class="set-list">';
    h += '<div class="set-row col"><span class="lbl">' + esc(t.cookRow) + '<small>' + esc(t.cookSub) + '</small></span><div class="seg" role="group" aria-label="' + esc(t.cookRow) + '">' +
      '<button type="button" data-act="cook-def" data-v="same" aria-pressed="' + (def === 'same') + '"' + dis + '>' + esc(t.cookSame) + '</button>' +
      '<button type="button" data-act="cook-def" data-v="ahead" aria-pressed="' + (def === 'ahead') + '"' + dis + '>' + esc(t.cookAhead) + '</button></div></div>';
    var today = ymd(clock().day), x = state && state.cook ? state.cook.x : {};
    Object.keys(x).filter(function (k) { return x[k] && cookAt(k) !== def && k >= today; }).sort().forEach(function (k) {
      h += '<div class="set-row"><span class="lbl">' + esc(t.cookOnce(fmtDate(parseYmd(k), true), cookAt(k) === 'ahead')) + '</span><button type="button" class="btn sm" data-act="cook-x" data-k="' + k + '" data-v="' + def + '"' + dis + '>' + esc(t.undo) + '</button></div>';
    });
    return h + '</div>';
  }
  // days away: the beach house with the food in the cooler bag, and days not following the plan
  function awayHtml() {
    var t = T_(), dis = decided ? '' : ' disabled', h = '<h3 class="set-h">' + esc(t.awayH) + '</h3><div class="set-list">';
    if (COOLER >= 0) {
      var bk = beachWk(), on = beachOn(bk), lbl = t.beachRow(bk === weekKeys().cur ? t.beachThis : t.beachNext);
      h += '<div class="set-row"><span class="lbl">' + esc(lbl) + '<small>' + esc(t.beachSub) + '</small></span><div class="seg" role="group" aria-label="' + esc(lbl) + '">' +
        '<button type="button" data-act="beach" data-k="' + bk + '" data-v="0" aria-pressed="' + !on + '"' + dis + '>' + esc(t.buyNo) + '</button>' +
        '<button type="button" data-act="beach" data-k="' + bk + '" data-v="1" aria-pressed="' + on + '"' + dis + '>' + esc(t.buyYes) + '</button></div></div>';
    }
    var today = ymd(clock().day), offs = state && state.off ? Object.keys(state.off).filter(function (k) { return state.off[k] === 1 && k >= today; }).sort() : [];
    h += '<div class="set-row col"><span class="lbl">' + esc(t.offRow) + '<small>' + esc(t.offSub) + '</small></span>' +
      (offs.length ? '' : '<small class="set-none">' + esc(t.offNone) + '</small>') + '</div>';
    offs.forEach(function (k) {
      h += '<div class="set-row"><span class="lbl">' + esc(fmtDate(parseYmd(k), true)) + '</span><button type="button" class="btn sm" data-act="off" data-k="' + k + '" data-v="0"' + dis + '>' + esc(t.offBack) + '</button></div>';
    });
    return h + '</div>';
  }
  // the day page: the switch, and the rules when it is on
  // the diet not quite followed, a workout not done: marked here, shown on Progress next to the weigh-ins
  function dayLogHtml(dateK, d, isToday) {
    var t = T_(), dis = decided ? '' : ' disabled', kinds = dayKinds(d), dp = dietFlag(dateK), mc = mealCount(dateK);
    function b(act, on, lbl, extra) { return '<button type="button" class="log-b' + (on ? ' on' : '') + '" data-act="' + act + '" data-k="' + dateK + '"' + (extra || '') + ' aria-pressed="' + on + '"' + dis + '>' + (on ? ICON_CHECK : ICON_X) + '<span>' + esc(lbl) + '</span></button>'; }
    var h = b('diet', dp, t.dietNo);
    if (kinds.length) {
      h += b('ex-none', kinds.every(function (k) { return exIs(dateK, k) === 'no'; }), t.exNoAll, ' data-d="' + d + '"');
      if (kinds.length > 1) kinds.forEach(function (k) { h += b('ex-no', exIs(dateK, k) === 'no', k === 'b' ? t.exNoBike : t.exNoStr, ' data-date="' + dateK + '" data-kind="' + k + '"'); });
    }
    // (Dec 9) something eaten on top of the plan, with its calories: asked for as long as its week can still be made up
    if (xtOpen(dateK)) h += '<button type="button" class="log-b add" data-act="xt-add" data-k="' + dateK + '"' + dis + '>' + ICON_PLUS + '<span>' + esc(t.xtBtn) + '</span></button>';
    return '<section class="day-log" aria-label="' + esc(isToday ? t.logH : t.logHDay) + '"><span class="log-t">' + esc(isToday ? t.logH : t.logHDay) + '</span><div class="log-btns">' + h + '</div>' +
      '<p class="note log-hint">' + esc(mc.off || mc.part ? t.logMeals(mc.off, mc.part) : t.logMealHint) + '</p>' + xtDayHtml(dateK) + '</section>';
  }
  // can extra food be added on that day: today or before, and no further back than last week (older can't be made up)
  function xtOpen(dateK) { return dateK <= ymd(clock().day) && dateK >= addK(weekKeys().cur, -7) && xtCounts(dateK); }
  // a day's extra food under "How today went": each one with its calories and a way to take it off again, then what the
  // plan does about its week's
  function xtDayHtml(dateK) {
    var t = T_(), list = xtList(dateK), dis = decided ? '' : ' disabled';
    if (!list.length) return '';
    return '<ul class="xt-list">' + list.map(function (x) {
      var nm = x.n || t.xtNoName;
      return '<li><span class="xt-n">' + esc(nm) + '</span><span class="xt-k">' + esc(t.xtKcal(x.k)) + '</span>' +
        '<button type="button" class="btn quiet sm" data-act="xt-del" data-k="' + dateK + '" data-id="' + x.id + '" aria-label="' + esc(t.xtDelAria(nm, x.k)) + '"' + dis + '>' + esc(t.xtDel) + '</button></li>';
    }).join('') + '</ul>' + xtSumHtml(ymd(sundayOf(parseYmd(dateK))), xtDay(dateK));
  }
  // What the plan does about week k's extra food (this week's or last week's): made up in that week's meals still ahead,
  // in the week after it, or (what neither can take without cutting into what the body needs) not at all.
  // dayKcal: the calories listed just above it (the week's total is said when it is more than those)
  // pv: said before it is added, under the meals that would change for it
  function xtSumText(k, dayKcal, pv) {
    var t = T_(), cur = weekKeys().cur, last = k === addK(cur, -7);
    if (k !== cur && !last) return '';
    // X: what the meals are to make up for; H: what they were left as they are for (chosen when it was added)
    var X = xtWeek(k).reduce(function (a, x) { return a + x.kcal; }, 0), H = xtHeldK(k), msg = '';
    if (!X && !H) return '';
    function ab(n) { return Math.max(10, Math.round(n / 10) * 10); }
    if (X) {
      // left: what that week passes on (or, when it passes nothing on, what its own meals could not take out); 70 kcal
      // or less either way is within what the plan lets be
      var W = mkWeek(k), nx = addK(k, 7), cv = mkCarries(k) ? mkCarryV(nx) : null, left = cv ? cv[0] : (W.xleft > 70 ? W.xleft : 0), stays = false, reps = W.alts.length > 0;
      if (!(left > 0)) msg = X <= 70 && (last || !Object.keys(W.byMeal).length) ? t.xtSmall : pv && !last ? t.xtOkPv : t.xtOk(last);
      else if (!cv) { msg = t.xtStay(ab(left)); stays = true; }
      else {
        // R: what the week after it can't take out either
        var N = mkWeek(nx), R = Math.min(left, N.xleft || 0), none = X - left < 35;
        stays = R > 70; reps = reps || N.alts.length > 0;
        msg = R > left - 35 ? t.xtNone(ab(left), last) : stays ? t.xtPart(ab(left), ab(R), last, none) : t.xtNext(ab(left), last, none);
      }
      // when some of it stays and replacements are in play: they are what took the room (the plan already gives less for them)
      if (stays && reps) msg += ' ' + t.xtRoom;
    }
    return (X + H > dayKcal ? t.xtWeekTot(X + H, last) + ' ' : '') + msg + (H ? (msg ? ' ' : '') + t.xtHeld(H, !!X) : '');
  }
  function xtSumHtml(k, dayKcal) { var s = xtSumText(k, dayKcal); return s ? '<p class="note xt-sum">' + esc(s) + '</p>' : ''; }
  function offHtml(dateK, isToday) {
    var t = T_(), dis = decided ? '' : ' disabled';
    if (!offOn(dateK)) return '<div class="off-sw"><button type="button" class="btn quiet sm" data-act="off" data-k="' + dateK + '" data-v="1"' + dis + '>' + esc(isToday ? t.offBtnToday : t.offBtnDay) + '</button></div>';
    return '<section class="offday" aria-labelledby="offT"><h3 id="offT" tabindex="-1">' + esc(isToday ? t.offT : t.offTDay) + '</h3><p>' + esc(t.offIntro) + '</p><ul>' +
      t.offRules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="row"><button type="button" class="btn sm" data-act="off" data-k="' + dateK + '" data-v="0"' + dis + '>' + esc(t.offBack) + '</button></div></section>';
  }

  function currentView() {
    var v = prefs.view;
    if (v === 'start' && mode() !== 'new') v = 'plan';
    if (['plan', 'groc', 'out', 'prog', 'start', 'settings'].indexOf(v) < 0) v = 'plan';
    return v;
  }

  function renderHeader() {
    var t = T_(), c = clock(), wk = weekNo(c.day), app = $('#app');
    app.setAttribute('lang', prefs.lang); app.setAttribute('dir', prefs.lang === 'ar' ? 'rtl' : 'ltr');
    $('#brandName').textContent = t.brand;
    var mb = $('#madeBy'); if (mb) mb.textContent = t.madeBy;
    var sub = fmtDate(c.day, true);
    if (notStartedYet()) sub = t.day1 + ': ' + fmtDate(parseYmd(state.start), true);
    else if (wk) sub = t.week(wk) + ' · ' + sub;
    $('#brandSub').textContent = sub;
    $('#langEn').setAttribute('aria-pressed', prefs.lang === 'en'); $('#langAr').setAttribute('aria-pressed', prefs.lang === 'ar');
    chipUpdate();
    var sb = $('#btnSettings'); sb.setAttribute('aria-label', t.settings); sb.setAttribute('aria-pressed', currentView() === 'settings');
    var tb = $('#btnTheme'), dk = themeNow() === 'dark';
    if (tb) { tb.innerHTML = dk ? ICON_SUN : ICON_MOON; tb.setAttribute('aria-label', dk ? t.toLight : t.toDark); tb.setAttribute('title', dk ? t.toLight : t.toDark); }
    var views = (mode() === 'new' ? ['start'] : []).concat(['plan', 'groc', 'out', 'prog']);
    var cv = currentView();
    $('#tabs').setAttribute('aria-label', t.views);
    $('#tabs').innerHTML = views.map(function (v) {
      return '<button type="button" role="tab" class="tab" data-act="tab" data-v="' + v + '" aria-selected="' + (cv === v) + '">' + esc(t.tabs[v]) + (v === 'start' ? '<span class="dot" aria-hidden="true"></span>' : '') + '</button>';
    }).join('');
  }

  function render() {
    cookMigrate();
    provisional();
    buyCache = null; buyRows = {};
    renderHeader();
    var v = $('#view'), cv = currentView();
    v.classList.toggle('simple', !!prefs.simple);
    var h = riskHtml() + welcomeHtml();
    if (cv === 'start') h += startHtml();
    else if (cv === 'groc') h += grocHtml();
    else if (cv === 'out') h += outHtml();
    else if (cv === 'settings') h += settingsHtml();
    else if (cv === 'prog') h += progViewHtml();
    else h += planHtml();
    // keep a number that is being typed when the view redraws
    var typing = document.activeElement && v.contains(document.activeElement) && /^(number|date)$/.test(document.activeElement.type || '') ? { id: document.activeElement.id, v: document.activeElement.value } : null;
    v.innerHTML = h;
    if (typing && typing.id) { var te = document.getElementById(typing.id); if (te) { te.value = typing.v; try { te.focus({ preventScroll: true }); } catch (e) { } } }
    drawChart();
    lastSig = sig();
    if (pendingFocus) {
      var f = null;
      try { f = $(pendingFocus); } catch (e) { f = null; }
      pendingFocus = null;
      if (f) { try { f.focus({ preventScroll: true }); } catch (e) { } }
    }
    if (!didScroll && cv === 'plan' && decided) {
      didScroll = true;
      if (state && state.mode) {
        var el = $('.tl.is-now') || $('.tl.is-next');
        if (el) { var r = el.getBoundingClientRect(); if (r.top > window.innerHeight * 0.7) { try { el.scrollIntoView({ block: 'center' }); } catch (e) { } } }
      }
    }
  }

  function sig() {
    var c = clock(), wk = weekNo(c.day), nn = nowNext(c.dow, c.m, trainWk('b', ymd(c.day)) || wk, ymd(c.day));
    var buy = buyDay() ? buyAll().map(function (x) { return x.got || x.off > 1 ? '' : x.st.charAt(0); }).join('') : '';
    return [ymd(c.day), nn.now, nn.next, wk, notStartedYet(), buy].join('|');
  }
  function tick() {
    autoMode();
    var c = clock();
    if (!selDayManual && selDay !== c.dow) selDay = c.dow;
    buyCache = null;
    var s = sig(), cv = currentView();
    if (s !== lastSig) { if (cv === 'plan' || (cv === 'groc' && buyDay())) render(); else { renderHeader(); lastSig = s; } }
  }

  // ---------- sheets: swap a meal, replace an ingredient ----------
  function retSel(el) {
    if (!el || !el.attributes) return null;
    var s = '';
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      if (a.name.indexOf('data-') === 0) s += '[' + a.name + '="' + String(a.value).replace(/["\\]/g, '\\$&') + '"]';
    }
    return s || null;
  }
  function closeBtnHtml() { return '<button type="button" class="icon-btn sh-x" data-act="sheet-close" aria-label="' + esc(T_().close) + '">' + ICON_X + '</button>'; }
  function swapSheetHtml() {
    var t = T_(), lang = prefs.lang, s = sheet, slot = s.slot, d = s.d;
    var k0 = ymd(weekOfDay(d)), Ws = isOpen(k0, slot, d) ? k0 : addK(k0, 7);
    s.Ws = Ws;
    var arr = arrFor(Ws), bd = SWD.block[slot][d], cur = blockAt(lang, Ws, d, bd);
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.swapTitle(slot, d)) + '</h2>' + closeBtnHtml() + '</div>';
    h += '<p class="sh-now"><span class="o-s">' + esc(fmtDate(addDays(parseYmd(Ws), d), true)) + '</span><b>' + cur.title + '</b>' + (cur.kcal ? '<span class="o-s">' + cur.kcal + '</span>' : '') + '</p>';
    if (Ws !== k0) h += '<p class="note">' + esc(t.passedNext(slot)) + '</p>';
    var parts = ENG.partners(slot, d, arr);
    if (!parts.length) return h + '<p class="note">' + esc(t.noPartner) + '</p>';
    h += '<div class="sub" id="shWith">' + esc(t.swapWith) + '</div><div class="opts" role="radiogroup" aria-labelledby="shWith">';
    parts.forEach(function (e) {
      var b = blockAt(lang, Ws, e, SWD.block[slot][e]), back = arr[slot][e] === d;
      h += '<button type="button" class="opt" role="radio" aria-checked="' + (s.pick === e) + '" data-act="sw-pick" data-e="' + e + '">' +
        '<span class="o-t">' + esc(t.wkLong[e]) + (back ? ' <span class="o-tag">' + esc(t.backTag) + '</span>' : '') + '</span>' +
        '<span class="o-s">' + b.title + (b.kcal ? ' · ' + b.kcal : '') + '</span></button>';
    });
    h += '</div>';
    if (s.pick != null) {
      var e = s.pick;
      var onlyW = isOpen(Ws, slot, e) ? Ws : addK(Ws, 7);
      s.onlyW = onlyW;
      var lo = Math.min(d, e), hi = Math.max(d, e);
      var dLo = addDays(parseYmd(onlyW), lo), dHi = addDays(parseYmd(onlyW), hi);
      var res = function (a) {
        return esc(t.wk[lo]) + ': ' + blockAt(lang, onlyW, lo, SWD.block[slot][lo], a).title + '<br>' + esc(t.wk[hi]) + ': ' + blockAt(lang, onlyW, hi, SWD.block[slot][hi], a).title;
      };
      var aOnly = ENG.swapArr(arrFor(onlyW), slot, d, e), aPerm = ENG.swapArr(permArr(), slot, d, e);
      h += '<div class="sub" id="shHow">' + esc(t.howLong) + '</div><div class="opts scopes" role="group" aria-labelledby="shHow">';
      h += '<button type="button" class="opt scope" data-act="sw-do" data-scope="only"><span class="o-t">' + esc(t.onlyOn(fmtDate(dLo), fmtDate(dHi))) + '</span>' +
        (onlyW !== Ws ? '<span class="o-s">' + esc(t.notThisWeek(slot, e)) + '</span>' : '') + '<span class="o-s">' + res(aOnly) + '</span></button>';
      h += '<button type="button" class="opt scope" data-act="sw-do" data-scope="all"><span class="o-t">' + esc(t.everyFrom(fmtDate(dLo))) + '</span><span class="o-s">' + res(aPerm) + '</span></button>';
      h += '</div>';
    }
    return h;
  }
  // how much of it this meal takes (so you can check you have it), and what that does to its calories
  function effectHere(g, a, x) {
    if (x.amt == null) return '';
    var amt = typeof x.amt === 'object' ? x.amt[g] : x.amt;
    if (!amt) return '';
    var I = ING[g], t = T_(), lang = prefs.lang, alt = a.id === 'orig' ? null : a;
    function amtTxt(grams) { var m = ENG.measure(g, alt, grams, lang); return grams + (lang === 'en' ? ' g' : ' جرام') + (m ? ' (' + m + ')' : ''); }
    if (I.unit === 'pc') {
      if (!alt) return '';
      var dp = Math.round((a.k - I.k) * amt);
      return dp ? t.kcalHere(dp) : '';
    }
    if (!alt) return t.useHere(amtTxt(amt));
    // Nov 27: sardines in place of the mackerel are the week's sardines (fresh, or a can), on their own line
    if (g === 'mac' && a.id === 'sar') {
      var sid = (x.cur || subMap(x.shopK, x.mk)).sar, sa = sid ? ENG.altOf('sar', sid) : null, sg = ENG.scaled('sar', sa, 150), sm = ENG.measure('sar', sa, sg, lang);
      var sk = Math.round(((sa ? sa.k : ING.sar.k) * sg - I.k * amt) / 100);
      return t.useHere(sg + (lang === 'en' ? ' g' : ' جرام') + (sm ? ' (' + sm + ')' : '')) + (sk ? ' · ' + t.kcalHere(sk) : '');
    }
    var n = ENG.scaled(g, a, amt), dk = 0;
    if (a.mode === 'unit' || a.mode === 'cups' || a.mode === 'piece') dk = Math.round((a.k * n - I.k * amt) / 100);
    else if (a.mode !== 'kcal') { dk = Math.round((a.k - I.k) * amt / 100); if (a.dropOil) dk -= 40; } // the olive oil it replaces
    // Dec 10: part of it, and lean beef for the rest (the same calories)
    if (a.plus) return t.useHere((a.mode === 'part' ? t.partHere(amtTxt(n)) : amtTxt(n)) + t.plusHere(ENG.plusRaw(g, a, amt)));
    return t.useHere(amtTxt(n)) + (dk ? ' · ' + t.kcalHere(dk) : '');
  }
  // from a shopping list: what the week's list says for it
  function effectWeek(g, a, x) {
    if (!ENG.BUY[g]) return '';
    var map = Object.assign({}, subMap(x.shopK, null));
    if (a.id === 'orig') delete map[g]; else map[g] = a.id;
    var row = ownRows(map)[ENG.BUY[g].row];
    return row ? T_().weekNeed(stripTags(row[row.length - 1])) : '';
  }
  // from the rest-of-week list: what that list would say for it with this choice
  function effectRest(g, a, x) {
    var y = clone(state), sb = y.sub, S = x.shopK, Wk = addK(S, 1), keep = buyCache, it = null, amt = '';
    if ((sb.perm[g] || 'orig') === a.id) delIn(sb.wk, S, g); else { sb.wk[S] = sb.wk[S] || {}; sb.wk[S][g] = a.id; }
    Object.keys(sb.meal).forEach(function (mk) { if (mk.slice(0, 10) === Wk) delIn(sb.meal, mk, g); });
    buyCache = null;
    try {
      withState(y, function () {
        var R = restOfWeek(x.rest);
        it = R ? R.items.filter(function (i) { return i.id === g; })[0] : null;
        if (it) amt = stripTags(buyParts(it).amt);
      });
    } finally { buyCache = keep; }
    return amt ? T_().restNeed(amt) : '';
  }
  function repSheetHtml() {
    var t = T_(), lang = prefs.lang, en = lang === 'en', s = sheet, x = s.ctx;
    var cur = x.cur || subMap(x.shopK, x.mk);
    var h = '<div class="sh-head"><h2 id="shT">' + esc(s.ings.length === 1 ? t.repTitle(baseName(s.ings[0])) : t.repTitleMany) + '</h2>' + closeBtnHtml() + '</div>';
    if (x.mealLabel) h += '<p class="note">' + esc(x.mealLabel) + '</p>';
    s.ings.forEach(function (g) {
      var I = ING[g], curId = cur[g] || 'orig';
      if (s.ings.length > 1) h += '<div class="sub">' + esc(baseName(g)) + '</div>';
      h += '<div class="opts" role="radiogroup" aria-label="' + esc(baseName(g)) + '">';
      // (Dec 10: what is picked one meal at a time only from a meal's own card)
      [{ id: 'orig', en: I.en, ar: I.ar }].concat(I.alts.filter(function (a) { return !a.one || x.mk; })).forEach(function (a) {
        var picked = !!(s.pick && s.pick.ing === g && s.pick.id === a.id);
        var note = a.id === 'orig' ? t.planChoice : a.note ? a.note[lang] : '';
        var eff = x.rest ? effectRest(g, a, x) : x.shop || (x.line && ENG.BUY[g] && !ENG.BUY[g].each) ? effectWeek(g, a, x) : x.line ? '' : effectHere(g, a, x), fx = repEffect(g, a.id), sh = fx.short;
        h += '<button type="button" class="opt" role="radio" aria-checked="' + picked + '" data-act="rep-pick" data-ing="' + g + '" data-id="' + a.id + '">' +
          '<span class="o-t">' + esc(en ? a.en : a.ar) + (curId === a.id ? ' <span class="o-tag">' + esc(t.nowTag) + '</span>' : '') + '</span>' +
          (en ? '<bdi class="o-ar" lang="ar" dir="rtl">' + esc(a.ar) + '</bdi>' : '') +
          (note ? '<span class="o-s">' + esc(note) + '</span>' : '') + (eff ? '<span class="o-e">' + esc(eff) + '</span>' : '') +
          (fx.kcal >= 5 ? '<span class="o-e">' + esc(t.mkKcal(fx.kcal)) + '</span>' : '') +
          (sh.length ? '<span class="o-w">' + esc(t.mkShort(nutList(sh))) + '</span>' : '') + '</button>';
      });
      h += '</div>';
    });
    h += '<p class="note mk-why">' + esc(t.mkSheet) + '</p>';
    var dis = s.pick ? '' : ' disabled';
    h += '<div class="sub" id="shHow">' + esc(t.howLong) + '</div><div class="opts scopes" role="group" aria-labelledby="shHow">';
    // each choice says what it changes. From a line of the day-by-day list the whole week comes first: a food bought in
    // place of another is usually what the rest of the week uses too
    var rng = weekRange(addK(x.shopK, 1)), only = '<span class="o-s">' + esc(t.scopeOnlyNote) + '</span>';
    var sMeal = x.mk ? '<button type="button" class="opt scope" data-act="rep-do" data-scope="meal"' + dis + '><span class="o-t">' + esc(t.scopeMeal) + '</span><span class="o-s">' + esc(x.mealLabel || '') + '</span>' + only + '</button>' : '';
    var sLine = x.line ? '<button type="button" class="opt scope" data-act="rep-do" data-scope="line"' + dis + '><span class="o-t">' + esc(x.line.label) + '</span><span class="o-s">' + esc(x.line.meals) + '</span>' + only + '</button>' : '';
    var sWeek = '<button type="button" class="opt scope" data-act="rep-do" data-scope="week"' + dis + '><span class="o-t">' + esc(x.shop ? t.scopeShop : t.scopeWeek) + '</span><span class="o-s">' + esc(x.shop ? t.mealsOf(rng) : rng + ' · ' + t.scopeWeekNote) + '</span></button>';
    var sAll = '<button type="button" class="opt scope" data-act="rep-do" data-scope="all"' + dis + '><span class="o-t">' + esc(t.scopeAll) + '</span><span class="o-s">' + esc(t.fromNowOn) + '</span></button>';
    var one = !!(s.pick && (ENG.altOf(s.pick.ing, s.pick.id) || {}).one);
    h += one ? sMeal : x.shop ? sAll + sWeek : x.line ? sAll + sWeek + sLine : sMeal + sWeek + sAll;
    h += '</div>' + (s.pick ? one ? '<p class="note">' + esc(t.scopeOne) + '</p>' : '' : '<p class="note">' + esc(t.pickFirst) + '</p>');
    return h;
  }
  // Dec 15: a workout at another time of that day: its usual time, or before breakfast, after breakfast, after lunch, after
  // dinner (each with the gap it needs). Picking one moves the card there; nothing else is asked.
  function tmSheetHtml() {
    var t = T_(), s = sheet, cur = tmOf(s.k, s.kind) || '', dis = decided ? '' : ' disabled', bi = exBi(s.d, s.kind);
    var usual = bi != null ? stripTags(D_().days[s.d].blocks[bi].when || '') : '';
    if (usual === TM_TX[prefs.lang].whenAfterS) usual = t.tmUsualAfter;
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.tmTitle(s.kind)) + '</h2>' + closeBtnHtml() + '</div>' +
      '<p class="note">' + esc(t.tmLede(fmtDate(parseYmd(s.k), true))) + '</p><div class="opts" role="radiogroup" aria-labelledby="shT">';
    [''].concat(tmSlots(s.d)).forEach(function (sl) {
      var on = cur === sl;
      h += '<button type="button" class="opt" role="radio" aria-checked="' + on + '" data-act="tm-pick" data-v="' + (sl || 'usual') + '"' + dis + '>' +
        '<span class="o-t">' + esc(t.tmOpt[sl || 'usual']) + (on ? ' <span class="o-tag">' + esc(t.nowTag) + '</span>' : '') + '</span>' +
        '<span class="o-s">' + esc(sl ? t.tmHint[sl] : usual) + '</span></button>';
    });
    return h + '</div>';
  }
  function exSheetHtml() {
    var t = T_(), lang = prefs.lang, en = lang === 'en', s = sheet, x = EXB.filter(function (y) { return y.s === s.slot; })[0];
    if (!x) return '';
    var cur = state && state.exAlt && exFind(x.s, state.exAlt[x.s]) ? state.exAlt[x.s] : 'orig';
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.exTitle(exName(x).replace(/ \([A-Za-z][A-Za-z -]*\)$/, ''))) + '</h2>' + closeBtnHtml() + '</div><div class="opts" role="radiogroup" aria-labelledby="shT">';
    [{ id: 'orig', en: x.en, ar: x.ar, why: null }].concat(EXALT[x.s]).forEach(function (a) {
      var on = cur === a.id;
      h += '<button type="button" class="opt" role="radio" aria-checked="' + on + '" data-act="ex-pick" data-s="' + x.s + '" data-id="' + a.id + '">' +
        '<span class="o-t">' + esc(en ? a.en : a.ar) + (on ? ' <span class="o-tag">' + esc(t.nowTag) + '</span>' : '') + '</span>' +
        '<span class="o-s">' + esc(a.why ? a.why[lang] : t.exPlan) + '</span></button>';
    });
    return h + '</div><p class="note">' + esc(t.exNote) + '</p>';
  }
  function altSheetHtml() {
    var t = T_(), lang = prefs.lang, en = lang === 'en', s = sheet, k = s.k, d = s.d, bi = s.bi, slot = ENG.altSlot(d, bi), rk = altRanked(k, d, bi, !altOpen(k, d, bi));
    var cur = altRaw(k, d, bi) || '', past = !altOpen(k, d, bi), plan = blockAt(lang, k, d, bi, null, ''), pk = parseInt(stripTags(plan.kcal || ''), 10) || 0, P = altNeedMap(k, d, bi, '');
    var h = '<div class="sh-head"><h2 id="shT">' + esc(t.altTitle(slot, d)) + '</h2>' + closeBtnHtml() + '</div>';
    h += '<p class="note">' + esc(fmtDate(addDays(parseYmd(k), d), true)) + '</p><div class="opts" role="radiogroup" aria-labelledby="shT">';
    function opt(id, b, sub, extra) {
      return '<button type="button" class="opt" role="radio" aria-checked="' + (cur === id) + '" data-act="alt-pick" data-id="' + id + '">' +
        '<span class="o-t">' + b.title + (cur === id ? ' <span class="o-tag">' + esc(t.nowTag) + '</span>' : '') + '</span>' +
        (en && b.arName ? '<bdi class="o-ar" lang="ar" dir="rtl">' + esc(stripTags(b.arName)) + '</bdi>' : '') +
        '<span class="o-s">' + esc(sub) + '</span>' + (extra ? '<span class="o-e">' + esc(extra) + '</span>' : '') + '</button>';
    }
    h += opt('', plan, t.altPlan + (plan.kcal ? ' · ' + stripTags(plan.kcal) : ''), '');
    rk.ok.forEach(function (A) {
      var b = blockAt(lang, k, d, bi, null, A.id), bk = parseInt(stripTags(b.kcal || ''), 10) || 0, ex = past ? [] : altExtra(k, d, bi, A.id, P);
      h += opt(A.id, b, stripTags(b.kcal || '') + (bk && pk && bk !== pk ? ' · ' + t.altKcal(bk - pk) : ''), past ? '' : ex.length ? t.altNeeds(altExtraText(ex)) : t.altAllIn);
    });
    h += '</div>';
    if (rk.held.length) {
      // one line for each reason: "shrimp, molokhia and rice and tilapia with rice (this week already has 7 fish meals...)"
      var byWhy = {}, order = [];
      rk.held.forEach(function (o) {
        var n = ['tun', 'red', 'fish'].filter(function (x) { return o.why.indexOf(x) >= 0; })[0];
        if (!byWhy[n]) { byWhy[n] = []; order.push(n); }
        byWhy[n].push(stripTags(blockAt(lang, k, d, bi, null, o.A.id).title));
      });
      h += '<p class="note alt-held">' + esc(t.altHeld(order.map(function (n) { return joinList(byWhy[n]) + ' (' + t.altWhy(n, rk.caps[n]) + ')'; }))) + '</p>';
    }
    return h + '<p class="note mk-why">' + esc(past ? t.altLedePast : t.altLede) + '</p>';
  }
  // pick another meal for that lunch or dinner ('' = the plan's again)
  function pickAlt(k, d, bi, id) {
    var sl = ENG.altSlot(d, bi), t = T_();
    if (!YMD.test(k) || !sl || (id && !ENG.altDef(sl, id)) || !altCan(k, d, bi)) return;
    if (!state) state = blankState();
    if (!state.alt) state.alt = {};
    if ((altRaw(k, d, bi) || '') === id) { if (sheet) closeSheet(); return; }
    var bf = clone(state);
    state.alt[k + '|' + d + '-' + bi] = { id: id, r: recipeKey(d, bi, arrFor(k)) };
    anchorMk(bf, [d + '-' + bi], k);
    buyCache = null;
    commit();
    var skip = {}; skip[d + '-' + bi] = 1; if ((d === 0 || d === 2) && bi === SWD.block.D[d]) skip[d + '-3'] = 1;
    var r = afterChange(bf, skip), nb = blockAt(prefs.lang, k, d, bi);
    var msg = (id ? t.altDone(sl, d, shortTitle(stripTags(nb.title))) : t.altUndone(sl, d)) + (r.list ? ' ' + t.alsoUpdated(r.list) : '');
    if (sheet) { sheet.ret = '#tl-' + d + '-' + bi + ' [data-act="alt"]'; finish(msg); }
    else { pendingFocus = '#tl-' + d + '-' + bi + ' [data-act="alt"]'; render(); toast(msg); }
  }
  // (Dec 9) something eaten on top of the plan: its calories, and what it is for whoever cares to say. Then, before
  // anything is saved, what it would change (sheet.pv)
  function xtSheetHtml() {
    var t = T_(), s = sheet, dis = decided ? '' : ' disabled', today = s.k === ymd(clock().day);
    if (s.pv) return xtPvHtml(s, today, dis);
    return '<div class="sh-head"><h2 id="shT">' + esc(t.xtTitle) + '</h2>' + closeBtnHtml() + '</div>' +
      '<p class="note">' + esc(t.xtLede(fmtDate(parseYmd(s.k), true), today)) + '</p>' +
      '<form class="xt-form" data-form="xt" novalidate>' +
      '<label class="fld">' + esc(t.xtKcalL) + '<input type="number" id="xtKcal" data-x="kc" data-autofocus inputmode="numeric" enterkeyhint="done" step="1" min="1" max="' + XT_MAX + '" value="' + esc(s.kc || '') + '"' + dis + '></label>' +
      '<label class="fld xt-what">' + esc(t.xtNameL) + '<input type="text" id="xtName" data-x="n" maxlength="60" autocomplete="off" enterkeyhint="done" value="' + esc(s.n || '') + '"' + dis + '></label>' +
      '<button type="submit" class="btn primary"' + dis + '>' + esc(t.xtSee) + '</button></form>' +
      '<p class="note">' + esc(t.xtHow) + '</p>';
  }
  // The step before it is added: what it is, the meals that would change for it (this week's, then next week's), what
  // the plan would say about it, and the choice: with those changes, with the meals left as they are, or not at all.
  function xtPvHtml(s, today, dis) {
    var t = T_(), p = s.pv, nm = String(s.n || '').replace(/\s+/g, ' ').trim(), tot = p.rows.reduce(function (a, r) { return a + r.kcal; }, 0), nx = false;
    var h = '<div class="sh-head"><h2 id="shT" tabindex="-1" data-pvfocus>' + esc(t.xtPvTitle) + '</h2>' + closeBtnHtml() + '</div>' +
      '<p class="xt-pv-what"><b>' + esc(nm || t.xtNoName) + '</b> · ' + esc(t.xtKcal(p.kc)) + ' · ' + esc(today ? t.today : fmtDate(parseYmd(s.k), true)) + '</p>';
    if (p.rows.length) h += '<div class="chg mk xt-pv"><div class="sub">' + esc(t.xtPvHead) + (tot ? ' · ' + esc(t.xtDelta(tot)) : '') + '</div><ul>' + p.rows.map(function (r) {
      var wk = r.next && !nx ? '<li class="pv-wk">' + esc(t.xtPvNext) + '</li>' : '';
      if (r.next) nx = true;
      return wk + '<li class="pv-r" data-dk="' + r.kcal + '"' + (r.next ? ' data-next="1"' : '') + '><span class="pv-m"><span>' + esc(r.label) + '</span>' + (r.kcal ? '<span class="pv-k">' + esc(t.xtDelta(r.kcal)) + '</span>' : '') + '</span>' +
        r.add.map(function (l) { return '<span class="pv-l">' + esc(l) + '</span>'; }).join('') + r.cut.map(function (l) { return '<span class="pv-l">' + esc(t.xtPvCut(l)) + '</span>'; }).join('') + '</li>';
    }).join('') + '</ul></div>';
    else h += '<p class="xt-pv-none">' + esc(t.xtPvNone) + '</p>';
    if (p.sum) h += '<p class="note xt-pv-sum">' + esc(p.sum) + '</p>';
    return h + '<div class="xt-pv-btns">' +
      '<button type="button" class="btn primary" data-act="xt-go"' + dis + '>' + esc(p.rows.length ? t.xtGo : t.xtSave) + '</button>' +
      (p.rows.length ? '<button type="button" class="btn" data-act="xt-go" data-hold="1"' + dis + '>' + esc(t.xtHoldBtn) + '</button>' : '') +
      '<button type="button" class="btn" data-act="xt-no">' + esc(today ? t.xtNo : t.xtNoPast) + '</button>' +
      '<button type="button" class="btn quiet sm" data-act="xt-back">' + esc(t.xtBack) + '</button></div>';
  }
  // What adding it would change, worked out on a copy of the saved progress with the same steps as xtAdd (nothing is
  // saved). rows: the meal cards from now to the end of next week whose changes would differ: the lines that would be
  // new on each, the lines it would lose, and its calories against now. sum: what the plan would then say about it.
  function xtPreview(dateK, kcal) {
    var cur = state || blankState(), x = clone(cur), t = T_(), lang = prefs.lang, c = clock(), wk = weekKeys().cur, rows = [];
    if (!x.xtra) x.xtra = {};
    (x.xtra[dateK] || (x.xtra[dateK] = {})).xpreview = { n: '', k: Math.round(kcal) };
    withState(x, function () { xtAnchor(cur, dateK); });
    // a card's lines as they read under its day's name: without "today"
    function lines(b) { return b.mk ? b.mk.items.map(function (s) { return stripTags(s).replace(t.xtPvDay, ''); }) : []; }
    function head(s) { var i = s.indexOf(':'); return i > 0 ? s.slice(0, i) : ''; }
    for (var i = 0; i < 14; i++) (function (date) {
      var d = date.getDay(), k = ymd(sundayOf(date));
      META.days[d].blocks.forEach(function (mb, bi) {
        if (mb.cat !== 'meal') return;
        var ob = withState(cur, function () { return blockAt(lang, k, d, bi); }), nb = withState(x, function () { return blockAt(lang, k, d, bi); });
        var a = lines(ob), b = lines(nb), dk = (nb.mk ? nb.mk.kcal : 0) - (ob.mk ? ob.mk.kcal : 0);
        var add = b.filter(function (s) { return a.indexOf(s) < 0; });
        // a line whose amount only moves ("75 g instead of 100 g", now 50 g) shows once, as the new line
        var cut = a.filter(function (s) { return b.indexOf(s) < 0 && !(head(s) && add.some(function (y) { return head(y) === head(s); })); });
        if (!add.length && !cut.length && !dk) return;
        rows.push({ next: k !== wk, label: fmtDate(date, true) + ' · ' + (nb.label || shortTitle(stripTags(nb.title))), add: add, cut: cut, kcal: dk });
      });
    })(addDays(c.day, i));
    return { kc: Math.round(kcal), rows: rows, sum: withState(x, function () { return xtSumText(ymd(sundayOf(parseYmd(dateK))), Math.round(kcal), true); }) };
  }
  // After extra food is added or taken off: where meals of its week change for it, the ones already eaten keep what
  // they had and the week passes on what it can't take (anchorMk). Where no meal can give less for it, nothing moves
  // and the day's list says that it stays on top.
  function xtAnchor(bf, dateK) { anchorMk(bf, null, ymd(sundayOf(parseYmd(dateK)))); }
  // hold: the meals stay as they are for it (the choice on the step before): it only shows, on the day and on Progress
  function xtAdd(dateK, name, kcal, hold) {
    if (!YMD.test(dateK || '') || !xtOpen(dateK) || !(kcal >= 1 && kcal <= XT_MAX)) return;
    if (!state) state = blankState();
    if (!state.xtra) state.xtra = {};
    var bf = clone(state), day = state.xtra[dateK] || (state.xtra[dateK] = {}), id = 'x' + Date.now().toString(36), t = T_();
    while (day[id] !== undefined) id += '0';
    day[id] = { n: String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60), k: Math.round(kcal) };
    if (hold) day[id].h = 1;
    xtAnchor(bf, dateK);
    buyCache = null;
    commit();
    var r = afterChange(bf, null);
    finish(t.xtDone(Math.round(kcal), dateK === ymd(clock().day)) + (r.list ? ' ' + t.alsoUpdated(r.list) : ''));
  }
  function xtRemove(dateK, id) {
    var o = state && state.xtra && state.xtra[dateK], was = o && o[id], t = T_();
    if (!was) return;
    var bf = clone(state);
    o[id] = 0;   // kept, so a merge with an older copy can't bring it back
    xtAnchor(bf, dateK);
    buyCache = null;
    commit();
    var r = afterChange(bf, null);
    pendingFocus = '[data-act="xt-add"][data-k="' + dateK + '"]';
    render();
    toast(t.xtGone(was.k) + (r.list ? ' ' + t.alsoUpdated(r.list) : ''));
  }
  function renderSheet(first) {
    var host = $('#sheet');
    if (first) { clearTimeout(toastTimer); $('#toast').textContent = ''; }
    if (!sheet) { host.innerHTML = ''; host.hidden = true; document.documentElement.classList.remove('sheet-open'); return; }
    var old = host.querySelector('.sheet'), top = old ? old.scrollTop : 0;
    var keep = !first && document.activeElement && host.contains(document.activeElement) ? retSel(document.activeElement) : null;
    host.innerHTML = '<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shT">' + (sheet.type === 'swap' ? swapSheetHtml() : sheet.type === 'ex' ? exSheetHtml() : sheet.type === 'tm' ? tmSheetHtml() : sheet.type === 'mm' ? mmSheetHtml() : sheet.type === 'alt' ? altSheetHtml() : sheet.type === 'nb' ? nbSheetHtml() : sheet.type === 'xt' ? xtSheetHtml() : repSheetHtml()) + '</div></div>';
    host.hidden = false;
    document.documentElement.classList.add('sheet-open');
    var sc = host.querySelector('.sheet');
    if (!first) sc.scrollTop = top;
    var f = null;
    try { f = keep ? host.querySelector(keep) : null; } catch (e) { f = null; }
    if (!f && first) f = host.querySelector('[data-autofocus]:not([disabled])') || host.querySelector('.opt[aria-checked="true"]') || host.querySelector('.opt') || host.querySelector('.sh-x');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }
  function revealScopes() {
    var sc = $('#sheet .scopes');
    if (sc) { try { sc.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { sc.scrollIntoView(); } }
  }
  function openSwap(btn) {
    sheet = { type: 'swap', slot: btn.getAttribute('data-slot'), d: +btn.getAttribute('data-d'), pick: null, ret: retSel(btn) };
    renderSheet(true);
  }
  function openRep(btn) {
    var ings = btn.getAttribute('data-ings').split(',').filter(function (g) { return ING[g]; }), x;
    if (!ings.length) return;
    if (btn.getAttribute('data-ctx') === 'm') {
      var k = btn.getAttribute('data-w'), d = +btn.getAttribute('data-d'), bi = +btn.getAttribute('data-bi');
      var ti = +btn.getAttribute('data-ti'), ri = +btn.getAttribute('data-ri');
      var b = blockAt(prefs.lang, k, d, bi), tb = b.body[ti];
      x = b._x;
      x.amt = tb && tb.amts ? tb.amts[ri] : null;
      x.mealLabel = fmtDate(addDays(parseYmd(k), d), true) + ' · ' + (b.label || shortTitle(stripTags(b.title)));
    } else if (btn.getAttribute('data-ctx') === 'd') {
      var ln = buyAll().filter(function (y) { return y.key === btn.getAttribute('data-key'); })[0];
      if (!ln) return;
      var mks = [], names = [], days = [], arr0 = arrFor(ln.k), t = T_();
      ln.cards.forEach(function (c) {
        var mk = mealKey(ln.k, c[0], c[1], arr0), bb = blockAt(prefs.lang, ln.k, c[0], c[1]);
        if (mks.indexOf(mk) < 0) mks.push(mk);
        if (days.indexOf(c[0]) < 0) days.push(c[0]);
        names.push(t.wk[c[0]] + ': ' + (bb.label || shortTitle(stripTags(bb.title))));
      });
      days.sort();
      x = { shopK: addK(ln.k, -1), mk: null, amt: null, shop: false, cur: ln.map,
        line: { k: ln.k, mks: mks, cards: ln.cards.map(function (c) { return c[0] + '-' + c[1]; }), label: t.scopeLine(days.map(function (i) { return t.wkLong[i]; })), meals: names.join(' · ') } };
    } else {
      x = { shopK: btn.getAttribute('data-s'), mk: null, amt: null, shop: true, rest: btn.getAttribute('data-ctx') === 'r' ? btn.getAttribute('data-k') : null };
    }
    sheet = { type: 'rep', ings: ings, ctx: x, pick: null, ret: retSel(btn) };
    renderSheet(true);
  }
  function closeSheet() {
    var ret = sheet && sheet.ret;
    sheet = null; renderSheet();
    if (ret) { var el = null; try { el = $(ret); } catch (e) { } if (el) { try { el.focus({ preventScroll: true }); } catch (e) { } } }
  }
  function toast(msg, act) {
    var el = $('#toast');
    if (act) {
      var at = Object.keys(act.attrs || {}).map(function (k) { return ' ' + k + '="' + esc(act.attrs[k]) + '"'; }).join('');
      el.innerHTML = '<span>' + esc(msg) + '</span><button type="button" class="t-act" data-act="' + act.act + '"' + at + '>' + esc(act.label) + '</button>';
    } else el.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.textContent = ''; }, act ? 15000 : 9000);
  }

  // ---------- interactions ----------
  function setFlag(map, id, on, sig) { map[id] = on ? sig || true : 0; }
  function zeroAll(map) { if (map) Object.keys(map).forEach(function (k) { map[k] = 0; }); }
  function onCheck(list, id, on, input) {
    if (!state) state = blankState();
    if (list === 'w') {
      var key = input.getAttribute('data-key') || shopKey(clock().day);
      if (!state.weekly || state.weekly.key !== key) state.weekly = { key: key, items: {} };
      setFlag(state.weekly.items, id, on, input.getAttribute('data-sig'));
    } else if (list === 'f') setFlag(state.first, id, on, input.getAttribute('data-sig'));
    else if (list === 'p') setFlag(state.prep, id, on);
    commit();
    var li = input.closest('li'); if (li) { li.classList.toggle('is-done', on); var mv = li.querySelector('.bnote.warn'); if (mv && on) mv.remove(); }
    $$('[data-prog="' + list + '"]').forEach(function (el) {
      var S = list === 'f' ? (state.start ? addK(state.start, -1) : null) : el.getAttribute('data-key');
      var groups = S ? shopGroups(list, S) : (list === 'f' ? D_().first.groups : D_().weekly.groups);
      var cnt = countList(list, groups, el.getAttribute('data-key')), pct = cnt[1] ? Math.round(cnt[0] * 100 / cnt[1]) : 0;
      el.querySelector('.bar span').style.width = pct + '%';
      el.querySelector('.prog-t').textContent = T_().bought(cnt[0], cnt[1]);
    });
  }
  function confirmTap(key, btn, label, fn) {
    if (confirmKey === key) { clearTimeout(confirmTimer); confirmKey = null; fn(); return; }
    confirmKey = key; btn.textContent = label; btn.classList.add('warn');
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(function () { confirmKey = null; render(); }, 4000);
  }
  function shiftStart(days) {
    if (!state || !state.start) return;
    state.start = ymd(addDays(parseYmd(state.start), days));
    commit(); autoMode(); render();
  }
  function scrollToBlock(bi) {
    var el = document.getElementById('tl-' + selDay + '-' + bi);
    if (!el) return;
    var d = el.querySelector('details'); if (d && !d.open) { d.open = true; openSet[selDay + '-' + bi] = true; }
    try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
  }

  document.addEventListener('click', function (e) {
    if (e.target.classList && e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    if (e.target.closest && e.target.closest('#toast')) {
      var tb0 = e.target.closest('#toast [data-act]');
      clearTimeout(toastTimer); $('#toast').textContent = '';
      if (!tb0) return;
      e = { target: tb0 };   // the toast's button: do what it says (it is gone from the page now, so pass it on)
    }
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var a = b.getAttribute('data-act'), t = T_(), c = clock();
    if (a === 'tab') { prefs.view = b.getAttribute('data-v'); savePrefs(); render(); window.scrollTo(0, 0); }
    else if (a === 'settings') { prefs.view = currentView() === 'settings' ? 'plan' : 'settings'; savePrefs(); render(); window.scrollTo(0, 0); }
    else if (a === 'save-info') { prefs.view = 'settings'; savePrefs(); render(); var ss = $('#saveSec'); if (ss) { try { ss.scrollIntoView({ block: 'start' }); } catch (e2) { } } }
    else if (a === 'bk-copy') copyBackup();
    else if (a === 'bk-restore') restoreBackup();
    else if (a === 'water-hide') { prefs.water = false; savePrefs(); render(); toast(T_().waterHidden); }
    else if (a === 'risk-hide') { var rk2 = ymd(c.day) + ':' + b.getAttribute('data-k'); riskHidden = rk2; if (b.getAttribute('data-k') === 'local') { prefs.riskHide = rk2; savePrefs(); } renderSave(); }
    else if (a === 'lang') { prefs.lang = b.getAttribute('data-l'); savePrefs(); render(); }
    else if (a === 'theme' || a === 'theme-set') {
      prefs.theme = a === 'theme' ? (themeNow() === 'dark' ? 'light' : 'dark') : b.getAttribute('data-t');
      if (['auto', 'light', 'dark'].indexOf(prefs.theme) < 0) prefs.theme = 'auto';
      savePrefs(); applyTheme();
      if (currentView() === 'settings') render(); else renderHeader();
    }
    else if (a === 'day') { selDay = +b.getAttribute('data-d'); selDayManual = selDay !== c.dow; render(); }
    else if (a === 'goto-day') {
      // Nov 27: from Progress to that day's cards in the Plan (to mark which meals)
      var gk = b.getAttribute('data-k'), gd = YMD.test(gk || '') ? parseYmd(gk) : null, gw = gd ? ymd(sundayOf(gd)) : '';
      if (!gd || !navOk(gw)) return;
      navWk = gw; selDay = gd.getDay(); selDayManual = true; prefs.view = 'plan'; savePrefs();
      var gbi = b.getAttribute('data-bi');
      if (gbi != null && /^\d+$/.test(gbi)) {
        openSet[selDay + '-' + gbi] = true; render();
        // its own marks, in view: a meal's are at the top of its card, a workout's at the end
        var gEl = $('#tl-' + selDay + '-' + gbi + ' .meal-log [data-act="meal"]') || $('#tl-' + selDay + '-' + gbi + ' [data-act="ex"]');
        if (gEl) { try { gEl.focus({ preventScroll: true }); } catch (e) { } try { gEl.scrollIntoView({ block: 'center' }); } catch (e) { gEl.scrollIntoView(); } }
        else scrollToBlock(+gbi);
      }
      else { render(); window.scrollTo(0, 0); }
    }
    else if (a === 'today') { selDay = c.dow; selDayManual = false; navWk = null; render(); }
    else if (a === 'wk-prev' || a === 'wk-next') {
      navStep(a === 'wk-prev' ? -1 : 1);
      // the same weekday stays open; back on the coming days, today
      if (!navWk) { selDay = c.dow; selDayManual = false; }
      pendingFocus = '[data-act="' + a + '"]';
      render();
    }
    else if (a === 'goto') { scrollToBlock(+b.getAttribute('data-b')); }
    else if (a === 'swap') openSwap(b);
    else if (a === 'alt') {
      var awk = b.getAttribute('data-w'), adw = +b.getAttribute('data-d'), abi = +b.getAttribute('data-bi');
      if (!YMD.test(awk) || !ENG.altSlot(adw, abi)) return;
      sheet = { type: 'alt', k: awk, d: adw, bi: abi, ret: retSel(b) };
      renderSheet(true);
    }
    else if (a === 'alt-pick') { if (sheet && sheet.type === 'alt') pickAlt(sheet.k, sheet.d, sheet.bi, b.getAttribute('data-id') || ''); }
    else if (a === 'alt-x') pickAlt(b.getAttribute('data-w'), +b.getAttribute('data-d'), +b.getAttribute('data-bi'), '');
    else if (a === 'sw-pick') { sheet.pick = +b.getAttribute('data-e'); renderSheet(); revealScopes(); }
    else if (a === 'sw-do') doSwap(b.getAttribute('data-scope'));
    else if (a === 'rep') openRep(b);
    else if (a === 'rep-pick') {
      sheet.pick = { ing: b.getAttribute('data-ing'), id: b.getAttribute('data-id') };
      renderSheet(); revealScopes();   // Nov 25: lists ask too (every week first), so a swap isn't lost next week
    }
    else if (a === 'rep-every') {
      var eg = b.getAttribute('data-ing'), eid = b.getAttribute('data-id');
      if (ING[eg] && (eid === 'orig' || ENG.altOf(eg, eid))) {
        var er = repApply(eg, eid, 'all', null), ea = ENG.altOf(eg, eid);
        render(); toast(t.repEveryDone(ea ? altName(ea) : baseName(eg), er.n));
      }
    }
    else if (a === 'rep-do') doRep(b.getAttribute('data-scope'));
    else if (a === 'undo-every') {
      var u = undoEvery;
      if (!u || !state || b.getAttribute('data-u') !== u.id) return;
      undoEvery = null;
      Object.keys(u.snap).forEach(function (k) { if (u.snap[k] === undefined) delete state[k]; else state[k] = clone(u.snap[k]); });
      buyCache = null; updatedSet = {};
      commit(); render();
      toast(t.everyUndone);
    }
    else if (a === 'sheet-close') closeSheet();
    else if (a === 'todo-done') {
      if (!state) return;
      var tk = b.getAttribute('data-k'), tw = b.getAttribute('data-w');
      state.sw.todo = state.sw.todo.filter(function (x) { return !(x.k === tk && x.w === tw); });
      commit(); render();
    }
    else if (a === 'ex') {
      // the card's "Mark as done": done, or not marked again
      if (!state) state = blankState();
      exPut(b.getAttribute('data-date'), b.getAttribute('data-kind'), b.getAttribute('aria-pressed') !== 'true' ? 'done' : '');
      commit(); pendingFocus = retSel(b); render();
    }
    else if (a === 'ex-no') {
      if (!state) state = blankState();
      var xno = b.getAttribute('aria-pressed') !== 'true';
      exPut(b.getAttribute('data-date'), b.getAttribute('data-kind'), xno ? 'no' : '');
      commit(); pendingFocus = retSel(b); render(); toast(xno ? T_().exNoToast : T_().exClearToast);
    }
    else if (a === 'ex-none') {
      // no workout that day: every session it has
      if (!state) state = blankState();
      var xk = b.getAttribute('data-k'), xall = b.getAttribute('aria-pressed') !== 'true';
      dayKinds(+b.getAttribute('data-d')).forEach(function (kind) { exPut(xk, kind, xall ? 'no' : ''); });
      commit(); pendingFocus = retSel(b); render(); toast(xall ? T_().exNoToast : T_().exClearToast);
    }
    else if (a === 'ex-part') {
      // Nov 27: done, but not all of it (what fell short is ticked under it); again: not marked
      if (!state) state = blankState();
      var pk = b.getAttribute('data-date'), pkd = b.getAttribute('data-kind'), pon = b.getAttribute('aria-pressed') !== 'true';
      exPut(pk, pkd, pon ? 'done' : '');
      if (pon) exPartPut(pk, pkd, []);
      commit(); pendingFocus = retSel(b); render(); toast(pon ? T_().exPartToast : T_().exClearToast);
    }
    else if (a === 'ex-why') {
      if (!state) state = blankState();
      var wk2 = b.getAttribute('data-date'), wkd = b.getAttribute('data-kind'), wr = b.getAttribute('data-r'), cur2 = exPart(wk2, wkd);
      if (!cur2 || !EXWHY[wkd] || EXWHY[wkd].indexOf(wr) < 0) return;
      var nx2 = cur2.indexOf(wr) >= 0 ? cur2.filter(function (x) { return x !== wr; }) : cur2.concat([wr]);
      exPartPut(wk2, wkd, EXWHY[wkd].filter(function (x) { return nx2.indexOf(x) >= 0; }));
      commit(); pendingFocus = retSel(b); render();
    }
    else if (a === 'ex-cyc') {
      // a box on Progress (Dec 3): opens Done / Partly done / Didn't do it for it under the grid; again: closes them
      var ck2 = b.getAttribute('data-date'), ckd = b.getAttribute('data-kind');
      exPickSel = exPickSel && exPickSel.k === ck2 && exPickSel.kind === ckd ? null : { k: ck2, kind: ckd };
      pendingFocus = exPickSel ? (ckd === 'd' ? '.diet-pick [data-act="meal"]' : '[data-act="ex"][data-in="pick"]') : retSel(b); render();
    }
    else if (a === 'diet') {
      if (!state) state = blankState();
      if (!state.diet) state.diet = {};
      var dkk = b.getAttribute('data-k'), dnew = b.getAttribute('aria-pressed') !== 'true';
      state.diet[dkk] = dnew ? 1 : 0;
      commit(); pendingFocus = retSel(b); render(); toast(dnew ? T_().dietNoToast : T_().dietBackToast);
    }
    else if (a === 'meal') {
      if (!state) state = blankState();
      if (!state.meal) state.meal = {};
      var mdk = b.getAttribute('data-k'), mbi = b.getAttribute('data-bi'), mval = +b.getAttribute('data-v');
      if (!state.meal[mdk]) state.meal[mdk] = {};
      var mwas = state.meal[mdk][mbi] === mval;
      state.meal[mdk][mbi] = mwas ? 0 : mval;
      commit(); pendingFocus = retSel(b); render(); toast(mwas ? T_().mealClearToast : mval === 2 ? T_().mealOffToast : T_().mealPartToast);
    }
    else if (a === 'mm-open') {
      // Dec 15: several days marked at once
      if (!state || !state.start) return;
      sheet = { type: 'mm', sel: {}, b: null, s: null, bWhy: [], sWhy: [], diet: null, meal: {}, ret: retSel(b) };
      renderSheet(true);
    }
    else if (a === 'mm-day' || a === 'mm-week' || a === 'mm-clear' || a === 'mm-set' || a === 'mm-why') {
      if (!sheet || sheet.type !== 'mm') return;
      var mmS = sheet;
      if (a === 'mm-day') { var mmK = b.getAttribute('data-k'); if (!mmOk(mmK)) return; mmS.sel[mmK] = !mmS.sel[mmK]; }
      else if (a === 'mm-week') {
        var mmW = parseYmd(b.getAttribute('data-w')), mmKs = [];
        for (var mmI = 0; mmI < 7; mmI++) { var mmKi = ymd(addDays(mmW, mmI)); if (mmOk(mmKi)) mmKs.push(mmKi); }
        var mmAll = mmKs.every(function (x) { return mmS.sel[x]; });
        mmKs.forEach(function (x) { mmS.sel[x] = !mmAll; });
      }
      else if (a === 'mm-clear') mmS.sel = {};
      else if (a === 'mm-set') {
        var mmG = b.getAttribute('data-g'), mmV = b.getAttribute('data-v');
        if (mmG === 'b' || mmG === 's') { if (['done', 'part', 'no', 'clr'].indexOf(mmV) < 0) return; mmS[mmG] = mmS[mmG] === mmV ? null : mmV; if (mmS[mmG] !== 'part') mmS[mmG + 'Why'] = []; }
        else if (mmG === 'diet') { if (mmV !== 'part' && mmV !== 'ok') return; mmS.diet = mmS.diet === mmV ? null : mmV; }
        else if (MM_TYPES.indexOf(mmG) >= 0) { var mmN = +mmV; if ([0, 1, 2].indexOf(mmN) < 0) return; mmS.meal[mmG] = mmS.meal[mmG] === mmN ? null : mmN; }
        else return;
      }
      else {
        var mmWg = b.getAttribute('data-g'), mmR = b.getAttribute('data-r'), mmL = mmS[mmWg + 'Why'];
        if (!EXWHY[mmWg] || EXWHY[mmWg].indexOf(mmR) < 0 || !mmL) return;
        mmS[mmWg + 'Why'] = mmL.indexOf(mmR) >= 0 ? mmL.filter(function (x) { return x !== mmR; }) : mmL.concat([mmR]);
      }
      renderSheet();
    }
    else if (a === 'mm-do') mmApply();
    else if (a === 'tm') {
      // Dec 15: a workout at another time of that day
      var tmK = b.getAttribute('data-k'), tmD = +b.getAttribute('data-d'), tmKd = b.getAttribute('data-kind');
      if (!YMD.test(tmK || '') || parseYmd(tmK).getDay() !== tmD || dayKinds(tmD).indexOf(tmKd) < 0) return;
      sheet = { type: 'tm', k: tmK, d: tmD, kind: tmKd, ret: retSel(b) };
      renderSheet(true);
    }
    else if (a === 'tm-pick') {
      if (!sheet || sheet.type !== 'tm') return;
      var tmV = b.getAttribute('data-v'), tmSl = tmV === 'usual' ? '' : tmV, tmS = sheet;
      if (tmSl && tmSlots(tmS.d).indexOf(tmSl) < 0) return;
      if (!state) state = blankState();
      if (!state.exAt) state.exAt = {};
      if ((tmOf(tmS.k, tmS.kind) || '') === tmSl) { closeSheet(); return; }
      (state.exAt[tmS.k] || (state.exAt[tmS.k] = {}))[tmS.kind] = tmSl;
      commit();
      var tmDay = fmtDate(parseYmd(tmS.k));
      finish(tmSl ? t.tmDone(tmS.kind, tmSl, tmDay) : t.tmBack(tmS.kind, tmDay));
    }
    else if (a === 'bk-adj') {
      if (!state) state = blankState();
      if (!state.bk) state.bk = { adj: 0 };
      state.bk.adj = Math.max(-7, Math.min(7, state.bk.adj + (+b.getAttribute('data-n') || 0)));
      commit(); render();
    }
    else if (a === 'buy-mode') {
      if (!state) state = blankState();
      var bm = b.getAttribute('data-m') === 'day' ? 'day' : 'week', ck = weekKeys().cur;
      if (!state.buy.rest) state.buy.rest = {};
      if (bm === 'week' && state.buy.mode === 'day' && !notStartedYet()) state.buy.rest[ck] = weekNow(ck);
      state.buy.mode = bm; commit(); render();
    }
    else if (a === 'beach') {
      if (!state) state = blankState();
      if (!state.buy.beach) state.buy.beach = {};
      var bwk = b.getAttribute('data-k');
      if (YMD.test(bwk)) { state.buy.beach[bwk] = b.getAttribute('data-v') === '1' ? 1 : 0; buyCache = null; commit(); render(); }
    }
    else if (a === 'ex-sw') { sheet = { type: 'ex', slot: b.getAttribute('data-s'), ret: retSel(b) }; renderSheet(true); }
    else if (a === 'ex-pick') {
      if (!state) state = blankState();
      if (!state.exAlt) state.exAlt = {};
      var es = b.getAttribute('data-s'), eid = b.getAttribute('data-id'), ex0 = EXB.filter(function (y) { return y.s === es; })[0];
      if (!ex0) return;
      var ea = exFind(es, eid);
      if (ea) state.exAlt[es] = eid; else delete state.exAlt[es];
      commit(); closeSheet(); render();
      var nm0 = function (o) { return stripTags(exName(o)).replace(/ \([A-Za-z][A-Za-z -]*\)$/, ''); };
      toast(ea ? t.exDone(nm0(ea)) : t.exBack(nm0(ex0)));
    }
    else if (a === 'ex-reset') {
      if (!state || !state.exAlt) return;
      delete state.exAlt[b.getAttribute('data-s')];
      commit(); render();
    }
    else if (a === 'cook-x' || a === 'cook-def') {
      if (!state) state = blankState();
      if (!state.cook) state.cook = { def: 'same', x: {} };
      var cv = b.getAttribute('data-v') === 'ahead' ? 'ahead' : 'same', bfC = clone(state), ck = b.getAttribute('data-k'), snapG = buyDay() ? gotSnap() : null;
      if (a === 'cook-x') {
        if (!YMD.test(ck)) return;
        setCook(ck, cv);
      } else {
        if (cookDef() === cv) return;
        cookRedefault(cookDef(), cv);
        state.cook.def = cv;
      }
      anchorMk(bfC);
      buyCache = null;
      var grew = snapG ? untickGrown(snapG) : 0;
      commit(); afterChange(bfC, null); render();
      var msg;
      if (a === 'cook-def') msg = t.cookDefToast(cv === 'ahead');
      else { var cdw = parseYmd(ck).getDay(); msg = cv === 'ahead' ? t.cookToastAhead(t.wkLong[cdw], t.wkLong[cdw - 1]) : t.cookToastSame(t.wkLong[cdw]); }
      toast(msg + (grew ? ' ' + t.cookUntick : ''));
    }
    else if (a === 'off') {
      if (!state) state = blankState();
      if (!state.off) state.off = {};
      var ok = b.getAttribute('data-k'), ov = b.getAttribute('data-v') === '1';
      if (!YMD.test(ok)) return;
      var bfO = clone(state);
      state.off[ok] = ov ? 1 : 0;
      anchorMk(bfO);
      buyCache = null; commit(); afterChange(bfO, null);
      pendingFocus = ov ? '#offT' : '.off-sw [data-act="off"]';
      render();
      toast(ov ? t.offToast : t.offUndone);
    }
    else if (a === 'buy-lead') { if (!state) state = blankState(); var ld = +b.getAttribute('data-n'); if ([60, 120, 180].indexOf(ld) >= 0) { state.buy.lead = ld; commit(); render(); } }
    else if (a === 'buy-week') {
      if (!state) state = blankState();
      var bx = buyAll().filter(function (y) { return y.key === b.getAttribute('data-key'); })[0];
      if (bx) {
        wkLines(bx).forEach(function (y) { state.buy.got[y.key] = 1; });
        if (!state.buy.wkb) state.buy.wkb = {};
        var wg = wkGroup(bx.key); if (state.buy.wkb[wg] == null || bx.d < state.buy.wkb[wg]) state.buy.wkb[wg] = bx.d;
        buyCache = null; commit(); render(); toast(t.buyWkDone(buyName(bx)));
      }
    }
    else if (a === 'buy-all') {
      if (!state) state = blankState();
      (b.getAttribute('data-keys') || '').split(',').forEach(function (k) { if (k) state.buy.got[k] = 1; });
      commit(); render();
    }
    else if (a === 'ack') {
      if (!state) return;
      state.ack[b.getAttribute('data-id')] = 1;
      commit(); render();
    }
    else if (a === 'wt-del') {
      var wk = b.getAttribute('data-k');
      confirmTap('wt-del-' + wk, b, t.confirm, function () { if (state) { state.wt[wk] = 0; commit(); } render(); });
    }
    else if (a === 'wt-when') {
      // in a weigh-in form: morning or later in the day, kept until the number is saved (Nov 29)
      wtPick = b.getAttribute('data-v') === 'pm' ? 'pm' : 'am';
      var wf = b.closest('form');
      if (wf) {
        $$('[data-act="wt-when"]', wf).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var wh = wf.querySelector('.wt-pm');
        if (wh) wh.hidden = wtPick !== 'pm';
      }
    }
    else if (a === 'wt-at') {
      // in the list of weigh-ins: mark an earlier one as in the morning or later in the day
      var wk2 = b.getAttribute('data-k');
      if (!state || !(state.wt[wk2] > 0)) return;
      if (!state.wtAt) state.wtAt = {};
      var pm2 = !wtPm(wk2);
      state.wtAt[wk2] = pm2 ? 'pm' : 'am';
      commit();
      pendingFocus = '[data-act="wt-at"][data-k="' + wk2 + '"]';
      render();
      toast(t.wtMarked(pm2, fmtDate(parseYmd(wk2)), wtGap() > 0 ? fmtKg(wtCounts(state.wt[wk2])) : ''));
    }
    else if (a === 'nb') { sheet = { type: 'nb', k: b.getAttribute('data-k'), g: b.getAttribute('data-g'), ret: retSel(b) }; renderSheet(true); }
    else if (a === 'nb-do') {
      if (!sheet || sheet.type !== 'nb') return;
      var nk = sheet.k, ng = sheet.g, nn = foodName(nk, ng), nr = nbSet(nk, ng, true);
      finish(t.nbDone(nn));
    }
    else if (a === 'nb-undo') {
      var uk = b.getAttribute('data-k'), ug = b.getAttribute('data-g'), un = foodName(uk, ug);
      nbSet(uk, ug, false); render(); toast(t.nbUndone(un));
    }
    else if (a === 'nb-rep') {
      if (!sheet || sheet.type !== 'nb' || !ING[sheet.g]) return;
      var rk = sheet.k, rg = sheet.g;
      sheet = { type: 'rep', ings: [rg], ctx: { shopK: addK(rk, -1), mk: null, amt: null, shop: true }, pick: null, ret: sheet.ret };
      renderSheet(true);
    }
    else if (a === 'rest-tick') {
      if (!state) state = blankState();
      var rkeys = (b.getAttribute('data-keys') || '').split(',').filter(Boolean), ron = !!b.checked;
      rkeys.forEach(function (key) { state.buy.got[key] = ron ? 1 : 0; });
      commit(); render();
    }
    else if (a === 'skip') {
      if (!state) state = blankState();
      var bfS = clone(state), sk = b.getAttribute('data-w'), sd = +b.getAttribute('data-d'), sbi = +b.getAttribute('data-bi'), skey = b.getAttribute('data-key');
      if (!YMD.test(sk || '') || sk < addK(weekKeys().cur, -7)) return;   // Dec 4: too far back to be made up
      var sal = altAt(sk, sd, sbi), mkey = sk + '|' + sd + '-' + sbi, rk = sal ? 'A' + sal : recipeKey(sd, sbi, arrFor(sk)), cur = state.skip[mkey] && state.skip[mkey].r === rk ? state.skip[mkey].x.slice() : [];
      var at = cur.indexOf(skey), on = at < 0;
      if (on) cur.push(skey); else cur.splice(at, 1);
      state.skip[mkey] = { r: rk, x: cur };
      anchorMk(bfS, [sd + '-' + sbi], sk);
      commit();
      var res = afterChange(bfS, null), nm = b.getAttribute('data-name') || '';
      pendingFocus = '#tl-' + sd + '-' + sbi + ' [data-act="skip"][data-key="' + skey + '"]';
      render();
      toast(on ? t.skipDone(nm, Object.keys(updatedSet).filter(function (u) { return u !== sk + '|' + sd + '|' + sbi; }).length) : t.skipUndone(nm));
    }
    // (Dec 9) food eaten on top of the plan: the sheet that asks for its calories, and taking one off again
    else if (a === 'xt-add') {
      var xa = b.getAttribute('data-k');
      if (!YMD.test(xa || '') || !xtOpen(xa)) return;
      sheet = { type: 'xt', k: xa, kc: '', n: '', pv: null, ret: retSel(b) }; renderSheet(true);
    }
    // the choice on the step that shows what it would change: with the meals adjusted for it, with the meals left as
    // they are (data-hold), not at all, or back to the number
    else if (a === 'xt-go') {
      if (!sheet || sheet.type !== 'xt' || !sheet.pv) return;
      xtAdd(sheet.k, sheet.n, sheet.pv.kc, b.getAttribute('data-hold') === '1');
    }
    else if (a === 'xt-no') { if (sheet && sheet.type === 'xt') { closeSheet(); toast(t.xtNoDone); } }
    else if (a === 'xt-back') { if (sheet && sheet.type === 'xt') { sheet.pv = null; renderSheet(true); } }
    else if (a === 'xt-del') {
      var xdk = b.getAttribute('data-k'), xid = b.getAttribute('data-id');
      confirmTap('xt-del-' + xid, b, t.confirm, function () { xtRemove(xdk, xid); });
    }
    else if (a === 'mk-hold') {
      if (!state) return;
      var bfH = clone(state), hk = b.getAttribute('data-k'), hon = b.getAttribute('data-on') === '1';
      if (hon) state.mkHold[hk] = 1; else delete state.mkHold[hk];
      anchorMk(bfH);
      commit(); afterChange(bfH, null); render();
      toast(hon ? t.mkHoldDone : t.mkHoldUndone);
    }
    else if (a === 'reset-perm') confirmTap('reset-perm', b, t.confirm, resetPerm);
    else if (a === 'reset-sub') {
      if (!state) return;
      var before = clone(state);
      delete state.sub.perm[b.getAttribute('data-ing')];
      anchorMk(before); commit(); afterChange(before, null); render();
    }
    else if (a === 'reset-oneoff') confirmTap('reset-oneoff', b, t.confirm, function () {
      var before = clone(state);
      ['wk', 'meal'].forEach(function (s) { Object.keys(state.sub[s]).forEach(function (k) { if (oneOffLive(s, k)) delete state.sub[s][k]; }); });
      anchorMk(before); commit(); afterChange(before, null); render();
    });
    else if (a === 'w-ok') { commit(); render(); toast(t.day1Set(fmtDate(parseYmd(state.start), true))); }
    else if (a === 'w-already') { welcomeStep = 'week'; welcomeWeek = 1; render(); }
    else if (a === 'w-back') { welcomeStep = 'ask'; render(); }
    else if (a === 'ww-dec') { welcomeWeek = Math.max(1, welcomeWeek - 1); render(); }
    else if (a === 'ww-inc') { welcomeWeek = Math.min(52, welcomeWeek + 1); render(); }
    else if (a === 'w-done') {
      if (!state) state = blankState();
      state.mode = 'ongoing'; state.start = ymd(addDays(sundayOf(c.day), -(welcomeWeek - 1) * 7)); askDay1 = false;
      commit(); welcomeStep = 'ask'; prefs.view = 'plan'; savePrefs(); render();
    }
    else if (a === 'set-week') { welcomeStep = 'week'; welcomeWeek = 1; if (state) { state.mode = null; commit(); } prefs.view = 'plan'; savePrefs(); render(); window.scrollTo(0, 0); }
    else if (a === 'sw-inc') shiftStart(-7);
    else if (a === 'sw-dec') { if ((weekNo(c.day) || 1) > 1) shiftStart(7); }
    else if (a === 'd1-earlier') shiftStart(-7);
    else if (a === 'd1-later') shiftStart(7);
    else if (a === 'restart') {
      confirmTap('restart', b, t.restartConfirm, function () {
        if (!state) state = blankState();
        state.mode = 'new'; state.start = ymd(nextSunday(c.day)); zeroAll(state.first); zeroAll(state.prep);
        commit(); prefs.view = 'start'; savePrefs(); render(); window.scrollTo(0, 0);
      });
    }
    else if (a === 'clear-list') {
      var list = b.getAttribute('data-l');
      confirmTap('clear-' + list, b, t.clearConfirm, function () {
        if (!state) state = blankState();
        if (list === 'f') zeroAll(state.first); else if (list === 'd') zeroAll(state.buy.got);
        else if (state.weekly && state.weekly.key === shopKey(c.day)) zeroAll(state.weekly.items); else state.weekly = { key: shopKey(c.day), items: {} };
        commit(); render();
      });
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.matches('input[data-chk]')) { onCheck(el.getAttribute('data-chk'), el.getAttribute('data-id'), el.checked, el); return; }
    if (el.matches('input[data-buy]')) { onBuy(el.getAttribute('data-buy'), el.checked, el); return; }
    if (el.id === 'swWake') { prefs.wake = el.checked; savePrefs(); render(); }
    else if (el.id === 'swEx') { prefs.ex = el.checked; savePrefs(); render(); }
    else if (el.id === 'swWater') { prefs.water = el.checked; savePrefs(); render(); }
    else if (el.id === 'cbSimple') { prefs.simple = el.checked; savePrefs(); $('#view').classList.toggle('simple', prefs.simple); }
  });
  // what is being typed in the extra-food sheet is kept, so the sheet can be drawn again without losing it
  document.addEventListener('input', function (e) {
    var el = e.target, key = el && el.getAttribute ? el.getAttribute('data-x') : null;
    if (sheet && sheet.type === 'xt' && (key === 'kc' || key === 'n')) sheet[key] = el.value;
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f && f.matches && f.matches('form[data-form="xt"]')) {
      e.preventDefault();
      if (!sheet || sheet.type !== 'xt') return;
      var xkEl = f.querySelector('[data-x="kc"]'), xnEl = f.querySelector('[data-x="n"]');
      var xkc = Math.round(parseFloat(String(xkEl.value).replace(',', '.')));
      if (!(xkc >= 1 && xkc <= XT_MAX)) { toast(T_().xtBad(XT_MAX)); xkEl.focus(); return; }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      // nothing is saved yet: first what it would change, and the choice
      sheet.kc = String(xkc); sheet.n = xnEl ? xnEl.value : '';
      sheet.pv = xtPreview(sheet.k, xkc);
      renderSheet();
      var xsc = $('#sheet .sheet'), xpf = $('#sheet [data-pvfocus]');
      if (xsc) xsc.scrollTop = 0;
      if (xpf) { try { xpf.focus({ preventScroll: true }); } catch (err) { xpf.focus(); } }
      return;
    }
    if (!f || !f.matches || !f.matches('form[data-form="wt"]')) return;
    e.preventDefault();
    var t = T_(), kgEl = f.querySelector('input[type="number"]'), dEl = f.querySelector('input[type="date"]');
    var kg = parseFloat(String(kgEl.value).replace(',', '.')), date = dEl ? dEl.value : f.getAttribute('data-date');
    var now = new Date(), calK = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    if (!(kg >= 30 && kg <= 300)) { toast(t.wtBad); kgEl.focus(); return; }
    if (!YMD.test(date || '') || date > calK) { toast(t.wtBadDate); if (dEl) dEl.focus(); return; }
    if (!state) state = blankState();
    kg = Math.round(kg * 100) / 100;
    state.wt[date] = kg;
    // in the morning after the toilet, or later in the day (Nov 29)
    var pm = !!f.querySelector('[data-act="wt-when"][data-v="pm"][aria-pressed="true"]');
    if (!state.wtAt) state.wtAt = {};
    state.wtAt[date] = pm ? 'pm' : 'am';
    wtPick = null;
    commit();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    render();
    toast(pm ? t.wtSavedPm(fmtKg(kg), fmtDate(parseYmd(date)), wtGap() > 0 ? fmtKg(wtCounts(kg)) : '') : t.wtSaved(fmtKg(kg), fmtDate(parseYmd(date))));
  });
  var resizeTimer = null;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawChart, 150); });
  document.addEventListener('keydown', function (e) {
    if (!sheet) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key === 'Tab') {
      var f = $$('#sheet button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], ae = document.activeElement;
      if (!$('#sheet').contains(ae)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && ae === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && ae === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.matches && d.matches('details[data-open]')) { var id = d.getAttribute('data-open'); if (d.open) openSet[id] = true; else delete openSet[id]; }
  }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushNow(); else { wake(); tick(); } });
  window.addEventListener('pagehide', flushNow);
  window.addEventListener('online', wake);
  window.addEventListener('focus', wake);
  setInterval(tick, 30000);
  // On Auto, keep the sun/moon button right when the device, or the app showing the page, changes its theme.
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)'), onMq = function () { renderHeader(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  } catch (e) { }
  try { new MutationObserver(function () { renderHeader(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) { }

  render();
  initStore();
})();
