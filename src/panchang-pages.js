// Panchang and festival pages, in Hindi and English: today's Panchang for a city,
// a year of Purnima, Amavasya and Ekadashi dates, and a festival calendar for the year.
import { escapeHtml } from './markdown.js';
import { loc } from './i18n.js';
import { layout } from './templates.js';
import {
  panchangForDay, festivalsOfYear, moonDaysOfYear, lunarMonthAt, istClock, istIso,
  tithiName, karanaName, CITIES, cityBySlug,
  NAKSHATRA_EN, NAKSHATRA_HI, YOGA_EN, YOGA_HI, VARA_EN, VARA_HI, RASHI_EN, RASHI_HI,
  MONTH_EN, MONTH_HI,
} from './panchang.js';

const e = escapeHtml;

// The years the festival and Panchang year pages cover.
export const PANCHANG_YEARS = [2026, 2027, 2028];

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const PAKSHA_EN = { shukla: 'Shukla', krishna: 'Krishna' };
const PAKSHA_HI = { shukla: 'शुक्ल', krishna: 'कृष्ण' };

// "Thursday, 10 December 2026" or "गुरुवार, 10 दिसंबर 2026".
function longDate(lang, iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (lang === 'hi') return VARA_HI[wd] + ', ' + d + ' ' + MONTHS_HI[m - 1] + ' ' + y;
  return VARA_EN[wd] + ', ' + d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
}

function shortDate(lang, iso) {
  const [y, m, d] = iso.split('-').map(Number);
  if (lang === 'hi') return d + ' ' + MONTHS_HI[m - 1];
  return d + ' ' + MONTHS_EN[m - 1].slice(0, 3);
}

function weekdayName(lang, iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return lang === 'hi' ? VARA_HI[wd] : VARA_EN[wd];
}

// A clock time, with the date added when it falls on another day than `iso`.
function clockOn(lang, ms, iso) {
  const day = istIso(ms);
  const time = istClock(ms);
  return day === iso ? time : shortDate(lang, day) + ', ' + time;
}

// The lunar date of a tithi, in amanta (the month ends at Amavasya) and purnimanta (ends at Purnima).
// Krishna Paksha belongs to the next month in the purnimanta count.
function lunarLabel(lang, month, tithi) {
  const krishna = tithi > 15;
  const idx = tithi - 1;
  const tn = tithiName(idx, lang);
  const pk = lang === 'hi' ? PAKSHA_HI : PAKSHA_EN;
  const names = lang === 'hi' ? MONTH_HI : MONTH_EN;
  const paksha = krishna ? pk.krishna : pk.shukla;
  const amanta = names[month] + ' ' + paksha + ' ' + tn;
  const purnimantaMonth = krishna ? (month + 1) % 12 : month;
  const purnimanta = names[purnimantaMonth] + ' ' + paksha + ' ' + tn;
  return { amanta, purnimanta, differs: purnimanta !== amanta };
}

function dateFieldValue(now, date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : istIso(now);
}

function shiftIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// "ends 08:48" in English, "08:48 तक" in Hindi.
function endsAt(lang, ms, iso) {
  const when = clockOn(lang, ms, iso);
  return lang === 'hi' ? when + ' तक' : 'ends ' + when;
}

function citySelect(lang, selected) {
  return '<select name="city" id="pc-city">' + CITIES.map((c) =>
    '<option value="' + e(c.slug) + '"' + (c.slug === selected ? ' selected' : '') + '>' + e(loc(lang, c.en, c.hi)) + '</option>').join('') + '</select>';
}

const PC_CSS = ['/panchang.css'];

// ---- /panchang: the Panchang for one day at one city ----
export function panchangPage({ lang = 'hi', origin, now, date, citySlug }) {
  const city = cityBySlug(citySlug);
  const iso = dateFieldValue(now, date);
  const [y, m, d] = iso.split('-').map(Number);
  const p = panchangForDay(y, m, d, city);
  const cityName = loc(lang, city.en, city.hi);
  const lunar = lunarLabel(lang, lunarMonthAt(p.sunrise), p.tithi.number);
  const pk = lang === 'hi' ? PAKSHA_HI : PAKSHA_EN;
  const tithiLine = tithiName(p.tithi.index, lang) + ' · ' + pk[p.tithi.paksha] + ' ' + (lang === 'hi' ? 'पक्ष' : 'paksha');
  const nak = lang === 'hi' ? NAKSHATRA_HI : NAKSHATRA_EN;
  const yog = lang === 'hi' ? YOGA_HI : YOGA_EN;
  const rashi = lang === 'hi' ? RASHI_HI : RASHI_EN;
  const L = (en, hi) => loc(lang, en, hi);
  const cards = [
    [L('Tithi', 'तिथि'), tithiLine, endsAt(lang, p.tithi.endMs, iso)],
    [L('Vara (weekday)', 'वार'), weekdayName(lang, iso), ''],
    [L('Nakshatra', 'नक्षत्र'), nak[p.nakshatra.index] + ' · ' + L('pada', 'चरण') + ' ' + p.nakshatra.pada, endsAt(lang, p.nakshatra.endMs, iso)],
    [L('Yoga', 'योग'), yog[p.yoga.index], endsAt(lang, p.yoga.endMs, iso)],
    [L('Karana', 'करण'), karanaName(p.karana.index, lang), endsAt(lang, p.karana.endMs, iso)],
    [L('Sunrise and sunset', 'सूर्योदय और सूर्यास्त'), istClock(p.sunrise) + ' · ' + istClock(p.sunset), ''],
    [L('Moon sign (Rashi)', 'चंद्र राशि'), rashi[p.moonRashi], ''],
    [L('Rahukaal', 'राहुकाल'), istClock(p.rahukaal.start) + ' – ' + istClock(p.rahukaal.end), L('Avoid starting new work in this window.', 'इस समय नया काम शुरू करने से बचें।')],
  ];
  const cardHtml = cards.map(([label, value, note]) =>
    '<div class="pc-card"><p class="pc-label">' + e(label) + '</p><p class="pc-value">' + e(value) + '</p>' +
    (note ? '<p class="pc-note">' + e(note) + '</p>' : '') + '</div>').join('');
  const prev = shiftIso(iso, -1);
  const next = shiftIso(iso, 1);
  const cityOptions = citySelect(lang, city.slug);
  const body =
    '<header class="page-head pc-head"><p class="eyebrow">' + e(L('Panchang', 'पंचांग')) + '</p>' +
    '<h1>' + e(lang === 'hi' ? longDate(lang, iso) + ' का पंचांग' : 'Panchang for ' + longDate(lang, iso)) + '</h1>' +
    '<p class="lede">' + e(lang === 'hi' ? 'इस दिन के पाँच अंग ' + cityName + ' के लिए।' : 'The five limbs of the day for ' + cityName + '.') + '</p></header>' +
    '<form method="get" action="/panchang" class="pc-form" aria-label="' + e(L('Choose a day and city', 'दिन और शहर चुनें')) + '">' +
    '<label>' + e(L('Date', 'तारीख')) + ' <input type="date" name="date" value="' + e(iso) + '" required></label>' +
    '<label>' + e(L('City', 'शहर')) + ' ' + cityOptions + '</label>' +
    '<button type="submit" class="pc-btn">' + e(L('Show', 'दिखाएँ')) + '</button></form>' +
    '<nav class="pc-days" aria-label="' + e(L('Days', 'दिन')) + '"><a href="/panchang?date=' + prev + '&amp;city=' + e(city.slug) + '">← ' + e(shortDate(lang, prev)) + '</a>' +
    '<a href="/panchang?city=' + e(city.slug) + '">' + e(L('Today', 'आज')) + '</a>' +
    '<a href="/panchang?date=' + next + '&amp;city=' + e(city.slug) + '">' + e(shortDate(lang, next)) + ' →</a></nav>' +
    '<section class="pc-grid" aria-label="' + e(L('Panchang details', 'पंचांग विवरण')) + '">' + cardHtml + '</section>' +
    '<section class="pc-card pc-lunar"><p class="pc-label">' + e(L('Lunar month', 'मास')) + '</p>' +
    '<p class="pc-value">' + e(lunar.amanta) + '</p>' +
    (lunar.differs ? '<p class="pc-note">' + e(lang === 'hi' ? 'पूर्णिमांत गणना में यह ' + lunar.purnimanta + ' है।' : 'In the purnimanta count this is ' + lunar.purnimanta + '.') + '</p>' : '') + '</section>' +
    '<section class="pc-about"><h2>' + e(L('How this is calculated', 'यह कैसे गणना की गई है')) + '</h2>' +
    '<p>' + e(L(
      'The times come from the positions of the sun and the moon, and sunrise and sunset for ' + city.en + '. Times are Indian Standard Time. Tithi, nakshatra, yoga and karana are read at sunrise, which is how a day is named in most panchangs; the end time is when the next limb begins. Expect boundaries to fall within about 15 to 30 minutes of a printed panchang.',
      'समय सूर्य और चंद्रमा की स्थिति से, तथा ' + city.hi + ' के सूर्योदय और सूर्यास्त से निकाले गए हैं। समय भारतीय मानक समय (IST) में है। तिथि, नक्षत्र, योग और करण सूर्योदय पर देखे जाते हैं, जैसा अधिकांश पंचांगों में दिन का नाम तय होता है; अंत का समय वह है जब अगला अंग शुरू होता है। सीमाएँ छपे हुए पंचांग से लगभग 15 से 30 मिनट तक अलग हो सकती हैं।'
    )) + '</p>' +
    '<p>' + e(L('For a ritual or a fast, check the date in your local panchang, because regional traditions can differ by a day.', 'किसी अनुष्ठान या व्रत के लिए अपने स्थानीय पंचांग में तारीख ज़रूर देखें, क्योंकि क्षेत्रीय परंपराओं में एक दिन का अंतर हो सकता है।')) + '</p>' +
    '<p class="pc-links"><a href="/festivals/' + y + '">' + e(lang === 'hi' ? 'त्योहार ' + y + ' देखें' : 'Festivals in ' + y) + '</a> · <a href="/panchang/' + y + '">' + e(L('Purnima, Amavasya and Ekadashi ', 'पूर्णिमा, अमावस्या और एकादशी ') + y) + '</a></p></section>';
  const title = L('Panchang for ', 'पंचांग ') + longDate(lang, iso) + L(' · Tithi, Nakshatra, Sunrise', ' · तिथि, नक्षत्र, सूर्योदय') + ' · Poojapathvala';
  return layout({
    lang,
    origin,
    path: '/panchang',
    title,
    description: L('Hindu Panchang for ' + longDate(lang, iso) + ' in ' + city.en + ': tithi, nakshatra, yoga, karana, sunrise, sunset and Rahukaal.', longDate(lang, iso) + ' को ' + city.hi + ' का हिंदू पंचांग: तिथि, नक्षत्र, योग, करण, सूर्योदय, सूर्यास्त और राहुकाल।'),
    body,
    extraCss: PC_CSS,
    showLangToggle: true,
    copy: null,
  });
}

// ---- /panchang/:year: Purnima, Amavasya and Ekadashi dates ----
const KIND_EN = { purnima: 'Purnima (full moon)', amavasya: 'Amavasya (new moon)', 'shukla-ekadashi': 'Shukla Ekadashi', 'krishna-ekadashi': 'Krishna Ekadashi' };
const KIND_HI = { purnima: 'पूर्णिमा (पूर्णिमा तिथि)', amavasya: 'अमावस्या', 'shukla-ekadashi': 'शुक्ल एकादशी', 'krishna-ekadashi': 'कृष्ण एकादशी' };

export function panchangYearPage({ lang = 'hi', origin, year, citySlug }) {
  const city = cityBySlug(citySlug);
  const L = (en, hi) => loc(lang, en, hi);
  const days = moonDaysOfYear(year, city);
  const rows = days.map((r) => {
    const lunar = lunarLabel(lang, r.month, r.tithi);
    return '<tr><td>' + e(shortDate(lang, r.iso)) + '</td><td class="pc-day">' + e(weekdayName(lang, r.iso)) + '</td><td>' +
      e(lang === 'hi' ? KIND_HI[r.kind] : KIND_EN[r.kind]) + '</td><td>' + e(lunar.amanta) +
      (lunar.differs ? ' <span class="pc-muted pc-alt">(' + e(lunar.purnimanta) + ')</span>' : '') + '</td></tr>';
  }).join('');
  const body =
    '<header class="page-head pc-head"><p class="eyebrow">' + e(L('Panchang', 'पंचांग')) + '</p>' +
    '<h1>' + e(L('Purnima, Amavasya and Ekadashi ', 'पूर्णिमा, अमावस्या और एकादशी ')) + year + '</h1>' +
    '<p class="lede">' + e(L('Every full moon, new moon and Ekadashi of ' + year + ' by day, for ' + city.en + '.', year + ' की हर पूर्णिमा, अमावस्या और एकादशी तारीख के साथ, ' + city.hi + ' के लिए।')) + '</p></header>' +
    '<form method="get" action="/panchang/' + year + '" class="pc-form"><label>' + e(L('City', 'शहर')) + ' ' + citySelect(lang, city.slug) + '</label>' +
    '<button type="submit" class="pc-btn">' + e(L('Show', 'दिखाएँ')) + '</button></form>' +
    '<div class="pc-table-wrap"><table class="pc-table"><thead><tr><th>' + e(L('Date', 'तारीख')) + '</th><th class="pc-day">' + e(L('Day', 'वार')) + '</th><th>' + e(L('Tithi', 'तिथि')) + '</th><th>' + e(L('Lunar month', 'मास')) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="pc-note">' + e(L('Ekadashi dates follow the sunrise tithi. Some traditions, such as Smarta and Vaishnava, observe a fast on a different day when Ekadashi is short or overlaps Dashami. Check your local panchang.', 'एकादशी की तारीख सूर्योदय की तिथि से तय है। स्मार्त और वैष्णव जैसी कुछ परंपराएँ एकादशी छोटी होने या दशमी से टकराने पर व्रत दूसरे दिन रखती हैं। अपना स्थानीय पंचांग देखें।')) + '</p>' +
    '<p class="pc-links"><a href="/festivals/' + year + '">' + e(L('Festival calendar ' + year, 'त्योहार कैलेंडर ' + year)) + '</a> · <a href="/panchang">' + e(L('Today’s Panchang', 'आज का पंचांग')) + '</a></p>';
  return layout({
    lang,
    origin,
    path: '/panchang/' + year,
    title: L('Purnima, Amavasya and Ekadashi dates ' + year, 'पूर्णिमा, अमावस्या और एकादशी तिथियाँ ' + year) + ' · Poojapathvala',
    description: L('Full moon, new moon and Ekadashi dates for ' + year + ' in Hindi and English, computed for ' + city.en + '.', year + ' की पूर्णिमा, अमावस्या और एकादशी की तारीखें, ' + city.hi + ' के लिए।'),
    body,
    extraCss: PC_CSS,
    showLangToggle: true,
  });
}

// ---- /festivals/:year: the festival calendar ----
const FESTIVAL_NOTES = [
  [
    'Amanta and purnimanta. North India counts the lunar month to the full moon, so Diwali is Kartika Krishna Amavasya there. Gujarat and Maharashtra count to the new moon, so the same day is Ashwin Amavasya. The day is the same either way.',
    'अमांत और पूर्णिमांत। उत्तर भारत में चांद्र मास पूर्णिमा पर पूरा होता है, इसलिए वहाँ दीपावली कार्तिक कृष्ण अमावस्या है। गुजरात और महाराष्ट्र में मास अमावस्या पर पूरा होता है, इसलिए वही दिन आश्विन अमावस्या है। दिन एक ही है।',
  ],
  [
    'Ram Navami is observed at noon (madhyahna). Smarta and ISKCON calendars can differ by a day.',
    'राम नवमी मध्याह्न (दोपहर) में नवमी तिथि पर मनाई जाती है। स्मार्त और इस्कॉन पंचांग में एक दिन का अंतर हो सकता है।',
  ],
  [
    'Holika Dahan is lit on the evening of Phalguna Purnima, after Bhadra has ended. Holi (Rangwali) is the next day.',
    'होलिका दहन फाल्गुन पूर्णिमा की संध्या को भद्रा समाप्त होने के बाद होता है। होली (रंगवाली) अगले दिन है।',
  ],
  [
    'Maha Shivaratri is observed at midnight on Magha Krishna Chaturdashi in the amanta count, which is Phalguna in the purnimanta count used in north India.',
    'महाशिवरात्रि अमांत गणना में माघ कृष्ण चतुर्दशी की मध्यरात्रि को मनाई जाती है, जो उत्तर भारत की पूर्णिमांत गणना में फाल्गुन है।',
  ],
  [
    'Janmashtami is observed at midnight. The Shravana (amanta) and Bhadrapada (purnimanta) Krishna Ashtami are the same day.',
    'जन्माष्टमी मध्यरात्रि में मनाई जाती है। अमांत श्रावण और पूर्णिमांत भाद्रपद की कृष्ण अष्टमी एक ही दिन है।',
  ],
  [
    'Dates are calculated for New Delhi. Dhanteras, Karva Chauth and Diwali are read at sunset. Where a festival falls on the edge of a tithi, traditions differ, so check a local panchang before a ritual.',
    'तारीखें नई दिल्ली के लिए गणित की गई हैं। धनतेरस, करवा चौथ और दीपावली सूर्यास्त पर देखी जाती हैं। जब कोई त्योहार तिथि की सीमा पर हो, तो परंपराएँ अलग हो सकती हैं; अनुष्ठान से पहले स्थानीय पंचांग देखें।',
  ],
];

export function festivalsPage({ lang = 'hi', origin, year, citySlug }) {
  const city = cityBySlug(citySlug);
  const L = (en, hi) => loc(lang, en, hi);
  const list = festivalsOfYear(year, city);
  const rows = list.map((f) => {
    const name = lang === 'hi' ? f.hi : f.en;
    const lunarCell = f.month === undefined ? '<span class="pc-muted">' + e(L('Solar calendar', 'सौर पंचांग')) + '</span>' : (() => {
      const lunar = lunarLabel(lang, f.month, f.tithi);
      return e(lunar.amanta) + (lunar.differs ? ' <span class="pc-muted">(' + e(lunar.purnimanta) + ')</span>' : '');
    })();
    return '<tr><td><time datetime="' + f.iso + '">' + e(shortDate(lang, f.iso)) + '</time></td><td>' + e(weekdayName(lang, f.iso)) + '</td><td><strong>' + e(name) + '</strong></td><td>' + lunarCell + '</td></tr>';
  }).join('');
  const notes = FESTIVAL_NOTES.map(([en, hi]) => '<li>' + e(L(en, hi)) + '</li>').join('');
  const yearLinks = PANCHANG_YEARS.map((y) => (y === year ? '<strong>' + y + '</strong>' : '<a href="/festivals/' + y + '">' + y + '</a>')).join(' · ');
  const body =
    '<header class="page-head pc-head"><p class="eyebrow">' + e(L('Festivals', 'त्योहार')) + '</p>' +
    '<h1>' + e(L('Hindu festivals ', 'हिंदू त्योहार ')) + year + '</h1>' +
    '<p class="lede">' + e(L('The festival dates of ' + year + ', with the lunar date of each and how the regions differ.', year + ' के त्योहारों की तारीखें, हर एक का चांद्र मास, और क्षेत्रों में अंतर।')) + '</p></header>' +
    '<p class="pc-years">' + e(L('Years: ', 'वर्ष: ')) + yearLinks + '</p>' +
    '<form method="get" action="/festivals/' + year + '" class="pc-form"><label>' + e(L('City', 'शहर')) + ' ' + citySelect(lang, city.slug) + '</label>' +
    '<button type="submit" class="pc-btn">' + e(L('Show', 'दिखाएँ')) + '</button></form>' +
    '<div class="pc-table-wrap"><table class="pc-table"><thead><tr><th>' + e(L('Date', 'तारीख')) + '</th><th>' + e(L('Day', 'वार')) + '</th><th>' + e(L('Festival', 'त्योहार')) + '</th><th>' + e(L('Lunar date', 'चांद्र तिथि')) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<section class="pc-about"><h2>' + e(L('Regional differences', 'क्षेत्रीय अंतर')) + '</h2><ul>' + notes + '</ul>' +
    '<p>' + e(L('Festival dates are computed from the sun and moon and the rules each festival follows. They are a guide. Confirm the date with a local panchang or temple before you plan a fast or a puja.', 'त्योहार की तारीखें सूर्य और चंद्रमा की स्थिति और हर त्योहार के नियमों से गणित की गई हैं। यह एक मार्गदर्शक है। व्रत या पूजा की योजना बनाने से पहले किसी स्थानीय पंचांग या मंदिर से तारीख की पुष्टि कर लें।')) + '</p>' +
    '<p class="pc-links"><a href="/panchang/' + year + '">' + e(L('Purnima, Amavasya and Ekadashi ' + year, 'पूर्णिमा, अमावस्या और एकादशी ' + year)) + '</a> · <a href="/panchang">' + e(L('Today’s Panchang', 'आज का पंचांग')) + '</a></p></section>';
  return layout({
    lang,
    origin,
    path: '/festivals/' + year,
    title: L('Hindu festivals ' + year + ': dates and lunar calendar', 'हिंदू त्योहार ' + year + ': तारीखें और चांद्र कैलेंडर') + ' · Poojapathvala',
    description: L('Hindu festival dates for ' + year + ' in Hindi and English: Diwali, Holi, Navratri, Janmashtami, Raksha Bandhan and more, with the lunar date and regional notes.', year + ' के हिंदू त्योहार: दीपावली, होली, नवरात्रि, जन्माष्टमी, रक्षा बंधन और अन्य, चांद्र तिथि और क्षेत्रीय जानकारी के साथ।'),
    body,
    extraCss: PC_CSS,
    showLangToggle: true,
    jsonLd: [{
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Hindu festivals ' + year,
      itemListElement: list.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.en, description: f.iso })),
    }],
  });
}

// ---- /festivals: the index ----
export function festivalsIndexPage({ lang = 'hi', origin }) {
  const L = (en, hi) => loc(lang, en, hi);
  const items = PANCHANG_YEARS.map((y) => '<li><a href="/festivals/' + y + '">' + L('Hindu festivals ', 'हिंदू त्योहार ') + y + '</a> · <a href="/panchang/' + y + '">' + L('Purnima, Amavasya, Ekadashi ', 'पूर्णिमा, अमावस्या, एकादशी ') + y + '</a></li>').join('');
  const body =
    '<header class="page-head pc-head"><p class="eyebrow">' + e(L('Festivals', 'त्योहार')) + '</p>' +
    '<h1>' + e(L('Hindu festival calendar', 'हिंदू त्योहार कैलेंडर')) + '</h1>' +
    '<p class="lede">' + e(L('Festival dates by year, with the lunar date and the regional differences, in Hindi and English.', 'हर वर्ष के त्योहारों की तारीखें, चांद्र तिथि और क्षेत्रीय अंतर, हिंदी और अंग्रेज़ी में।')) + '</p></header>' +
    '<ul class="pc-list">' + items + '</ul>' +
    '<p class="pc-links"><a href="/panchang">' + e(L('Today’s Panchang', 'आज का पंचांग')) + '</a></p>';
  return layout({
    lang,
    origin,
    path: '/festivals',
    title: L('Hindu festival calendar 2026, 2027, 2028 · Poojapathvala', 'हिंदू त्योहार कैलेंडर 2026, 2027, 2028 · Poojapathvala'),
    description: L('Hindu festival dates for 2026, 2027 and 2028 with lunar dates and regional notes, in Hindi and English.', '2026, 2027 और 2028 के हिंदू त्योहार, चांद्र तिथि और क्षेत्रीय जानकारी के साथ, हिंदी और अंग्रेज़ी में।'),
    body,
    extraCss: PC_CSS,
    showLangToggle: true,
  });
}

