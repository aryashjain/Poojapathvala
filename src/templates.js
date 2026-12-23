import { escapeHtml, renderMarkdown } from './markdown.js';
import { t, loc, minutes, textCount, formatDate } from './i18n.js';
import { isPending } from './status.js';
import { CARDS, SPREADS, SUIT_LABELS } from './tarot-data.js';
import { TOPICS } from './tarot-topics.js';
import { DEEP } from './tarot-deep.js';
import { ASSET_VERSION } from './version.js';
import { activeAffiliates, affiliatesForDoc, AFFILIATES } from './affiliates.js';
import { moonInfo } from './moon.js';
import { GITA_VERSES, EMOTIONS, verseById } from './geeta.js';
import { angelBySlug, moonLeafBySlug, MOON_LEAVES, ANGEL_NUMBERS } from './leaves.js';
import { SERVICES } from './services.js';
import { CAPSULES, CAPSULE_GROUPS, capsuleSlug, capsuleIndexBySlug } from './emotions.js';
import { CARD_COPY as MAJOR_COPY } from './copy/tarot-major.js';
import { CARD_COPY as WANDS_CUPS_COPY } from './copy/tarot-wands-cups.js';
import { CARD_COPY as SWORDS_PENTACLES_COPY } from './copy/tarot-swords-pentacles.js';
import { ANGEL_COPY, MOON_COPY } from './copy/leaves.js';
import { CAPSULE_COPY as CAPSULE_COPY_1 } from './copy/capsules-1.js';
import { CAPSULE_COPY as CAPSULE_COPY_2 } from './copy/capsules-2.js';
import { TOOL_COPY } from './copy/tools.js';

const CARD_COPY = { ...MAJOR_COPY, ...WANDS_CUPS_COPY, ...SWORDS_PENTACLES_COPY };
const CAPSULE_COPY = { ...CAPSULE_COPY_1, ...CAPSULE_COPY_2 };

// Long-form copy under a heading: a list of paragraphs. Empty when a page has none.
function longCopy(paras, heading = 'About this page') {
  if (!paras || !paras.length) return '';
  return '<section class="long-copy"><img class="copy-art" src="/art/lotus.svg" width="96" height="48" alt="" aria-hidden="true"><h2>' + e(heading) + '</h2>' +
    paras.map((p) => '<p>' + e(p) + '</p>').join('') + '</section>';
}

// Tool and guide pages whose long-form copy lives in src/copy/tools.js, keyed by layout path.
const TOOL_PATH_KEYS = {
  '/tarot': 'tarot-reader',
  '/tarot/cards': 'tarot-cards',
  '/mantra-counter': 'mantra-counter',
  '/zen': 'zen',
  '/geeta-says': 'geeta-says',
  '/ritual/release': 'ritual-release',
  '/moon': 'moon',
  '/sleep': 'sleep',
  '/pranayama': 'pranayama',
  '/meditation': 'meditation',
  '/services': 'services',
  '/about': 'about',
  '/contact': 'contact',
};

// A decorative number badge (SVG) for angel-number pages. Drawn here, so no image file is needed.
function numberArt(label) {
  const size = String(label).length > 3 ? 34 : 46;
  return '<svg class="number-art" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="' + e('Angel number ' + label) + '">' +
    '<circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 6"/>' +
    '<text x="100" y="116" text-anchor="middle" font-size="' + size + '" font-family="Georgia, serif" fill="currentColor">' + e(label) + '</text></svg>';
}

// Minimum words of prose before a text page may carry an ad (see docPage).
const AD_MIN_WORDS = 100;

function wordCount(text) {
  return String(text || '').split(/\s+/).filter(Boolean).length;
}

// A small, fixed 300x250 ad box. The slot is filled by app.js.
function adBox() {
  return '<aside class="ad-box" aria-label="Advertisement"><ins class="adsbygoogle" style="display:inline-block;width:300px;height:250px" data-ad-client="ca-pub-1842686497509208" data-ad-slot="1476188914"></ins></aside>';
}

// Shopping links for pooja and aarti texts. Shown only when affiliates are enabled.
function affiliateBox(lang, doc) {
  const items = affiliatesForDoc(doc);
  if (!items.length) return '';
  return shopBox('Pooja samagri', items);
}

// Short source note for texts that have one in their frontmatter.
function aboutText(doc) {
  return '<aside class="panel about-text" aria-labelledby="about-text-title"><h2 id="about-text-title">About this text</h2><p>' + e(doc.source) + '</p></aside>';
}

function tarotShopBox() {
  const items = activeAffiliates('tarot');
  return items.length ? shopBox('Tarot shop', items) : '';
}

function shopBox(heading, items) {
  return (
    '<aside class="shop" aria-labelledby="shop-title">' +
    '<h2 id="shop-title">' + e(heading) + '</h2><ul>' +
    items.map((item) => '<li><a href="' + e(item.url) + '" rel="sponsored nofollow noopener" target="_blank">' + e(item.label) + '</a></li>').join('') +
    '</ul><p class="disclosure">' + e(AFFILIATES.disclosure) + '</p></aside>'
  );
}

const e = escapeHtml;

// Shown at the bottom of every tarot page.
const TAROT_NOTE = '<p class="tarot-note">Not a guide, just a sign from a deck of cards. We take no responsibility for what you decide.</p>';

// Page titles carry both names in Hindi mode, e.g. "हिंदू आरती संग्रह (Hindu Aartis)",
// so searches in either language match the page.
function titleName(lang, en, hi) {
  if (lang === 'hi' && hi && en && en !== hi) return hi + ' (' + en + ')';
  return loc(lang, en, hi);
}

const SITE_TAGLINE_EN = 'Sacred texts, aartis, pooja, stotras and poetry, clean and easy to share.';

// Keywords meta on every page. Aarti and pooja lead, in Hindi and English.
const SITE_KEYWORDS =
  'आरती, aarti, हिंदू आरती, hindu aarti, आरती संग्रह, aarti sangrah, ' +
  'पूजा, pooja, पूजा विधि, pooja vidhi, puja vidhi, नित्य पूजा, daily puja, ' +
  'चालीसा, chalisa, स्तोत्र, stotra, मंत्र, mantra, पवित्र ग्रंथ, sacred texts, Poojapathvala';

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function searchForm(lang, variant, query = '') {
  const id = 'q-' + variant;
  const size = variant === 'home' ? ' search-home' : '';
  return (
    '<form class="search' + size + '" role="search" action="/search" method="get" data-search-form' +
    ' data-no-match="' + e(t(lang, 'panelNone')) + '"' +
    ' data-see-all="' + e(t(lang, 'seeAll')) + '">' +
    '<label class="visually-hidden" for="' + id + '">' + e(t(lang, 'searchLabel')) + '</label>' +
    '<input id="' + id + '" type="search" name="q" value="' + e(query) + '" ' +
    'placeholder="' + e(t(lang, 'searchPlaceholder')) + '" autocomplete="off" required>' +
    '<button type="submit">' + e(t(lang, 'searchButton')) + '</button>' +
    '<div class="search-panel" data-search-panel hidden></div>' +
    '</form>'
  );
}

function langToggle(lang, path) {
  const other = lang === 'hi' ? 'en' : 'hi';
  return (
    '<a class="lang-toggle" href="/lang/' + other + '?next=' + encodeURIComponent(path) + '"' +
    ' lang="' + other + '" hreflang="' + other + '" aria-label="' + e(t(lang, 'langToggleAria')) + '">' +
    e(t(lang, 'langToggle')) +
    '</a>'
  );
}

// One column of footer links.
// Every tool on the site. The navbar and the index page both read this list.
export const TOOLS = [
  { path: '/', en: 'Texts', hi: 'ग्रंथ', desc: 'The library of chalisas, aartis, stotras, mantras and pooja vidhi.' },
  { path: '/tarot', en: 'Tarot', hi: 'टैरो', desc: 'Draw cards, a yes or no answer, and a positive card for the day.' },
  { path: '/mantra-counter', en: 'Mala', hi: 'माला', desc: 'A 108-bead japa counter with a chanting timer.' },
  { path: '/zen', en: 'Zen', hi: 'ज़ेन', desc: 'Release a worry into stardust, draw in sand, and breathe with the light.' },
  { path: '/geeta-says', en: 'Geeta Says', hi: 'गीता कहती है', desc: 'A Bhagavad Gita verse for what is weighing on you, and a one-minute reset.' },
  { path: '/ritual/release', en: 'Burn your worry', hi: 'चिंता जलाएँ', desc: 'Write a worry, hold the flame, and watch it burn.' },
  { path: '/moon', en: 'Moon', hi: 'चंद्र', desc: 'Today\'s moon phase, the next full moon, and the moon on your birth date.' },
  { path: '/panchang', en: 'Panchang', hi: 'पंचांग', desc: 'Today\'s tithi, nakshatra, yoga, sunrise and Rahukaal for your city, with the festival calendar.' },
  { path: '/sleep', en: 'Sleep', hi: 'नींद', desc: 'A bedtime wind-down with breathing, a timer and night sounds.' },
  { path: '/pranayama', en: 'Pranayama', hi: 'प्राणायाम', desc: 'A guided breathing circle with beginner, equal and 1:4:2 modes, and bowl sounds you can follow with eyes closed.' },
  { path: '/meditation', en: 'Meditation', hi: 'ध्यान', desc: 'Free guided meditation in 2, 5 or 10 minutes, with an optional spoken voice guide, for peace and calm.' },
];

// The navbar: Index first, then the tools. The current page is marked.
function siteNav(lang, path) {
  const label = e(loc(lang, 'Tools', 'उपकरण'));
  return '<nav class="site-nav" aria-label="' + label + '">' + navLinks(lang, path) + '</nav>' +
    '<details class="nav-menu"><summary>' + e(loc(lang, 'Menu', 'मेनू')) + '</summary>' +
    '<nav class="nav-menu-list" aria-label="' + label + '">' + navLinks(lang, path) + '</nav></details>';
}

function navLinks(lang, path) {
  const items = [['/', loc(lang, 'Home', 'मुखपृष्ठ')], ['/index', loc(lang, 'Index', 'सूची')]].concat(
    TOOLS.filter((tool) => tool.path !== '/').map((tool) => [tool.path, loc(lang, tool.en, tool.hi)]));
  return items.map(([href, text]) => {
    const current = href === path;
    const cls = href === '/geeta-says' ? ' class="nav-cta"' : '';
    return '<a href="' + e(href) + '"' + cls + (current ? ' aria-current="page"' : '') + '>' + e(text) + '</a>';
  }).join('');
}

// A quiet link to Geeta Says for pages where someone may be stuck.
export function geetaPill() {
  return '<p class="zen-pill-wrap"><a class="zen-pill" href="/geeta-says">Feeling stuck? Ask Geeta Says →</a></p>';
}

function footerGroup(title, links) {
  return (
    '<nav class="sf-col" aria-label="' + e(title) + '"><h2>' + e(title) + '</h2><ul>' +
    links.map(([href, label]) => '<li><a href="' + e(href) + '">' + e(label) + '</a></li>').join('') +
    '</ul></nav>'
  );
}

export function layout({
  lang = 'hi',
  origin,
  path,
  title,
  description,
  body,
  type = 'website',
  jsonLd,
  noindex = false,
  bodyClass = '',
  wide = false,
  showLangToggle = true,
  extraCss = [],
  extraJs = [],
  copy = null,
  copyHeading = 'About this page',
}) {
  const url = origin + path;
  const wrap = wide ? 'wrap wide' : 'wrap';
  const brand = t(lang, 'brandName');
  return (
    '<!doctype html>\n<html lang="' + lang + '">\n<head>\n' +
    '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TCMJ7JL8"></script>\n' +
    '<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag(\'js\', new Date());\n</script>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<script src="/assets/theme.js?v=' + ASSET_VERSION + '"></script>\n' +
    '<title>' + e(title) + '</title>\n' +
    '<meta name="description" content="' + e(description) + '">\n' +
    '<meta name="keywords" content="' + e(SITE_KEYWORDS) + '">\n' +
    '<link rel="canonical" href="' + e(url) + '">\n' +
    (noindex ? '<meta name="robots" content="noindex">\n' : '') +
    '<meta property="og:site_name" content="Poojapathvala">\n' +
    '<meta property="og:locale" content="' + (lang === 'hi' ? 'hi_IN' : 'en_US') + '">\n' +
    '<meta property="og:type" content="' + type + '">\n' +
    '<meta property="og:title" content="' + e(title) + '">\n' +
    '<meta property="og:description" content="' + e(description) + '">\n' +
    '<meta property="og:url" content="' + e(url) + '">\n' +
    '<meta property="og:image" content="' + e(origin + '/og.png') + '">\n' +
    '<meta name="twitter:image" content="' + e(origin + '/og.png') + '">\n' +
    '<meta name="p:domain_verify" content="a0fef6de6c6aef3d453139c11fd8b807">\n' +
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png">\n' +
    '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">\n' +
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="theme-color" content="#fbfaf6">\n' +
    '<link rel="stylesheet" href="/assets/site.css?v=' + ASSET_VERSION + '">\n' +
    extraCss.map((href) => '<link rel="stylesheet" href="' + e(href) + '?v=' + ASSET_VERSION + '">\n').join('') +
    (jsonLd ? '<script type="application/ld+json">' + safeJson(jsonLd) + '</script>\n' : '') +
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1842686497509208" crossorigin="anonymous"></script>\n' +
    '</head>\n<body' + (bodyClass ? ' class="' + e(bodyClass) + '"' : '') + '>\n' +
    '<header class="site-header"><div class="' + wrap + ' header-inner">' +
    '<a class="brand" href="/" lang="' + lang + '">' +
    '<span class="brand-mark"><img src="/mark-96.png" width="96" height="96" alt=""></span>' +
    '<span class="brand-name">' + e(brand) + '</span></a>' +
    siteNav(lang, path) +
    '<div class="header-tools">' + (showLangToggle ? langToggle(lang, path) : '') + searchForm(lang, 'header') + '</div>' +
    '</div></header>\n' +
    '<main class="' + wrap + '">\n' + body + '\n' + longCopy(copy || TOOL_COPY[TOOL_PATH_KEYS[path]], copyHeading) + (path.startsWith('/tarot') ? tarotShopBox() + TAROT_NOTE : '') + '</main>\n' +
    '<footer class="site-footer"><div class="' + wrap + ' sf-grid">' +
    '<div class="sf-brand"><span class="sf-name">' + e(brand) + '</span><p>' + e(t(lang, 'tagline')) + '</p></div>' +
    footerGroup(loc(lang, 'Explore', 'खोजें'), [
      ['/tarot', loc(lang, 'Tarot reader', 'टैरो रीडर')],
      ['/mantra-counter', loc(lang, 'Mantra counter', 'मंत्र काउंटर')],
      ['/ritual/release', loc(lang, 'Burn your worry', 'चिंता जलाएँ')],
      ['/moon', loc(lang, 'Moon phase', 'चंद्र चरण')],
      ['/panchang', loc(lang, 'Panchang', 'पंचांग')],
      ['/festivals', loc(lang, 'Festival calendar', 'त्योहार कैलेंडर')],
      ['/sleep', loc(lang, 'Bedtime wind-down', 'सोने से पहले')],
      ['/new-year-2027', loc(lang, 'New Year 2027', 'नव वर्ष 2027')],
    ]) +
    footerGroup(loc(lang, 'About', 'परिचय'), [
      ['/about', loc(lang, 'About us', 'हमारे बारे में')],
      ['/contact', loc(lang, 'Contact', 'संपर्क')],
      ['/privacy', loc(lang, 'Privacy', 'गोपनीयता')],
      ['/sitemap.xml', t(lang, 'sitemap')],
    ]) +
    footerGroup(loc(lang, 'Help us', 'सहायता करें'), [
      ['/feedback', t(lang, 'feedbackLink')],
      ['/admin', t(lang, 'addTexts')],
    ]) +
    '</div><div class="' + wrap + ' sf-bottom"><span>© ' + new Date().getFullYear() + ' ' + e(brand) + '</span>' +
    '<span>' + e(loc(lang, 'Hindi and English', 'हिंदी और अंग्रेज़ी')) + '</span></div></footer>\n' +
    '<script src="/assets/posthog.js" defer></script>\n' +
    '<script src="/assets/app.js?v=' + ASSET_VERSION + '" defer></script>\n' +
    extraJs.map((src) => '<script src="' + e(src) + '?v=' + ASSET_VERSION + '" defer></script>\n').join('') +
    '</body>\n</html>\n'
  );
}

// One row in a text list. The active language leads; the other one sits underneath.
function docItem(lang, topic, doc, note) {
  const main = loc(lang, doc.title, doc.hindiTitle);
  const mainLang = lang === 'hi' && doc.hindiTitle ? 'hi' : 'en';
  const alt = lang === 'hi' ? (doc.hindiTitle ? doc.title : '') : doc.hindiTitle || '';
  const altLang = lang === 'hi' ? 'en' : 'hi';
  return (
    '<li><a href="/t/' + e(topic.slug) + '/' + e(doc.slug) + '">' +
    '<span class="doc-title" lang="' + mainLang + '">' + e(main) + '</span>' +
    (alt ? '<span class="doc-hindi" lang="' + altLang + '">' + e(alt) + '</span>' : '') +
    (note ? '<span class="doc-desc">' + e(note) + '</span>' : '') +
    '</a></li>'
  );
}

function featuredDocs(topics) {
  return topics.flatMap((topic) => topic.docs.filter((doc) => doc.featured).map((doc) => ({ topic, doc })));
}

function docNote(lang, topic, doc) {
  return loc(lang, doc.description, doc.descriptionHi) || minutes(lang, doc.readingTime);
}

// Homepage: draw one positive tarot card. Only cards with a positive tone are offered.
function homeDrawSection(lang, hidden = false) {
  const positive = CARDS.filter((c) => c.tone === 'p').map((c) => ({
    id: c.id,
    name: c.name,
    upright: c.upright,
    sub: c.arcana === 'major' ? SUIT_LABELS.major : SUIT_LABELS[c.suit],
    number: c.number,
  }));
  const data = JSON.stringify(positive).replace(/</g, '\\u003c');
  return (
    '<section class="hc" aria-labelledby="hc-title"' + (hidden ? ' hidden' : '') + '><h2 id="hc-title" class="hc-title">' +
    e(loc(lang, 'Draw one positive card today', 'आज एक सकारात्मक कार्ड खींचें')) + '</h2>' +
    '<button id="hc-draw" class="tarot-cta hc-btn" type="button">✨ ' + e(loc(lang, 'Draw a positive tarot card', 'सकारात्मक टैरो कार्ड खींचें')) + '</button>' +
    '<div id="hc-result" class="hc-result" aria-live="polite" hidden></div>' +
    '<script type="application/json" id="hc-data">' + data + '</script>' +
    '</section>'
  );
}

export function homePage({ lang, origin, topics }) {
  const cards = topics
    .map(
      (topic) =>
        '<a class="topic-card" href="/t/' + e(topic.slug) + '">' +
        '<span class="topic-count">' + e(textCount(lang, topic.docs.length)) + '</span>' +
        '<h2 lang="' + (lang === 'hi' && topic.titleHi ? 'hi' : 'en') + '">' + e(loc(lang, topic.title, topic.titleHi)) + '</h2>' +
        (loc(lang, topic.description, topic.descriptionHi)
          ? '<p>' + e(loc(lang, topic.description, topic.descriptionHi)) + '</p>'
          : '') +
        '</a>',
    )
    .join('');

  const featured = featuredDocs(topics);
  const featuredList = featured.length
    ? '<section class="featured" aria-labelledby="featured-title">' +
      '<h2 id="featured-title">' + e(t(lang, 'featured')) + '</h2>' +
      '<ol class="doc-list">' +
      featured
        .map(({ topic, doc }) => {
          const topicName = loc(lang, topic.title, topic.titleHi);
          const reading = minutes(lang, doc.readingTime);
          return docItem(lang, topic, doc, topicName + (reading ? ' · ' + reading : ''));
        })
        .join('') +
      '</ol></section>'
    : '';

  // Three homepage sections, each with its own heading. Labels show English and Hindi together.
  const HOME_PRACTICE = [
    ['/mantra-counter', 'Japa counter · मंत्र काउंटर', 'A 108-bead counter for your mantra chanting.'],
    ['/pranayama', 'Pranayama · प्राणायाम', 'A guided breath timer with a bowl cue for each phase.'],
    ['/meditation', 'Meditation · ध्यान', 'Guided meditation in 2, 5 or 10 minutes, with an optional voice guide.'],
    ['/sleep', 'Sleep · नींद', 'A bedtime wind-down with breathing, a timer and night sounds.'],
    ['/geeta-says', 'Geeta Says · गीता कहती है', 'A Bhagavad Gita verse for what is weighing on you.'],
    ['/zen', 'Zen Space · ज़ेन स्पेस', 'Release a worry, draw in sand, and breathe with the light.'],
  ];
  const HOME_DISCOVER = [
    ['/tarot', 'Tarot · टैरो', 'Draw cards for reflection, or a positive card for the day.'],
    ['/moon', 'Moon · चंद्र', 'Today’s moon phase, the next full moon and the moon on your birth date.'],
    ['/panchang', 'Panchang · पंचांग', 'Today’s tithi, nakshatra, sunrise and Rahukaal for your city.'],
    ['/festivals', 'Festival calendar · त्योहार कैलेंडर', 'Hindu festival dates for 2026, 2027 and 2028, in Hindi and English.'],
    ['/services', 'Online Verified Consultations · ऑनलाइन परामर्श', 'Book an online consultation for spiritual guidance.'],
  ];
  const homeTools = (items) =>
    '<div class="home-tools">' +
    items.map(([href, label, desc]) => '<a class="home-tool" href="' + e(href) + '"><strong>' + e(label) + '</strong><span>' + e(desc) + '</span></a>').join('') +
    '</div>';

  const body =
    '<section class="hero">' +
    '<p class="eyebrow">' + e(t(lang, 'homeEyebrow')) + '</p>' +
    '<h1>' + e(t(lang, 'tagline')) + '</h1>' +
    '<p class="lede">' + e(t(lang, 'homeLede')) + '</p>' +
    '<img class="hero-art" src="/art/lotus.svg" width="96" height="48" alt="" aria-hidden="true">' +
    searchForm(lang, 'home') +
    '</section>' +
    '<section class="home-block" aria-labelledby="home-read-title">' +
    '<h2 id="home-read-title">Read & Explore · पढ़ें और खोजें</h2>' +
    '<p class="kind-links">' + kindLinks(lang, topics) + '</p>' +
    featuredList +
    '<section class="topics" aria-label="' + e(t(lang, 'collectionsAria')) + '">' +
    (cards || '<p>' + e(t(lang, 'noCollections')) + '</p>') +
    '</section></section>' +
    '<section class="home-block" aria-labelledby="home-practice-title">' +
    '<h2 id="home-practice-title">Practice & Experience · अभ्यास और अनुभव</h2>' +
    homeTools(HOME_PRACTICE) +
    '</section>' +
    '<section class="home-block" aria-labelledby="home-discover-title">' +
    '<h2 id="home-discover-title">Discover & Connect · खोजें और जुड़ें</h2>' +
    homeTools(HOME_DISCOVER) +
    '</section>' +
    adBox();

  return layout({
    lang,
    origin,
    path: '/',
    title:
      t(lang, 'brandName') +
      ' · ' +
      (lang === 'hi' ? 'आरती, पूजा, स्तोत्र, मंत्र (Aarti, Pooja, Stotra, Mantra)' : 'Aarti, Pooja, Stotra, Mantra'),
    description: t(lang, 'homeDescription'),
    body,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: t(lang, 'brandName'),
        alternateName: ['Poojapathvala', 'पूजापाठवाला'],
        url: origin + '/',
        inLanguage: ['hi', 'en'],
        potentialAction: {
          '@type': 'SearchAction',
          target: origin + '/search?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Poojapathvala',
        url: origin + '/',
        logo: origin + '/logo.png',
      },
    ],
  });
}

export function topicPage({ lang, origin, topic }) {
  const name = loc(lang, topic.title, topic.titleHi);
  const description = loc(lang, topic.description, topic.descriptionHi);
  const list = topic.docs.map((doc) => docItem(lang, topic, doc, docNote(lang, topic, doc))).join('');

  const body =
    '<nav class="crumbs" aria-label="' + e(t(lang, 'breadcrumb')) + '"><a href="/">' + e(t(lang, 'home')) + '</a><span>/</span>' +
    e(name) + '</nav>' +
    '<header class="page-head"><h1>' + e(name) + '</h1>' +
    (description ? '<p class="lede">' + e(description) + '</p>' : '') +
    '</header>' +
    (topic.intro ? '<div class="prose">' + renderMarkdown(topic.intro) + '</div>' : '') +
    '<ol class="doc-list">' + (list || '<li class="empty">' + e(t(lang, 'noTexts')) + '</li>') + '</ol>';

  return layout({
    lang,
    origin,
    path: '/t/' + topic.slug,
    noindex: topic.docs.length === 0,
    title: titleName(lang, topic.title, topic.titleHi) + ' · ' + t(lang, 'brandName'),
    description: description || t(lang, 'topicDescription', { name: name }),
    body,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: topic.title,
        description: topic.description,
        url: origin + '/t/' + topic.slug,
        hasPart: topic.docs.map((doc) => ({
          '@type': 'CreativeWork',
          name: doc.title,
          url: origin + '/t/' + topic.slug + '/' + doc.slug,
        })),
      },
      breadcrumbs(origin, [
        { name: 'Home', path: '/' },
        { name: topic.title, path: '/t/' + topic.slug },
      ]),
    ],
  });
}

// FAQPage markup. Every question and answer must also appear on the page.
function faqPage(items) {
  const entries = items.filter(([q, a]) => q && a);
  if (!entries.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entries.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

function breadcrumbs(origin, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: origin + item.path,
    })),
  };
}

function readerBar(lang, shareUrl, shareText) {
  const whatsapp = 'https://wa.me/?text=' + encodeURIComponent(shareText + ' ' + shareUrl);
  return (
    '<div class="reader-bar" role="toolbar" aria-label="' + e(t(lang, 'readerLabel')) + '"' +
    ' data-copied="' + e(t(lang, 'copied')) + '"' +
    ' data-copy-failed="' + e(t(lang, 'copyFailed')) + '"' +
    ' data-copy-unsupported="' + e(t(lang, 'copyUnsupported')) + '">' +
    '<div class="reader-group" role="group" aria-label="' + e(t(lang, 'sizeGroup')) + '">' +
    '<button type="button" data-size-step="-1" aria-label="' + e(t(lang, 'sizeSmaller')) + '">A−</button>' +
    '<button type="button" data-size-step="1" aria-label="' + e(t(lang, 'sizeLarger')) + '">A+</button>' +
    '</div>' +
    '<div class="reader-group" role="group" aria-label="' + e(t(lang, 'modeGroup')) + '">' +
    '<button type="button" data-theme-set="light" aria-pressed="true">' + e(t(lang, 'modeLight')) + '</button>' +
    '<button type="button" data-theme-set="sepia" aria-pressed="false">' + e(t(lang, 'modeSepia')) + '</button>' +
    '<button type="button" data-theme-set="dark" aria-pressed="false">' + e(t(lang, 'modeDark')) + '</button>' +
    '</div>' +
    '<span class="spacer"></span>' +
    '<div class="reader-group" role="group" aria-label="' + e(t(lang, 'shareGroup')) + '">' +
    '<a class="chip" href="' + e(whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a>' +
    '<button type="button" data-copy-url>' + e(t(lang, 'copyLink')) + '</button>' +
    '<button type="button" data-print>' + e(t(lang, 'printText')) + '</button>' +
    '</div>' +
    '</div>'
  );
}

// Links to other texts that share tags with this one.
function relatedSection(lang, related) {
  if (!related.length) return '';
  return (
    '<section class="related" aria-labelledby="related-title">' +
    '<h2 id="related-title">' + e(t(lang, 'relatedTitle')) + '</h2>' +
    '<ol class="doc-list">' +
    related.map(({ topic, doc }) => docItem(lang, topic, doc, docNote(lang, topic, doc))).join('') +
    '</ol></section>'
  );
}

// Search intent per kind of text, taken from the tags on each text.
const KIND_SEO = [
  ['chalisa', 'Chalisa lyrics in Hindi with meaning'],
  ['aarti', 'Aarti lyrics in Hindi'],
  ['mantra', 'Mantra meaning and benefits'],
  ['pooja', 'Pooja vidhi step by step'],
  ['stotra', 'Stotra in Hindi with meaning'],
];

function seoKind(doc) {
  const tags = doc.tags || [];
  const hit = KIND_SEO.find(([tag]) => tags.includes(tag));
  return hit ? hit[1] : '';
}

function pageTitle(lang, doc, topic) {
  const kind = seoKind(doc);
  const name = titleName(lang, doc.title, doc.hindiTitle);
  const brand = t(lang, 'brandName');
  return kind ? name + ' · ' + kind + ' · ' + brand : name + ' · ' + titleName(lang, topic.title, topic.titleHi) + ' · ' + brand;
}

function pageDescription(lang, doc) {
  const base = loc(lang, doc.description, doc.descriptionHi) || doc.title;
  const kind = seoKind(doc);
  return kind ? base + ' ' + kind + ' on Poojapathvala.' : base;
}

export function docPage({ lang, origin, topic, doc, prev, next, related = [] }) {
  // Ads only on finished texts with real prose. Placeholder texts and short mantras get none.
  const prose = lang === 'en' && doc.bodyEn ? doc.bodyEn : doc.body;
  const adEligible = !isPending(doc) && wordCount(prose) >= AD_MIN_WORDS;
  const path = '/t/' + topic.slug + '/' + doc.slug;
  const url = origin + path;
  const main = loc(lang, doc.title, doc.hindiTitle);
  const mainLang = lang === 'hi' && doc.hindiTitle ? 'hi' : 'en';
  const alt = lang === 'hi' ? (doc.hindiTitle ? doc.title : '') : doc.hindiTitle || '';
  const altLang = lang === 'hi' ? 'en' : 'hi';
  const topicName = loc(lang, topic.title, topic.titleHi);
  const description = docNote(lang, topic, doc);

  const pager =
    '<nav class="pager" aria-label="' + e(t(lang, 'moreInCollection')) + '">' +
    (prev
      ? '<a class="prev" href="/t/' + e(topic.slug) + '/' + e(prev.slug) + '"><span>' + e(t(lang, 'prev')) + '</span>' +
        e(loc(lang, prev.title, prev.hindiTitle)) + '</a>'
      : '<span></span>') +
    (next
      ? '<a class="next" href="/t/' + e(topic.slug) + '/' + e(next.slug) + '"><span>' + e(t(lang, 'next')) + '</span>' +
        e(loc(lang, next.title, next.hindiTitle)) + '</a>'
      : '<span></span>') +
    '</nav>';

  const reading = minutes(lang, doc.readingTime);
  const meta = [
    doc.author ? '<span>' + e(doc.author) + '</span>' : '',
    reading ? '<span>' + e(reading) + '</span>' : '',
    doc.date ? '<span><time datetime="' + e(doc.date) + '">' + e(formatDate(lang, doc.date)) + '</time></span>' : '',
  ].join('');

  const body =
    '<nav class="crumbs" aria-label="' + e(t(lang, 'breadcrumb')) + '"><a href="/">' + e(t(lang, 'home')) + '</a><span>/</span>' +
    '<a href="/t/' + e(topic.slug) + '">' + e(topicName) + '</a></nav>' +
    '<article class="article">' +
    '<header class="page-head">' +
    '<p class="eyebrow">' + e(topicName) + '</p>' +
    '<h1 lang="' + mainLang + '">' + e(main) + '</h1>' +
    (alt ? '<p class="hindi-title" lang="' + altLang + '">' + e(alt) + '</p>' : '') +
    (description ? '<p class="deck">' + e(description) + '</p>' : '') +
    (meta ? '<p class="byline">' + meta + '</p>' : '') +
    '</header>' +
    readerBar(lang, url, main) +
    '<div class="prose">' + renderMarkdown(lang === 'en' && doc.bodyEn ? doc.bodyEn : doc.body) + '</div>' +
    '</article>' +
    (doc.source ? aboutText(doc) : '') +
    affiliateBox(lang, doc) +
    (doc.tags && doc.tags.includes('aarti') ? geetaPill() : '') +
    pager +
    relatedSection(lang, related) +
    (adEligible ? adBox() : '');

  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: doc.title,
    description: doc.description || undefined,
    datePublished: doc.date || undefined,
    author: doc.author ? { '@type': 'Person', name: doc.author } : undefined,
    inLanguage: doc.hindiTitle ? ['hi', 'en'] : 'en',
    mainEntityOfPage: url,
    isPartOf: { '@type': 'CreativeWorkSeries', name: topic.title, url: origin + '/t/' + topic.slug },
  };

  return layout({
    lang,
    origin,
    path,
    title: pageTitle(lang, doc, topic),
    description: pageDescription(lang, doc),
    body,
    type: 'article',
    noindex: isPending(doc),
    jsonLd: [
      article,
      breadcrumbs(origin, [
        { name: 'Home', path: '/' },
        { name: topic.title, path: '/t/' + topic.slug },
        { name: doc.title, path },
      ]),
      doc.tags && doc.tags.includes('aarti')
        ? faqPage([
            ['What is the ' + doc.title + '?', doc.description],
            ['Is the ' + doc.title + ' written in Hindi?', doc.hindiTitle ? 'Yes. The lyrics are in Hindi, in Devanagari script.' : ''],
          ])
        : null,
    ].filter(Boolean),
  });
}

export function searchPage({ lang, origin, query, results }) {
  let summary;
  if (!query) summary = t(lang, 'searchPrompt');
  else if (results.length === 0) summary = t(lang, 'searchNone', { q: query });
  else if (results.length === 1) summary = t(lang, 'matchOne', { q: query });
  else summary = t(lang, 'matchMany', { q: query, n: results.length });

  const list = results
    .map(
      (result) =>
        '<li><a href="' + e(result.url) + '">' +
        '<span class="doc-title">' + e(result.title) + '</span>' +
        '<span class="doc-desc">' + e(result.topic) + '</span>' +
        '<span class="snippet">' + e(result.snippet) + '</span>' +
        '</a></li>',
    )
    .join('');

  const body =
    '<header class="page-head"><h1>' + e(t(lang, 'searchTitle')) + '</h1>' +
    '<p class="lede">' + e(summary) + '</p></header>' +
    searchForm(lang, 'page', query) +
    '<ol class="doc-list results">' + list + '</ol>';

  return layout({
    lang,
    origin,
    path: '/search',
    title: (query ? query + ' · ' : '') + t(lang, 'searchTitle') + ' · ' + t(lang, 'brandName'),
    description: t(lang, 'searchPrompt'),
    body,
    noindex: true,
  });
}

export function notFoundPage({ lang, origin }) {
  const body =
    '<header class="page-head"><h1>' + e(t(lang, 'notFoundTitle')) + '</h1>' +
    '<p class="lede">' + e(t(lang, 'notFoundLede')) + ' <a href="/">' +
    e(t(lang, 'returnHome', { name: t(lang, 'brandName') })) + '</a>.</p></header>';
  return layout({
    lang,
    origin,
    path: '/404',
    title: t(lang, 'notFoundTitle') + ' · ' + t(lang, 'brandName'),
    description: t(lang, 'notFoundLede'),
    body,
    noindex: true,
  });
}

export function adminNoticePage({ origin, title, message }) {
  const body =
    '<header class="page-head"><h1>' + e(title) + '</h1>' +
    '<p class="lede">' + e(message) + '</p></header>';
  return layout({
    lang: ADMIN_LANG,
    origin,
    path: '/admin',
    title: title + ' · ' + t(ADMIN_LANG, 'brandName'),
    description: 'Admin.',
    body,
    noindex: true,
    showLangToggle: false,
  });
}

// ---- feedback -------------------------------------------------------------

const FEEDBACK_TYPE_KEYS = { bug: 'typeBug', content: 'typeContent', idea: 'typeIdea', other: 'typeOther' };

function feedbackField(lang, name, labelKey, type, values, errors, required = false) {
  const error = errors[name];
  return (
    '<div class="field' + (error ? ' has-error' : '') + '">' +
    '<label for="fb-' + name + '">' + e(t(lang, labelKey)) + (required ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' +
    '<input id="fb-' + name + '" name="' + name + '" type="' + type + '" maxlength="120"' +
    (required ? ' required' : '') +
    ' value="' + e(values[name] || '') + '"' + (error ? ' aria-invalid="true"' : '') + '>' +
    (error ? '<p class="field-error">' + e(t(lang, error)) + '</p>' : '') +
    '</div>'
  );
}

export function feedbackPage({ lang, origin, enabled = true, sent = false, values = {}, errors = {} }) {
  const title = t(lang, 'feedbackTitle');
  const head =
    '<header class="page-head"><h1>' + e(title) + '</h1>' +
    '<p class="lede">' + e(t(lang, 'feedbackLede')) + '</p></header>';

  let body;
  if (!enabled) {
    body = head + '<div class="empty-state">' + e(t(lang, 'feedbackDisabled')) + '</div>';
  } else if (sent) {
    body =
      head +
      '<div class="alert-ok" role="status">' + e(t(lang, 'feedbackThanks')) + '</div>' +
      '<p><a href="/">' + e(t(lang, 'home')) + '</a></p>';
  } else {
    const summary = Object.values(errors);
    const errorBox = summary.length
      ? '<div class="alert" role="alert"><ul>' + summary.map((key) => '<li>' + e(t(lang, key)) + '</li>').join('') + '</ul></div>'
      : '';
    const typeOptions = Object.entries(FEEDBACK_TYPE_KEYS)
      .map(([value, key]) => '<option value="' + value + '"' + (values.type === value ? ' selected' : '') + '>' + e(t(lang, key)) + '</option>')
      .join('');
    const message = values.message || '';
    body =
      head +
      '<section class="panel">' +
      errorBox +
      '<form method="post" action="/feedback" class="form">' +
      feedbackField(lang, 'name', 'feedbackName', 'text', values, errors) +
      feedbackField(lang, 'email', 'feedbackEmail', 'email', values, errors, true) +
      '<div class="field"><p class="hint">' + e(t(lang, 'feedbackEmailHint')) + '</p></div>' +
      '<div class="field"><label for="fb-type">' + e(t(lang, 'feedbackType')) + '</label>' +
      '<select id="fb-type" name="type">' + typeOptions + '</select></div>' +
      '<div class="field' + (errors.message ? ' has-error' : '') + '">' +
      '<label for="fb-message">' + e(t(lang, 'feedbackMessage')) + ' <span class="req" aria-hidden="true">*</span></label>' +
      '<textarea id="fb-message" name="message" rows="6" maxlength="2000" required>' + e(message) + '</textarea>' +
      (errors.message ? '<p class="field-error">' + e(t(lang, errors.message)) + '</p>' : '') +
      '</div>' +
      '<div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<button class="btn" type="submit">' + e(t(lang, 'feedbackSubmit')) + '</button>' +
      '</form>' +
      '</section>';
  }

  return layout({
    lang,
    origin,
    path: '/feedback',
    title: title + ' · ' + t(lang, 'brandName'),
    description: t(lang, 'feedbackLede'),
    noindex: true,
    body,
    extraCss: ['/assets/admin.css'],
  });
}

function feedbackCard(record) {
  const who = [record.name, record.email].filter(Boolean).join(' · ') || 'Anonymous';
  const when = record.createdAt ? record.createdAt.slice(0, 16).replace('T', ' ') : '';
  const label = { bug: 'Mistake or bug', content: 'Correction to a text', idea: 'New idea', other: 'Other' }[record.type] || 'Other';
  return (
    '<article class="collection-card feedback-card">' +
    '<span class="count">' + e(label) + (when ? ' · ' + e(when) : '') + '</span>' +
    '<p class="feedback-message">' + e(record.message) + '</p>' +
    '<p class="muted">' + e(who) + '</p>' +
    '</article>'
  );
}

function feedbackSection(feedback) {
  return (
    '<section class="collections" aria-labelledby="feedback-title">' +
    '<div class="collections-head"><h2>Booking requests (' + bookings.length + ')</h2></div>' +
    adminRows(bookings, [['name', 'Name'], ['contact', 'Contact'], ['service', 'Service'], ['date', 'Date'], ['time', 'Time'], ['language', 'Language'], ['notes', 'Notes']]) +
    '<div class="collections-head"><h2>Provider applications (' + providers.length + ')</h2></div>' +
    adminRows(providers, [['name', 'Name'], ['contact', 'Contact'], ['city', 'City'], ['languages', 'Languages'], ['services', 'Services'], ['experience', 'Experience']]) +
    '<div class="collections-head"><h2 id="feedback-title">Feedback (' + feedback.length + ')</h2></div>' +
    (feedback.length
      ? '<div class="collection-grid">' + feedback.map(feedbackCard).join('') + '</div>'
      : '<div class="empty-state">No feedback yet.</div>') +
    '</section>'
  );
}
// ---- admin (always English) -----------------------------------------------

const ADMIN_LANG = 'en';

function adminRows(items, cols) {
  if (!items.length) return '<p class="lede">Nothing yet.</p>';
  return '<ul class="admin-list">' + items.slice(0, 100).map((r) => '<li>' + cols.map(([k, label]) => '<strong>' + e(label) + ':</strong> ' + e(Array.isArray(r[k]) ? r[k].join(', ') : (r[k] || '—'))).join(' · ') + ' <small>' + e(r.createdAt || '') + '</small></li>').join('') + '</ul>';
}
export function adminPage({ origin, feedback = [], bookings = [], providers = [] }) {
  const body =
    '<header class="admin-top">' +
    '<div><p class="eyebrow">Admin</p><h1>Reader feedback</h1>' +
    '<p class="lede">Messages sent from the feedback page, newest first.</p></div>' +
    '<dl class="stats"><div class="stat"><dt>Messages</dt><dd>' + feedback.length + '</dd></div></dl>' +
    '</header>' +
    feedbackSection(feedback) +
    '<section class="panel"><p class="muted">Texts are not added here. Add a Markdown file under content/ and push; the site rebuilds from the repository.</p></section>';

  return layout({
    lang: ADMIN_LANG,
    origin,
    path: '/admin',
    title: 'Feedback · ' + t(ADMIN_LANG, 'brandName'),
    description: 'Reader feedback.',
    body,
    noindex: true,
    wide: true,
    showLangToggle: false,
    extraCss: ['/assets/admin.css'],
  });
}

// ---- tarot ----------------------------------------------------------------

const TAROT_LANG = 'en';
const SUIT_GLYPH = { major: '✦', wands: '🔥', cups: '🌊', swords: '⚔', pentacles: '✺' };
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

function cardNumber(card) {
  if (card.arcana === 'major') return ROMAN[card.number];
  const rank = { 1: 'Ace', 11: 'Page', 12: 'Knight', 13: 'Queen', 14: 'King' };
  return rank[card.number] || String(card.number);
}

// A card drawn as an original design (not third-party artwork). Reversed cards show the content upside down.
function cardHtml(card, { reversed = false, faceDown = false } = {}) {
  return (
    '<div class="tcard suit-' + card.suit + (faceDown ? '' : ' flipped') + '">' +
    '<div class="tcard-inner">' +
    '<div class="tcard-back" aria-hidden="true"><span>☽ ✦ ☾</span></div>' +
    '<div class="tcard-face' + (reversed ? ' rev' : '') + '"><div class="tcard-content">' +
    '<span class="tcard-num">' + e(cardNumber(card)) + '</span>' +
    '<span class="tcard-glyph" aria-hidden="true">' + SUIT_GLYPH[card.suit] + '</span>' +
    '<span class="tcard-name">' + e(card.name) + '</span>' +
    '</div></div></div></div>'
  );
}

const SUIT_SHORT = { major: 'Major Arcana', wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' };

// The 78 cards as a row of dark cards; each one links to its meaning page.
function libraryDeck() {
  return CARDS.map(
    (card) =>
      '<a class="lib-card suit-' + card.suit + '" href="/tarot/card/' + e(card.id) + '" aria-label="' + e(card.name) + ' meaning">' +
      '<span class="lib-glyph" aria-hidden="true">' + SUIT_GLYPH[card.suit] + '</span>' +
      '<span class="lib-name">' + e(card.name) + '</span>' +
      '<span class="lib-suit">' + e(SUIT_SHORT[card.suit]) + '</span></a>'
  ).join('');
}

export function tarotReaderPage({ origin }) {
  const data = {
    cards: CARDS.map((c) => ({ id: c.id, name: c.name, suit: c.suit, number: c.number, arcana: c.arcana, tone: c.tone, upright: c.upright, reversed: c.reversed, love: TOPICS[c.id].love, career: TOPICS[c.id].career })),
    spreads: SPREADS,
  };
  const spreadOptions = Object.entries(SPREADS)
    .map(([key, spread]) =>
      '<button type="button" class="spread-option" data-spread="' + key + '" aria-pressed="' + (key === 'three') + '">' +
      '<strong>' + e(spread.label) + '</strong><span>' + e(spread.hint) + '</span></button>'
    )
    .join('');
  const backs = [['1', 'Violet'], ['2', 'Gold'], ['3', 'Teal'], ['4', 'Rose']]
    .map(([n, name]) =>
      '<button type="button" class="swatch swatch-' + n + '" data-back="' + n + '" title="' + name + '" aria-label="' + name + ' card back" aria-pressed="' + (n === '1') + '"></button>'
    )
    .join('');
  const body =
    '<header class="page-head tarot-head"><p class="eyebrow">Tarot reader</p><h1>Free tarot reading online</h1>' +
    '<p class="lede">Four steps: ask your question, choose a spread, pick a card back, then choose your cards from the row.</p></header>' +
    '<section class="tips" aria-labelledby="tips-title"><h2 id="tips-title">Before you begin</h2><ol>' +
    '<li>Take a breath and settle your mind.</li>' +
    '<li>Ask one clear question. Be specific about the situation.</li>' +
    '<li>Keep your focus on that question while you choose.</li>' +
    '<li>Trust the first reading, and read between the lines.</li>' +
    '<li>A challenging card is a lesson, not a verdict.</li>' +
    '</ol></section>' +
    '<section class="reader" aria-label="Tarot reader">' +
    '<div class="step-block">' +
    '<h2 class="step-title"><span class="step-no">1</span> Ask your question</h2>' +
    '<label class="field-help" for="tarot-question">Write one clear question. Leave it empty for a general reading.</label>' +
    '<textarea id="tarot-question" class="question-input" rows="2" maxlength="160" placeholder="For example: Should I accept the new job?"></textarea>' +
    '</div>' +
    '<div class="step-block">' +
    '<h2 class="step-title"><span class="step-no">2</span> Choose a spread</h2>' +
    '<div class="spread-grid" role="group" aria-label="Spread">' + spreadOptions + '</div>' +
    '</div>' +
    '<div class="step-block">' +
    '<h2 class="step-title"><span class="step-no">3</span> Pick a card back</h2>' +
    '<div class="back-chooser" role="group" aria-label="Card back">' + backs + '</div>' +
    '</div>' +
    '<div class="step-block">' +
    '<h2 class="step-title"><span class="step-no">4</span> Shuffle, then choose your cards</h2>' +
    '<div class="reader-actions">' +
    '<button type="button" class="btn btn-ghost" id="tarot-shuffle">Shuffle deck</button>' +
    '<button type="button" class="btn" id="tarot-draw">Deal new cards</button>' +
    '<span class="streak" id="tarot-streak"></span>' +
    '</div>' +
    '<p class="status" id="tarot-status" aria-live="polite">Click Deal new cards to lay out the row.</p>' +
    '<div class="fan" id="tarot-fan" role="group" aria-label="Face-down cards: tap one to choose it"></div>' +
    '<div class="stage" id="tarot-stage"></div>' +
    '<div class="results" id="tarot-results" aria-live="polite"></div>' +
    '<div class="reading-actions" id="tarot-actions" hidden>' +
    '<button type="button" class="btn btn-ghost" id="tarot-save">Save reading</button>' +
    '<button type="button" class="btn" id="tarot-share">Share as card</button></div>' +
    '</div>' +
    '</section>' +
    '<section class="saved" id="tarot-saved" aria-labelledby="saved-title" hidden><h2 id="saved-title">Saved readings</h2>' +
    '<ul class="saved-list" id="tarot-saved-list"></ul>' +
    '<p class="muted">Saved on this device only. Clearing your browser data removes them.</p></section>' +
    '<p class="reader-more"><a class="btn btn-ghost" href="/tarot/cards">Browse all 78 cards and their meanings</a></p>' +
    homeDrawSection(TAROT_LANG) +
    zenPill() +
    adBox() +
    '<script type="application/json" id="tarot-data">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';

  return layout({
    lang: TAROT_LANG,
    origin,
    path: '/tarot',
    title: 'Tarot Reader: Free Card Draw, Yes or No, Love and Career · Poojapathvala',
    description: 'Free online tarot reader. Draw a daily card, a three-card spread, a yes or no answer, or a love or career spread, with upright and reversed meanings.',
    body,
    showLangToggle: false,
    bodyClass: 'theme-zen',
    extraCss: ['/assets/tarot.css', '/home-card.css', '/zen-theme.css'],
    extraJs: ['/assets/tarot.js', '/home-card.js'],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Poojapathvala Tarot Reader',
      url: origin + '/tarot',
      applicationCategory: 'Entertainment',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  });
}

// The full library of cards, with a row of dark card tiles linking to each meaning page.
export function tarotCardsPage({ origin }) {
  const body =
    '<header class="page-head tarot-head"><p class="eyebrow">Tarot</p><h1>The 78 cards</h1>' +
    '<p class="lede">Upright and reversed meanings for every card in the Major and Minor Arcana, with love and career readings.</p>' +
    '<p class="reader-more"><a class="btn btn-ghost" href="/tarot">Back to the reader</a></p></header>' +
    '<section class="library" aria-label="All cards"><div class="deck-row">' + libraryDeck() + '</div></section>' +
    adBox();

  return layout({
    lang: TAROT_LANG,
    origin,
    path: '/tarot/cards',
    title: 'All 78 Tarot Cards: Meanings, Upright and Reversed · Poojapathvala',
    description: 'Meanings of all 78 tarot cards, upright and reversed, with love and career readings.',
    body,
    showLangToggle: false,
    extraCss: ['/assets/tarot.css'],
  });
}

export function tarotCardPage({ origin, card }) {
  const path = '/tarot/card/' + card.id;
  const related = CARDS.filter((other) => other.suit === card.suit && other.id !== card.id).slice(0, 4);
  const relatedList = related
    .map((other) => '<li><a href="/tarot/card/' + e(other.id) + '">' + e(other.name) + '</a></li>')
    .join('');
  const body =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/tarot">Tarot</a><span>/</span>' + e(card.name) + '</nav>' +
    '<article class="article tarot-card-page">' +
    '<header class="page-head"><p class="eyebrow">' + e(SUIT_LABELS[card.suit]) + '</p><h1>' + e(card.name) + ' meaning</h1>' +
    '<p class="lede">' + e(card.upright) + '</p></header>' +
    '<div class="card-pair">' +
    '<figure>' + cardHtml(card) + '<figcaption>Upright</figcaption></figure>' +
    '<figure>' + cardHtml(card, { reversed: true }) + '<figcaption>Reversed</figcaption></figure>' +
    '</div>' +
    '<section><h2>Upright</h2><p>' + e(card.upright) + '</p></section>' +
    '<section><h2>Reversed</h2><p>' + e(card.reversed) + '</p></section>' +
    '<section><h2>Love</h2><p><strong>Upright:</strong> ' + e(TOPICS[card.id].love[0]) + '</p><p><strong>Reversed:</strong> ' + e(TOPICS[card.id].love[1]) + '</p></section>' +
    '<section><h2>Career and money</h2><p><strong>Upright:</strong> ' + e(TOPICS[card.id].career[0]) + '</p><p><strong>Reversed:</strong> ' + e(TOPICS[card.id].career[1]) + '</p></section>' +
    (DEEP[card.id] ? '<p class="deep-links">Read more: <a href="/tarot/card/' + e(card.id) + '/love">' + e(card.name) + ' love reading</a> · <a href="/tarot/card/' + e(card.id) + '/career">' + e(card.name) + ' career reading</a></p>' : '') +
    '<p><a class="btn" href="/tarot">Draw your own cards</a></p>' +
    '</article>' +
    '<section class="related"><h2>More ' + e(SUIT_LABELS[card.suit]) + '</h2><ul class="card-links">' + relatedList + '</ul></section>';

  return layout({
    lang: TAROT_LANG,
    origin,
    path,
    title: card.name + ' Meaning: Upright and Reversed · Tarot · Poojapathvala',
    copy: CARD_COPY[card.id],
    copyHeading: 'The card in depth',
    description: card.name + ' tarot card. Upright: ' + card.upright + ' Reversed: ' + card.reversed,
    body,
    type: 'article',
    showLangToggle: false,
    extraCss: ['/assets/tarot.css'],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: card.name + ' tarot meaning',
        description: card.upright,
        mainEntityOfPage: origin + path,
      },
      faqPage([
        ['What does ' + card.name + ' mean upright?', card.upright],
        ['What does ' + card.name + ' mean reversed?', card.reversed],
        ['What does ' + card.name + ' mean in love?', 'Upright: ' + TOPICS[card.id].love[0] + ' Reversed: ' + TOPICS[card.id].love[1]],
        ['What does ' + card.name + ' mean for career and money?', 'Upright: ' + TOPICS[card.id].career[0] + ' Reversed: ' + TOPICS[card.id].career[1]],
      ]),
    ].filter(Boolean),
  });
}

// ---- Static pages: About, Contact, Privacy. Hindi and English from one source. ----
function infoPage({ lang, origin, path, title, lede, sections }) {
  const body =
    '<header class="page-head"><h1>' + e(loc(lang, title[0], title[1])) + '</h1>' +
    '<p class="lede">' + e(loc(lang, lede[0], lede[1])) + '</p></header>' +
    sections
      .map((s) => {
        const paras = (s.paras || []).map((p) => '<p>' + e(loc(lang, p[0], p[1])) + '</p>').join('');
        const items = s.items
          ? '<ul>' + s.items.map((i) => '<li>' + e(loc(lang, i[0], i[1])) + '</li>').join('') + '</ul>'
          : '';
        return '<section class="panel info-section"><h2>' + e(loc(lang, s.h[0], s.h[1])) + '</h2>' + paras + items + '</section>';
      })
      .join('');
  return layout({
    lang,
    origin,
    path,
    title: loc(lang, title[0], title[1]) + ' · ' + t(lang, 'brandName'),
    description: loc(lang, lede[0], lede[1]),
    body,
  });
}

export function aboutPage({ lang, origin }) {
  return infoPage({
    lang,
    origin,
    path: '/about',
    title: ['About us', 'हमारे बारे में'],
    lede: ['Poojapathvala is a free digital library of pooja texts, chalisas, aartis, stotras and mantras, written out in Hindi with an English toggle.', 'पूजापाठवाला पूजा-पाठ के ग्रंथों की एक मुफ़्त डिजिटल लाइब्रेरी है: चालीसा, आरती, स्तोत्र, मंत्र और पूजा-विधि, हिंदी में, अंग्रेज़ी अनुवाद के विकल्प के साथ।'],
    sections: [
      {
        h: [['What you will find', 'यहाँ क्या मिलेगा']],
        paras: [
          [
            'The texts are grouped by tradition (Hindu and Jain) and by kind: chalisa, aarti, stotra, mantra and pooja vidhi. Each text can be read, enlarged, printed or shared.',
            'पाठ परंपरा (हिंदू और जैन) और प्रकार (चालीसा, आरती, स्तोत्र, मंत्र और पूजा-विधि) के अनुसार सजाए गए हैं। हर पाठ पढ़ा, बड़ा करके देखा, छापा या साझा किया जा सकता है।',
          ],
          [
            'Texts are published as they come from their sources. Where a text has known variants or is still being completed, the page says so.',
            'पाठ उनके स्रोत के अनुसार प्रकाशित किए जाते हैं। जिस पाठ के कई रूप प्रचलित हैं या जो अभी पूरा हो रहा है, उस पर इसका उल्लेख होता है।',
          ],
        ],
      },
      {
        h: [['The tarot section', 'टैरो भाग']],
        paras: [
          [
            'The tarot reader is for reflection only. It is not a guide, just a sign from a deck of cards, and we take no responsibility for decisions made with it.',
            'टैरो भाग केवल चिंतन के लिए है। यह कोई मार्गदर्शन नहीं, बस ताश के पत्तों का एक संकेत है, और इससे लिए गए निर्णयों की ज़िम्मेदारी हम नहीं लेते।',
          ],
        ],
      },
      {
        h: [['How the site is supported', 'साइट कैसे चलती है']],
        paras: [
          [
            'The site shows small advertisements, provided by Google AdSense, and links to products on Amazon. When you buy through an Amazon link we may earn a small commission at no extra cost to you. Amazon is a participant in the Amazon Associates Programme.',
            'साइट पर Google AdSense के छोटे विज्ञापन दिखते हैं और Amazon के उत्पादों के लिंक हैं। Amazon के लिंक से खरीदारी होने पर हमें थोड़ा कमीशन मिल सकता है, आपको इसके लिए कोई अतिरिक्त शुल्क नहीं देना होता। हम Amazon Associates Programme में भागीदार हैं।',
          ],
        ],
      },
    ],
  });
}

export function contactPage({ lang, origin }) {
  return infoPage({
    lang,
    origin,
    path: '/contact',
    title: ['Contact us', 'संपर्क करें'],
    lede: ['Found a mistake, want a text added, or have a question? Use the feedback form.', 'कोई गलती मिली, कोई पाठ जोड़ने का अनुरोध है, या कोई प्रश्न है? फ़ीडबैक फ़ॉर्म का उपयोग करें।'],
    sections: [
      {
        h: [['How to reach us', 'हम तक कैसे पहुँचें']],
        paras: [
          [
            'Use the feedback form to send corrections, suggestions or requests for new texts. We read every message. If you want a reply, leave your email in the form.',
            'सुधार, सुझाव या नए पाठ के अनुरोध के लिए फ़ीडबैक फ़ॉर्म भरें। हर संदेश पढ़ा जाता है। उत्तर चाहिए तो फ़ॉर्म में अपना ईमेल लिखें।',
          ],
        ],
      },
      {
        h: [['Removing your details', 'अपनी जानकारी हटवाना']],
        paras: [
          [
            'To ask us to delete a feedback message that contains your details, send a note through the same form. See the privacy policy for what is stored.',
            'यदि आप अपना कोई फ़ीडबैक संदेश हटवाना चाहते हैं जिसमें आपकी जानकारी है, तो उसी फ़ॉर्म से अनुरोध भेजें। क्या संग्रहीत होता है, यह गोपनीयता नीति में है।',
          ],
        ],
      },
    ],
  });
}

export function privacyPage({ lang, origin }) {
  return infoPage({
    lang,
    origin,
    path: '/privacy',
    title: ['Privacy policy', 'गोपनीयता नीति'],
    lede: ['This page explains what Poojapathvala stores, what third parties receive, and how to ask us to remove your details.', 'यह पृष्ठ बताता है कि पूजापाठवाला क्या संग्रहीत करता है, कौन-सी तीसरी पार्टी क्या पाती है, और अपनी जानकारी हटवाने के लिए क्या करें।'],
    sections: [
      {
        h: [['What we store on our side', 'हमारी ओर से क्या संग्रहीत होता है']],
        items: [
          [
            'Feedback form: the name, email (optional), type and message you submit, so we can read and act on them. They are kept until we remove them.',
            'फ़ीडबैक फ़ॉर्म: आपके द्वारा भेजे गए नाम, ईमेल (वैकल्पिक), प्रकार और संदेश, ताकि हम उन्हें पढ़ और उन पर कार्रवाई कर सकें। हटाए जाने तक ये रखे जाते हैं।',
          ],
          [
            'Booking and provider forms: the name, phone or email, and the details you send through the Online Verified Consultations pages. We use them only to reply to your request, and they are kept until we remove them.',
            'बुकिंग और प्रदाता फ़ॉर्म: आपका नाम, फ़ोन या ईमेल, और ऑनलाइन सत्यापित परामर्श पृष्ठों पर भेजा गया विवरण। इनका उपयोग केवल आपके अनुरोध का उत्तर देने के लिए होता है, और हटाए जाने तक रखे जाते हैं।',
            'Language choice: a cookie named pp-lang remembers whether you chose Hindi or English. It holds no personal details.',
            'भाषा का चुनाव: pp-lang नाम की एक कुकी याद रखती है कि आपने हिंदी या अंग्रेज़ी चुनी है। इसमें कोई व्यक्तिगत जानकारी नहीं है।',
          ],
          [
            'Tarot streak: your daily tarot count is stored only in your browser (local storage). We cannot see it, and clearing your browser data removes it.',
            'टैरो लगातार दिन: आपके रोज़ाना टैरो की गिनती केवल आपके ब्राउज़र (लोकल स्टोरेज) में रहती है। हम इसे नहीं देखते, और ब्राउज़र का डेटा साफ़ करने पर यह हट जाती है।',
          ],
        ],
      },
      {
        h: [['Analytics and errors', 'विश्लेषण और त्रुटियाँ']],
        paras: [
          [
            'We use PostHog to see which pages are visited and how the site is used. PostHog may record your browser details, approximate location and page visits. Server errors are reported to PostHog so we can fix them.',
            'हम PostHog का उपयोग करते हैं ताकि देखा जा सके कि कौन-से पृष्ठ देखे जाते हैं और साइट कैसे इस्तेमाल होती है। PostHog आपके ब्राउज़र की जानकारी, अनुमानित स्थान और पृष्ठ-भ्रमण दर्ज कर सकता है। सर्वर की त्रुटियाँ PostHog को भेजी जाती हैं ताकि हम उन्हें ठीक कर सकें।',
          ],
          [
            'We also use Google Tag Manager to load our measurement tags. Tags can set cookies or send page-view data to Google services. We list each tag here when it is added, and you can block cookies in your browser settings.',
            'हम अपने मापन टैग लोड करने के लिए Google Tag Manager का उपयोग करते हैं। टैग कुकीज़ सेट कर सकते हैं या पेज-दृश्य की जानकारी Google सेवाओं को भेज सकते हैं। जब कोई टैग जोड़ा जाता है तो हम उसे यहाँ सूचीबद्ध करते हैं, और आप अपने ब्राउज़र की सेटिंग में कुकीज़ रोक सकते हैं।',
          ],
        ],
      },
      {
        h: [['Ads and affiliate links', 'विज्ञापन और एफ़िलिएट लिंक']],
        paras: [
          [
            'Google AdSense shows ads on text pages. Google and its partners may use cookies to show ads based on your past visits. You can control ad personalisation in your Google account settings, and learn more in Google’s ads privacy pages.',
            'Google AdSense पाठ-पृष्ठों पर विज्ञापन दिखाता है। Google और उसके साझेदार आपकी पिछली यात्राओं के आधार पर विज्ञापन दिखाने के लिए कुकीज़ का उपयोग कर सकते हैं। विज्ञापन-वैयक्तिकरण आपके Google खाते की सेटिंग में बदला जा सकता है।',
          ],
          [
            'Amazon links are sponsored. When you click one, Amazon may set its own cookies. We do not receive your personal details from Amazon.',
            'Amazon के लिंक प्रायोजित हैं। लिंक पर क्लिक करने पर Amazon अपनी कुकीज़ सेट कर सकता है। हमें Amazon से आपकी व्यक्तिगत जानकारी नहीं मिलती।',
          ],
        ],
      },
      {
        h: [['Hosting', 'होस्टिंग']],
        paras: [
          [
            'The site is hosted on Cloudflare, which handles the requests you make to load pages.',
            'साइट Cloudflare पर होस्ट है, जो पृष्ठ लोड करने के अनुरोधों को संभालता है।',
          ],
        ],
      },
      {
        h: [['Your choices', 'आपके विकल्प']],
        paras: [
          [
            'You can clear cookies and local storage in your browser at any time. To ask us to delete a feedback message, send a note through the feedback form. If the way we use data changes, we will update this page.',
            'आप अपने ब्राउज़र में कुकीज़ और लोकल स्टोरेज कभी भी साफ़ कर सकते हैं। फ़ीडबैक संदेश हटवाने के लिए फ़ीडबैक फ़ॉर्म से अनुरोध भेजें। डेटा के उपयोग का तरीका बदलने पर हम इस पृष्ठ को अपडेट करेंगे।',
          ],
        ],
      },
    ],
  });
}

// ---- Keyword landing pages: one per kind or deity. A page lists the published texts that match. ----
// A text matches when it has one of the tags, or one of the words appears in its English or Hindi title.
function matcher(tags, words) {
  return (doc) => {
    if ((doc.tags || []).some((tag) => tags.includes(tag))) return true;
    const en = (doc.title || '').toLowerCase();
    const hi = doc.hindiTitle || '';
    return words.some((w) => en.includes(w[0].toLowerCase()) || hi.includes(w[1]));
  };
}

const KIND_PAGES = {
  chalisa: {
    match: matcher(['chalisa'], [['chalisa', 'चालीसा']]),
    title: ['Chalisa Lyrics in Hindi', 'हिंदी में चालीसा'],
    lede: [
      'Read chalisa lyrics in Hindi: Hanuman, Shiv, Durga, Ganesh, Lakshmi, Shani and more.',
      'हिंदी में चालीसा पाठ पढ़ें: हनुमान, शिव, दुर्गा, गणेश, लक्ष्मी, शनि और अन्य।',
    ],
  },
  aarti: {
    match: matcher(['aarti'], [['aarti', 'आरती']]),
    title: ['Aarti Lyrics in Hindi', 'हिंदी में आरती'],
    lede: [
      'Read aarti lyrics in Hindi for daily pooja: Ganesh, Shiv, Durga, Hanuman, Lakshmi, Krishna, Ram and more.',
      'दैनिक पूजा के लिए हिंदी में आरती पढ़ें: गणेश, शिव, दुर्गा, हनुमान, लक्ष्मी, कृष्ण, राम और अन्य।',
    ],
  },
  stotra: {
    match: matcher(['stotra', 'stotram', 'stuti'], [['stotra', 'स्तोत्र'], ['stotram', 'स्तोत्रम']]),
    title: ['Stotra in Hindi', 'हिंदी में स्तोत्र'],
    lede: [
      'Read stotras in Hindi with the Sanskrit text: Bajrang Baan, Shiv Tandav, Aditya Hridaya, Bhaktamar and more.',
      'संस्कृत पाठ सहित हिंदी में स्तोत्र पढ़ें: बजरंग बाण, शिव तांडव, आदित्य हृदय, भक्तामर और अन्य।',
    ],
  },
  mantra: {
    match: matcher(['mantra'], [['mantra', 'मंत्र']]),
    title: ['Mantra Lyrics in Hindi', 'हिंदी में मंत्र'],
    lede: [
      'Read mantras with their Hindi text: Gayatri, Mahamrityunjaya and more.',
      'हिंदी पाठ सहित मंत्र पढ़ें: गायत्री, महामृत्युंजय और अन्य।',
    ],
  },
  puja: {
    match: matcher(['vidhi', 'samagri'], [['puja', 'पूजा'], ['vidhi', 'विधि'], ['pooja', 'पूजा']]),
    title: ['Puja Vidhi in Hindi', 'हिंदी में पूजा विधि'],
    lede: [
      'Puja vidhi in Hindi, step by step: daily puja, Ganesh, Lakshmi, Shiv, Durga and more.',
      'हिंदी में चरण-दर-चरण पूजा विधि: नित्य पूजा, गणेश, लक्ष्मी, शिव, दुर्गा और अन्य।',
    ],
  },
  hanuman: {
    match: matcher(['hanuman'], [['hanuman', 'हनुमान']]),
    title: ['Hanuman Chalisa, Aarti and Stotra in Hindi', 'हनुमान चालीसा, आरती और स्तोत्र'],
    lede: [
      'Hanuman chalisa, aarti, bajrang baan and more, in Hindi.',
      'हनुमान चालीसा, आरती, बजरंग बाण और अन्य, हिंदी में।',
    ],
  },
  shiv: {
    match: matcher(['shiv'], [['shiv', 'शिव']]),
    title: ['Shiv Chalisa, Aarti and Stotra in Hindi', 'शिव चालीसा, आरती और स्तोत्र'],
    lede: [
      'Shiv chalisa, shiv aarti, lingashtakam, shiv tandav and more, in Hindi.',
      'शिव चालीसा, शिव आरती, लिंगाष्टकम, शिव तांडव और अन्य, हिंदी में।',
    ],
  },
  durga: {
    match: matcher(['durga', 'devi'], [['durga', 'दुर्गा']]),
    title: ['Durga Chalisa, Aarti and Stotra in Hindi', 'दुर्गा चालीसा, आरती और स्तोत्र'],
    lede: [
      'Durga chalisa, durga aarti, durga stotram and more, in Hindi.',
      'दुर्गा चालीसा, दुर्गा आरती, दुर्गा स्तोत्रम और अन्य, हिंदी में।',
    ],
  },
  ganesh: {
    match: matcher([], [['ganesh', 'गणेश']]),
    title: ['Ganesh Chalisa, Aarti and Puja in Hindi', 'गणेश चालीसा, आरती और पूजा'],
    lede: [
      'Ganesh chalisa, ganesh aarti and ganesh puja vidhi, in Hindi.',
      'गणेश चालीसा, गणेश आरती और गणेश पूजा विधि, हिंदी में।',
    ],
  },
  lakshmi: {
    match: matcher(['lakshmi'], [['lakshmi', 'लक्ष्मी']]),
    title: ['Lakshmi Chalisa, Aarti and Puja in Hindi', 'लक्ष्मी चालीसा, आरती और पूजा'],
    lede: [
      'Lakshmi chalisa, lakshmi aarti and lakshmi puja vidhi, in Hindi.',
      'लक्ष्मी चालीसा, लक्ष्मी आरती और लक्ष्मी पूजा विधि, हिंदी में।',
    ],
  },
  mahavir: {
    match: matcher(['mahavir'], [['mahavir', 'महावीर']]),
    title: ['Mahavir Chalisa and Aarti in Hindi', 'महावीर चालीसा और आरती'],
    lede: [
      'Mahavir chalisa and mahavir swami aarti, in Hindi, for Jain worship.',
      'जैन पूजा के लिए महावीर चालीसा और महावीर स्वामी आरती, हिंदी में।',
    ],
  },
};

export const KIND_PAGE_KEYS = Object.keys(KIND_PAGES);

// Published texts that match a landing page. Pending texts are never listed.
export function kindItems(kind, topics) {
  const def = KIND_PAGES[kind];
  if (!def) return [];
  const items = [];
  for (const topic of topics) {
    for (const doc of topic.docs) {
      if (!isPending(doc) && def.match(doc)) items.push({ topic, doc });
    }
  }
  return items;
}

// Pages with at least one text; used by the sitemap and the homepage.
export function liveKindKeys(topics) {
  return KIND_PAGE_KEYS.filter((kind) => kindItems(kind, topics).length > 0);
}

export function kindLinks(lang, topics) {
  return liveKindKeys(topics)
    .map((kind) => '<a href="/' + kind + '">' + e(loc(lang, KIND_PAGES[kind].title[0], KIND_PAGES[kind].title[1])) + '</a>')
    .join(' · ');
}

export function kindPage({ lang, origin, kind, topics }) {
  const def = KIND_PAGES[kind];
  if (!def) return null;
  const items = kindItems(kind, topics);
  const name = loc(lang, def.title[0], def.title[1]);
  const lede = loc(lang, def.lede[0], def.lede[1]);
  const list = items.map(({ topic, doc }) => docItem(lang, topic, doc, docNote(lang, topic, doc))).join('');

  const body =
    '<nav class="crumbs" aria-label="' + e(t(lang, 'breadcrumb')) + '"><a href="/">' + e(t(lang, 'home')) + '</a><span>/</span>' +
    e(name) + '</nav>' +
    '<header class="page-head"><h1>' + e(name) + '</h1><p class="lede">' + e(lede) + '</p></header>' +
    '<ol class="doc-list">' + (list || '<li class="empty">' + e(t(lang, 'noTexts')) + '</li>') + '</ol>';

  return layout({
    lang,
    origin,
    path: '/' + kind,
    title: name + ' · ' + t(lang, 'brandName'),
    description: lede,
    body,
    noindex: items.length === 0,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: def.title[0],
        description: def.lede[0],
        url: origin + '/' + kind,
        itemListElement: items.map(({ topic, doc }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: origin + '/t/' + topic.slug + '/' + doc.slug,
          name: doc.title,
        })),
      },
      breadcrumbs(origin, [
        { name: 'Home', path: '/' },
        { name: def.title[0], path: '/' + kind },
      ]),
    ],
  });
}

// Longer love and career pages for the cards in DEEP.
export function tarotTopicPage({ origin, card, topic }) {
  const deep = DEEP[card.id] && DEEP[card.id][topic];
  if (!deep) return null;
  const label = topic === 'love' ? 'in love' : 'for career and money';
  const name = card.name + ' ' + (topic === 'love' ? 'love meaning' : 'career meaning');
  const path = '/tarot/card/' + card.id + '/' + topic;
  const body =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/tarot">Tarot</a><span>/</span>' +
    '<a href="/tarot/card/' + e(card.id) + '">' + e(card.name) + '</a><span>/</span>' + (topic === 'love' ? 'Love' : 'Career') + '</nav>' +
    '<article class="article tarot-card-page">' +
    '<header class="page-head"><p class="eyebrow">' + e(SUIT_LABELS[card.suit]) + '</p><h1>' + e(card.name) + ' ' + e(label) + '</h1>' +
    '<p class="lede">' + e(card.name) + ' ' + e(label) + ': upright and reversed readings.</p></header>' +
    '<section><h2>Upright</h2>' + deep.upright.map((p) => '<p>' + e(p) + '</p>').join('') + '</section>' +
    '<section><h2>Reversed</h2>' + deep.reversed.map((p) => '<p>' + e(p) + '</p>').join('') + '</section>' +
    '<p><a class="btn btn-ghost" href="/tarot/card/' + e(card.id) + '">Back to ' + e(card.name) + '</a> <a class="btn" href="/tarot">Draw your own cards</a></p>' +
    '</article>';
  return layout({
    lang: TAROT_LANG,
    origin,
    path,
    title: name + ': Upright and Reversed · Tarot · Poojapathvala',
    description: card.name + ' ' + label + '. ' + deep.upright[0].slice(0, 140),
    body,
    type: 'article',
    showLangToggle: false,
    extraCss: ['/assets/tarot.css'],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: name,
      description: deep.upright[0],
      mainEntityOfPage: origin + path,
    },
  });
}

export const DEEP_TOPIC_PATHS = Object.keys(DEEP).flatMap((id) => Object.keys(DEEP[id]).map((topic) => '/tarot/card/' + id + '/' + topic));

// Mantra counter: a 108-bead mala and timed chant mode. Logic lives in /mantra-counter.js.
export function mantraCounterPage({ origin, topics }) {
  const list = [];
  for (const topic of topics) {
    for (const doc of topic.docs) {
      if (isPending(doc) || !doc.tags) continue;
      if (doc.tags.includes('mantra') || doc.tags.includes('navkar')) list.push({ title: doc.title, body: doc.body || '' });
    }
  }
  const options = list.map((item, i) => '<option value="' + i + '">' + e(item.title) + '</option>').join('');
  const data = JSON.stringify(list).replace(/</g, '\\u003c');
  const items = activeAffiliates('items');
  const body =
    '<div class="mc-app" id="mc-app">' +
    '<header class="mc-hero"><p class="eyebrow">Japa · जप</p><h1>Mantra counter</h1>' +
    '<p class="lede">A 108-bead mala and a chanting timer. Your count stays on this device.</p></header>' +
    '<section id="mc-focus-band" class="mc-focus-band" aria-live="polite" hidden>' +
    '<p class="mc-focus-kicker">Now chanting</p>' +
    '<p id="mc-focus-text" class="mc-focus-text"></p>' +
    '<div class="mc-focus-meta"><span class="mc-focus-count"><strong id="mc-focus-count">0</strong> chants</span>' +
    '<span id="mc-focus-timer" class="mc-focus-timer">Timer paused</span>' +
    '<button id="mc-focus-end" class="mc-btn ghost" type="button">End session</button></div></section>' +
    '<div class="mc-layout">' +
    '<section class="mc-card mc-input" aria-labelledby="mc-h-mantra">' +
    '<div class="mc-card-head"><h2 id="mc-h-mantra">Your mantra</h2></div>' +
    '<div class="mc-tabs" role="tablist" aria-label="How to add your mantra">' +
    '<button type="button" role="tab" id="mc-tab-write" class="mc-tab" aria-controls="mc-panel-write" aria-selected="true" tabindex="0">Write your own</button>' +
    '<button type="button" role="tab" id="mc-tab-speak" class="mc-tab" aria-controls="mc-panel-speak" aria-selected="false" tabindex="-1">Speak your mantra</button>' +
    '</div>' +
    '<div id="mc-panel-write" class="mc-panel" role="tabpanel" aria-labelledby="mc-tab-write">' +
    '<div class="mc-field"><label for="mc-select">Choose from the library</label><select id="mc-select"><option value="">Write your own</option>' + options + '</select></div>' +
    '<div class="mc-field"><label for="mc-text">Mantra text</label><textarea id="mc-text" rows="4" placeholder="Type or paste a mantra"></textarea></div>' +
    '<div id="mc-shimmer" class="mc-shimmer mc-empty" aria-live="polite"></div>' +
    '<div class="mc-settings">' +
    '<div class="mc-field"><label for="mc-secs">Seconds per chant</label><input type="number" id="mc-secs" min="1" max="120" value="6"></div>' +
    '<div class="mc-field"><label for="mc-total">Total chants</label><input type="number" id="mc-total" min="1" max="10000" value="108"></div>' +
    '<label class="mc-switch"><input type="checkbox" id="mc-sound" checked> Bell sound</label>' +
    '<button id="mc-test-chime" class="mc-btn ghost" type="button">Test chime</button>' +
    '</div></div>' +
    '<div id="mc-panel-speak" class="mc-panel" role="tabpanel" aria-labelledby="mc-tab-speak" hidden>' +
    '<p class="mc-note">Say the mantra once, or several times with a short pause between. The page counts the repeats and plays your first chant back that many times. Your audio stays on this device.</p>' +
    '<div class="mc-settings">' +
    '<div class="mc-field"><label for="mc-mic">Microphone</label><select id="mc-mic"><option value="">Default microphone</option></select></div>' +
    '<div class="mc-field"><label for="mc-heard">Chants to play</label><input type="number" id="mc-heard" min="1" max="1000" value="1"></div>' +
    '</div>' +
    '<div class="mc-actions"><button id="mc-rec" class="mc-btn" type="button" aria-pressed="false">Start recording</button>' +
    '<button id="mc-play" class="mc-btn ghost" type="button" aria-pressed="false" disabled>Play chants</button></div>' +
    '<p id="mc-rec-state" class="mc-timer-state" aria-live="polite">Not recording</p>' +
    '<p id="mc-speak-msg" class="mc-msg" aria-live="polite"></p>' +
    '</div>' +
    '</section>' +
    '<section class="mc-card mc-counter" aria-labelledby="mc-h-counter">' +
    '<div class="mc-card-head"><h2 id="mc-h-counter">Counter</h2><div id="mc-clock" class="mc-clock" aria-label="Current time">--:--:--</div></div>' +
    '<div class="mc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="mc-track"/><circle id="mc-ring" cx="60" cy="60" r="54" class="mc-bar"/></svg>' +
    '<button id="mc-bead" type="button" class="mc-bead" aria-label="Count one chant"><span id="mc-count">0</span><small id="mc-of">chants</small></button></div>' +
    '<p id="mc-timer-state" class="mc-timer-state" aria-live="polite">Timer paused</p>' +
    '<p id="mc-msg" class="mc-msg" aria-live="polite"></p>' +
    '<div class="mc-actions">' +
    '<button id="mc-auto" class="mc-btn" type="button" aria-pressed="false">Start timer</button>' +
    '<button id="mc-reset" class="mc-btn ghost" type="button">Reset</button>' +
    '<button id="mc-focus-btn" class="mc-btn ghost" type="button" aria-pressed="false">Focus mode</button>' +
    '</div>' +
    '<div class="mc-beadwrap"><div id="mc-beads" class="mc-beadring" aria-hidden="true"></div></div>' +
    '<div class="mc-segment" role="group" aria-label="Beads per ring">' +
    '<button type="button" class="mc-seg" data-ring="27" aria-pressed="false">27</button>' +
    '<button type="button" class="mc-seg" data-ring="54" aria-pressed="false">54</button>' +
    '<button type="button" class="mc-seg" data-ring="108" aria-pressed="true">108</button></div>' +
    '<p id="mc-malas" class="mc-malas">Your first mala starts here</p>' +
    '</section>' +
    '<section class="mc-card mc-stats" aria-labelledby="mc-h-stats"><div class="mc-card-head"><h2 id="mc-h-stats">Your japa</h2></div>' +
    '<div class="mc-stat-row"><div class="mc-stat"><strong id="mc-today">0</strong><span>Today</span></div>' +
    '<div class="mc-stat"><strong id="mc-streak">0</strong><span>Day streak</span></div></div>' +
    '<div id="mc-week" class="mc-week" aria-label="Japa count for the last 7 days"></div>' +
    '<button id="mc-card" class="mc-btn ghost mc-card-btn" type="button">Save practice card (PNG)</button></section>' +
    '<section class="mc-card mc-keys" aria-labelledby="mc-h-keys"><div class="mc-card-head"><h2 id="mc-h-keys">Keyboard</h2></div>' +
    '<dl class="mc-keylist"><dt><kbd>Space</kbd></dt><dd>Count one chant</dd>' +
    '<dt><kbd>T</kbd></dt><dd>Start or pause the timer</dd>' +
    '<dt><kbd>R</kbd></dt><dd>Reset the counter</dd>' +
    '<dt><kbd>F</kbd></dt><dd>Focus mode, only the counter</dd>' +
    '<dt><kbd>Esc</kbd></dt><dd>Leave focus mode</dd></dl>' +
    '<p class="mc-note">On phones, the bead gives a short vibration.</p></section>' +
    '</div>' +
    '<section class="mc-faq" aria-labelledby="mc-faq-title"><h2 id="mc-faq-title">About the mantra counter</h2>' +
    '<details><summary>Why are there 108 beads?</summary><p>Many traditions use 108 beads. Explanations differ: some link the number to the 27 nakshatras multiplied by four, and others to counts of names or qualities. The extra bead, the Meru, marks the end of each round.</p></details>' +
    '<details><summary>How do I count?</summary><p>Tap the ring or press Space to count one chant. Choose 27, 54 or 108 beads. Set total chants to stop at a target, or start the timer to count one chant every few seconds.</p></details>' +
    '<details><summary>Is my count stored anywhere?</summary><p>No. Counts and streaks are kept in your browser only. Nothing is uploaded or shared.</p></details>' +
    '<p class="mc-links-line"><a href="/mantra-counter?mantra=navkar&beads=108">Chant the Navkar Mantra, 108 times</a></p></section>' +
    '<div class="mc-extras">' + zenPill() + geetaPill() + '</div>' +
    (items.length ? shopBox('Japa and puja essentials', items) : '') +
    '<script type="application/json" id="mc-data">' + data + '</script>' +
    '</div>';
  return layout({
    lang: 'en',
    origin,
    path: '/mantra-counter',
    title: 'Online Mantra Counter and 108 Bead Japa Mala · Poojapathvala',
    description: 'Free online japa counter with a 108-bead mala, a chanting timer and focus mode. Choose a mantra from the library or type your own.',
    body,
    showLangToggle: false,
    extraCss: ['/mantra-counter.css'],
    extraJs: ['/mantra-counter.js'],
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Poojapathvala Mantra Counter', url: origin + '/mantra-counter', applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description: 'A 108-bead japa mala counter with a chanting timer, a mantra library and a private daily streak.' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
        { '@type': 'Question', name: 'Why are there 108 beads?', acceptedAnswer: { '@type': 'Answer', text: 'Many traditions use 108 beads. Explanations differ: some link the number to the 27 nakshatras multiplied by four, and others to counts of names or qualities. The extra bead, the Meru, marks the end of each round.' } },
        { '@type': 'Question', name: 'How do I count?', acceptedAnswer: { '@type': 'Answer', text: 'Tap the ring or press Space to count one chant. Choose 27, 54 or 108 beads. Set total chants to stop at a target, or start the timer to count one chant every few seconds.' } },
        { '@type': 'Question', name: 'Is my count stored anywhere?', acceptedAnswer: { '@type': 'Answer', text: 'No. Counts and streaks are kept in your browser only. Nothing is uploaded or shared.' } },
      ] },
    ],
  });
}

// Burn your worry: a ritual page. The text is never stored or sent. Logic lives in /ritual.js.
// The reflections below are original, paraphrased in the Stoic spirit; the Gita line is BG 2.47.
const RITUAL_REFLECTIONS = [
  { text: 'You cannot control every event. You can choose how you respond to it.', source: 'Stoic reflection' },
  { text: 'Think about what you can act on today. Let the rest wait its turn.', source: 'Stoic reflection' },
  { text: 'Most of what we fear has not happened yet. Come back to this moment.', source: 'Stoic reflection' },
  { text: 'A thought is not a fact. Notice it, then let it pass like smoke.', source: 'Stoic reflection' },
  { text: 'Ask yourself whether this will matter in a year. If not, set it down.', source: 'Stoic reflection' },
  { text: 'Do the next right thing. Then do the one after that.', source: 'Stoic reflection' },
  { text: 'Breathe in, and name one thing you can do. Breathe out, and release the rest.', source: 'Ritual reflection' },
  { text: 'Regret is a memory with a verdict attached. Learn from the memory, and let go of the verdict.', source: 'Ritual reflection' },
  { text: 'What is needed now is calm attention, not a perfect answer.', source: 'Ritual reflection' },
  { text: 'You have got through every hard day so far. This one can be carried too.', source: 'Ritual reflection' },
  { text: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन॥', source: 'Bhagavad Gita 2.47: You have a right to your action, never to its fruits.' },
];

export function ritualPage({ origin, lang = 'en' }) {
  const data = JSON.stringify(RITUAL_REFLECTIONS).replace(/</g, '\\u003c');
  const body =
    '<div class="rt-app">' +
    '<header class="page-head"><p class="eyebrow">Ritual</p><h1>Burn your worry</h1>' +
    '<p class="lede">Write what is on your mind, then hold the flame until the card burns. Your words are never stored or sent.</p></header>' +
    '<div class="rt-stage">' +
    '<div class="rt-card" id="rt-card"><label class="sr-only" for="rt-text">What is weighing on you</label>' +
    '<textarea id="rt-text" maxlength="600" placeholder="Write the worry, the loop or the regret here…"></textarea></div>' +
    '<canvas id="rt-fire" aria-hidden="true"></canvas></div>' +
    '<div class="rt-actions"><button id="rt-burn" class="rt-flame" type="button" aria-describedby="rt-status">Hold to burn</button>' +
    '<button id="rt-reset" class="rt-reset" type="button" hidden>Write again</button></div>' +
    '<p id="rt-status" class="rt-status" aria-live="polite">Write what is on your mind.</p>' +
    '<section id="rt-reveal" class="rt-reveal" hidden><p id="rt-quote" class="rt-quote"></p><p id="rt-source" class="rt-source"></p>' +
    '<p><a class="tarot-cta" href="/tarot">Draw a tarot card</a></p></section>' +
    homeDrawSection(lang, true) +
    '<p class="rt-note">Privacy: the text stays in this browser tab. It is not stored, not sent, and is cleared when the card burns. Hold space or enter on the keyboard to burn.</p>' +
    '<script type="application/json" id="rt-data">' + data + '</script>' +
    '</div>';
  return layout({
    lang: 'en',
    origin,
    path: '/ritual/release',
    title: 'Burn Your Worry: A Private Release Ritual · Poojapathvala',
    description: 'Write a worry, then hold the flame to burn it away. Nothing you write is stored or sent. A short reflection follows.',
    body,
    showLangToggle: false,
    extraCss: ['/ritual.css', '/home-card.css'],
    extraJs: ['/ritual.js', '/home-card.js'],
  });
}

// The Zen Space: a standalone page. Logic lives in /zen.js; styles in /zen.css.
export function zenPage({ origin }) {
  const title = 'Zen Journey: 3-Minute Guided Release, Breathe and Let Go · Poojapathvala';
  const description = 'A free 3-minute guided Zen journey: release a thought into stardust, follow the breathing light, then draw in sand and watch it fade. Calm, private and nothing is stored.';
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + e(title) + '</title>\n' +
    '<meta name="description" content="' + e(description) + '">\n' +
    '<link rel="canonical" href="' + e(origin + '/zen') + '">\n' +
    '<meta name="robots" content="index, follow">\n<meta name="theme-color" content="#07081a">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Poojapathvala">\n' +
    '<meta property="og:title" content="' + e(title) + '">\n<meta property="og:description" content="' + e(description) + '">\n' +
    '<meta property="og:url" content="' + e(origin + '/zen') + '">\n<meta property="og:image" content="' + e(origin + '/og.png') + '">\n' +
    '<link rel="stylesheet" href="/zen.css?v=' + ASSET_VERSION + '">\n</head>\n<body data-scene="intro">\n' +
    '<canvas id="zen-canvas" aria-hidden="true"></canvas>\n' +
    '<header class="zen-top"><div class="zen-top-inner"><a class="zen-brand" href="/"><img src="/mark-96.png" width="96" height="96" alt="">Poojapathvala</a>' +
    '<nav class="zen-nav" aria-label="Tools">' + navLinks('en', '/zen') + '</nav>' +
    '<details class="zen-menu"><summary>Menu</summary><nav class="zen-menu-list" aria-label="Tools">' + navLinks('en', '/zen') + '</nav></details></div></header>\n' +

    '<div class="zen-progress" id="zen-progress" hidden>' +
    '<ol class="zen-steps-bar"><li>Release</li><li>Breathe</li><li>Let go</li></ol>' +
    '<div class="zen-clock-track" aria-hidden="true"><div class="zen-clock-bar" id="zen-clock-bar"></div></div>' +
    '<p class="zen-clock" id="zen-clock" aria-live="off">1:00</p></div>\n' +

    '<main class="zen-main">' +
    '<section class="zen-card zen-intro" id="zen-intro" aria-labelledby="zen-intro-title">' +
    '<p class="zen-eyebrow">A 3-minute guided journey</p>' +
    '<h1 id="zen-intro-title">Release, breathe and let go</h1>' +
    '<p class="zen-lede">Three steps of one minute each. Each step leads into the next, and you can use sound or go in silence.</p>' +
    '<ol class="zen-journey-list">' +
    '<li><strong>1 · Release · 60 seconds</strong><span>Write down one thought you are carrying. It turns to stardust and drifts away.</span></li>' +
    '<li><strong>2 · Breathe · 60 seconds</strong><span>Follow the breathing light. Breathe in as it rises, and out as it falls.</span></li>' +
    '<li><strong>3 · Let go · 60 seconds</strong><span>Draw in the sand, then watch it fade. Nothing you draw is kept.</span></li>' +
    '</ol>' +
    '<div class="zen-actions"><button type="button" class="zen-primary" id="zen-begin-journey">Begin the journey</button>' +
    '<button type="button" class="zen-ghost" id="zen-free-open">Free play instead</button></div>' +
    '<p class="zen-note">Nothing is stored or sent. Sound and the microphone are optional.</p>' +
    '</section>' +

    '<section class="zen-card zen-phase zen-phase-top" id="zen-phase-release" hidden aria-labelledby="zen-h-release">' +
    '<p class="zen-eyebrow">Step 1 of 3 · Release</p>' +
    '<h1 id="zen-h-release">Write one thought you are carrying</h1>' +
    '<p class="zen-lede">Keep it short. When you release it, it is written on a paper card and burns, and the ash drifts away. You do not have to explain it.</p>' +
    '<div class="zen-prompts" role="group" aria-label="Optional prompts">' +
    '<span class="zen-prompts-label">Optional prompts</span>' +
    '<button type="button" class="zen-chip" data-prompt="cannot" aria-pressed="false">Something I cannot control</button>' +
    '<button type="button" class="zen-chip" data-prompt="regret" aria-pressed="false">Something I regret</button>' +
    '<button type="button" class="zen-chip" data-prompt="accept" aria-pressed="false">Something I need to accept</button>' +
    '</div>' +
    '<p class="zen-prompt-line" id="zen-prompt-line" aria-live="polite"></p>' +
    '<label class="sr-only" for="zen-thought">A thought or burden to release</label>' +
    '<input id="zen-thought" type="text" autocomplete="off" maxlength="120" placeholder="e.g. overthinking the future">' +
    '<div class="zen-actions"><button type="button" class="zen-primary" id="zen-release-btn">Release it</button>' +
    '<button type="button" class="zen-next" id="zen-next-release">Continue to breathing →</button></div>' +
    '<p class="zen-status" id="zen-release-msg" aria-live="polite"></p>' +
    '</section>' +

    '<section class="zen-card zen-phase zen-phase-top" id="zen-phase-breathe" hidden aria-labelledby="zen-h-breathe">' +
    '<p class="zen-eyebrow">Step 2 of 3 · Breathe</p>' +
    '<h1 id="zen-h-breathe">Follow the breathing light</h1>' +
    '<p class="zen-lede">Breathe in as the light rises, and out as it falls. Let the breath be easy and unforced.</p>' +
    '<div class="zen-actions"><button type="button" class="zen-next" id="zen-next-breathe">Continue to letting go →</button></div>' +
    '</section>' +

    '<section class="zen-card zen-phase zen-phase-top" id="zen-phase-letgo" hidden aria-labelledby="zen-h-letgo">' +
    '<p class="zen-eyebrow">Step 3 of 3 · Let go</p>' +
    '<h1 id="zen-h-letgo">Draw in the sand, then watch it fade</h1>' +
    '<p class="zen-lede">Move slowly. Everything you draw fades, as everything does.</p>' +
    '<div class="zen-actions">' +
    '<button type="button" data-action="undo" disabled>Undo</button>' +
    '<button type="button" data-action="clear" disabled>Clear</button>' +
    '<button type="button" data-action="sweep">Sweep to night sky</button>' +
    '<button type="button" class="zen-primary" id="zen-finish">Finish early</button></div>' +
    '</section>' +

    '<section class="zen-card zen-intro" id="zen-phase-done" hidden aria-labelledby="zen-h-done">' +
    '<p class="zen-eyebrow">Journey complete</p>' +
    '<h1 id="zen-h-done">Notice how you feel now</h1>' +
    '<p class="zen-lede">The thought has been released, the breath has slowed, and the sand has let go. Carry a little of this stillness with you.</p>' +
    '<div class="zen-actions"><button type="button" class="zen-primary" id="zen-again">Start again</button>' +
    '<button type="button" data-action="save">Save image</button>' +
    '<button type="button" class="zen-ghost" id="zen-free-open2">Free play</button></div>' +
    '</section>' +
    '</main>\n' +

    '<div class="zen-breathrow" id="zen-breathrow" hidden>' +
    '<p id="zen-in" class="zen-breath on">Breathe in · 5 seconds</p><p id="zen-out" class="zen-breath">Breathe out · 5 seconds</p></div>\n' +

    '<div class="zen-preset" id="zen-preset" hidden><p id="zen-preset-msg"></p><button type="button" id="zen-begin">Begin with sound</button></div>\n' +

    '<div class="zen-veil" id="zen-veil" aria-live="polite"><p id="zen-veil-text"></p></div>\n' +

    '<footer class="zen-dock" id="zen-dock" hidden aria-label="Free play">' +
    '<div class="zen-dock-head"><p class="zen-dock-title">Free play</p><button type="button" id="zen-free-close">Back to the journey</button></div>' +
    '<section class="zen-panel" id="zen-panel-draw" aria-labelledby="zen-h-draw"><h2 id="zen-h-draw">Draw</h2><div class="zen-row">' +
    '<button type="button" data-brush="sand" aria-pressed="true">Gold sand</button>' +
    '<button type="button" data-brush="silk" aria-pressed="false">Silk flow</button></div>' +
    '<div class="zen-row"><button type="button" data-action="undo" disabled>Undo</button><button type="button" data-action="clear" disabled>Clear</button>' +
    '<button type="button" data-action="sweep">Sweep to night sky</button>' +
    '<button type="button" data-action="save">Save image</button></div>' +
    '<p class="zen-note">Everything you draw fades. That is the point.</p></section>' +
    '<section class="zen-panel" id="zen-panel-candle" aria-labelledby="zen-h-candle"><h2 id="zen-h-candle">Candle</h2><div class="zen-row">' +
    '<button type="button" id="zen-candle" aria-pressed="false">Light a candle</button>' +
    '<button type="button" id="zen-mic" aria-pressed="false" hidden>Blow with microphone</button></div>' +
    '<label class="zen-check"><input type="checkbox" id="zen-mic-opt"> Use the microphone to blow out the candle (optional)</label>' +
    '<p class="zen-note" id="zen-mic-status" aria-live="polite">Tap Light a candle to begin.</p></section>' +
    '<section class="zen-panel" id="zen-panel-breathe" aria-labelledby="zen-h-breathe2"><h2 id="zen-h-breathe2">Breathing sound</h2><div class="zen-row">' +
    '<button type="button" id="zen-bilateral" aria-pressed="false">Off</button></div>' +
    '<label class="zen-slider"><span>Level</span><input type="range" id="zen-bilateral-level" min="0" max="100" value="60" aria-label="Breathing sound level"></label>' +
    '<p class="zen-note">Headphones give the full effect. The sound moves left and right with the light.</p></section>' +
    '<section class="zen-panel zen-mixer" id="zen-panel-sound" aria-labelledby="zen-h-sound"><h2 id="zen-h-sound">Sound mixer</h2>' +
    '<div class="zen-row"><button type="button" id="zen-mute" aria-pressed="false">Mute all</button>' +
    '<button type="button" id="zen-bowl">Strike singing bowl</button></div>' +
    '<label class="zen-slider"><span>Master</span><input type="range" id="zen-master" min="0" max="100" value="100" aria-label="Master volume"></label>' +
    '<label class="zen-slider"><span>Rain</span><input type="range" id="zen-rain" min="0" max="100" value="0" aria-label="Rain volume"></label>' +
    '<label class="zen-slider"><span>River</span><input type="range" id="zen-river" min="0" max="100" value="0" aria-label="River volume"></label>' +
    '<label class="zen-slider"><span>Tanpura</span><input type="range" id="zen-drone" min="0" max="100" value="0" aria-label="Tanpura drone volume"></label></section>' +
    '</footer>\n' +
    '<script src="/zen.js?v=' + ASSET_VERSION + '" defer></script>\n</body>\n</html>\n';
}

// A quiet link to the Zen Space, placed inside the page body.
export function zenPill() {
  return '<p class="zen-pill-wrap"><a class="zen-pill" href="/zen">Overwhelmed? Take 60 seconds in the Zen Space →</a></p>';
}

// ---- /moon: today's moon, and the moon on a birth date ----
const MOON_PHASE_HELP = [
  ['New Moon', 'The moon is between us and the sun. Dark sky, a time many people use to set intentions.'],
  ['Waxing Crescent', 'A thin light appears on the right. Good for beginnings and small steps.'],
  ['First Quarter', 'Half of the moon is lit. A time for decisions and action.'],
  ['Waxing Gibbous', 'More than half is lit and growing. A time for refining and preparing.'],
  ['Full Moon', 'The whole face is lit. Many people mark this time with gratitude and reflection.'],
  ['Waning Gibbous', 'Still bright, now shrinking. A time to share and give thanks.'],
  ['Last Quarter', 'Half is lit again. A time to let go of what no longer serves you.'],
  ['Waning Crescent', 'A thin sliver before the new moon. A quiet time for rest.'],
];

// A simple moon disc drawn in SVG: the lit part is bounded by a half circle and the terminator.
function moonSvg(illumination, waxing) {
  const k = Math.max(0, Math.min(1, illumination / 100));
  const R = 80, cx = 100, cy = 100;
  let lit;
  if (k >= 0.995) lit = '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#f6e7b8"/>';
  else if (k <= 0.005) lit = '';
  else {
    const rx = (R * Math.abs(1 - 2 * k)).toFixed(2);
    const gib = k > 0.5;
    let d;
    if (waxing) {
      // lit on the right: outer arc on the right, terminator back up the middle
      d = 'M' + cx + ',' + (cy - R) + ' A' + R + ',' + R + ' 0 0 1 ' + cx + ',' + (cy + R) +
        ' A' + rx + ',' + R + ' 0 0 ' + (gib ? 1 : 0) + ' ' + cx + ',' + (cy - R) + ' Z';
    } else {
      d = 'M' + cx + ',' + (cy - R) + ' A' + R + ',' + R + ' 0 0 0 ' + cx + ',' + (cy + R) +
        ' A' + rx + ',' + R + ' 0 0 ' + (gib ? 0 : 1) + ' ' + cx + ',' + (cy - R) + ' Z';
    }
    lit = '<path d="' + d + '" fill="#f6e7b8"/>';
  }
  return '<svg class="moon-disc" viewBox="0 0 200 200" role="img" aria-label="Moon, ' + illumination + ' percent lit" width="200" height="200">' +
    '<circle cx="100" cy="100" r="80" fill="#1d2038" stroke="#3a3f63" stroke-width="2"/>' + lit + '</svg>';
}

function moonDate(ms) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(ms));
}

export function moonPage({ origin, now, birth }) {
  const today = moonInfo(now);
  const nextFullMs = nextPhaseDates('Full Moon', now, 1)[0];
  const nextNewMs = nextPhaseDates('New Moon', now, 1)[0];
  const faq = [
    ['What is the moon phase today?', today.name + ', ' + today.illumination + '% lit, ' + today.age + ' days into the cycle.'],
    ['When is the next full moon?', 'The next full moon is expected on ' + moonDate(nextFullMs) + '.'],
    ['When is the next new moon?', 'The next new moon is expected on ' + moonDate(nextNewMs) + '.'],
    ['How is the birth moon phase calculated?', 'The page takes your birth date, counts the days since a known new moon, and places that age in one of the eight phases. It is approximate to about a day.'],
  ];
  let birthBlock = '';
  let birthFaq = null;
  if (birth) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
    const ms = m ? Date.UTC(+m[1], +m[2] - 1, +m[3], 12, 0) : NaN;
    if (!m || Number.isNaN(ms) || ms > now) {
      birthBlock = '<p class="moon-error" role="alert">Please enter a valid past date.</p>';
    } else {
      const b = moonInfo(ms);
      birthFaq = ['What was the moon phase on ' + moonDate(ms) + '?', b.name + ', ' + b.illumination + '% lit, ' + b.age + ' days into the cycle.'];
      birthBlock =
        '<section class="moon-card" aria-labelledby="moon-birth-title"><h2 id="moon-birth-title">The moon on ' + e(moonDate(ms)) + '</h2>' +
        '<div class="moon-row">' + moonSvg(b.illumination, b.waxing) +
        '<div><p class="moon-name">' + e(b.name) + '</p><p>' + b.illumination + '% lit · ' + b.age + ' days into the cycle</p></div></div>' +
        '<p class="moon-note">Phase only. Your moon sign (rashi) needs a full astronomy calculation, which this page does not do.</p></section>';
    }
  }
  const help = MOON_PHASE_HELP.map(([n, d]) => '<li><strong>' + e(n) + '</strong> — ' + e(d) + '</li>').join('');
  const body =
    '<header class="page-head"><p class="eyebrow">Moon</p><h1>Moon phase today</h1>' +
    '<p class="lede">The moon phase right now, the date of the next full moon, and the moon on any birth date.</p></header>' +
    '<section class="moon-card moon-today" aria-labelledby="moon-today-title"><h2 id="moon-today-title">Today</h2>' +
    '<div class="moon-row">' + moonSvg(today.illumination, today.waxing) +
    '<div><p class="moon-name">' + e(today.name) + '</p><p>' + today.illumination + '% lit · ' + today.age + ' days into the cycle</p>' +
    '<p>Next full moon: <strong>' + e(moonDate(today.nextFullMs)) + '</strong></p></div></div>' +
    '<p class="moon-note">Calculated from the average lunar cycle. It can differ from the exact moment by about a day.</p></section>' +
    '<section class="moon-card" aria-labelledby="moon-birth-form-title"><h2 id="moon-birth-form-title">Find the moon on your birth date</h2>' +
    '<form method="get" action="/moon" class="moon-form"><label for="moon-birth">Birth date</label>' +
    '<input id="moon-birth" name="birth" type="date" required value="' + e(birth || '') + '" max="' + e(new Date(now).toISOString().slice(0, 10)) + '">' +
    '<button type="submit" class="moon-btn">Show my birth moon</button></form></section>' +
    birthBlock +
    '<section class="moon-card moon-faq" aria-labelledby="moon-faq-title"><h2 id="moon-faq-title">Moon questions</h2>' +
    [...faq, ...(birthFaq ? [birthFaq] : [])].map(([q, a]) => '<details><summary>' + e(q) + '</summary><p>' + e(a) + '</p></details>').join('') + '</section>' +
    '<section class="moon-card" aria-labelledby="moon-phases-title"><h2 id="moon-phases-title">The eight phases</h2><ul class="moon-list">' + help + '</ul></section>' +
    '<p class="moon-links"><a href="/sleep">Wind down for sleep</a> · <a href="/zen">The Zen Space</a> · <a href="/">Poojapathvala</a></p>';
  return layout({
    lang: 'en',
    origin,
    path: '/moon',
    title: 'Moon Phase Today and Birth Moon Calculator · Poojapathvala',
    description: 'Today\'s moon phase, illumination and the next full moon, plus the moon phase on any birth date. Calculated from the average lunar cycle.',
    body,
    showLangToggle: false,
    extraCss: ['/moon.css'],
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Poojapathvala Moon Phase and Birth Moon Calculator', url: origin + '/moon', applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description: 'Today\u2019s moon phase and illumination, the next full and new moon, and the moon phase on any birth date.' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [...faq, ...(birthFaq ? [birthFaq] : [])].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });
}

// ---- /sleep: a bedtime wind-down with a breathing guide, a timer and a checklist ----
export function sleepPage({ origin }) {
  const body =
    '<header class="page-head"><p class="eyebrow">Sleep</p><h1>Bedtime wind-down</h1>' +
    '<p class="lede">Slow your breath, lower the lights, and let the timer bring you to rest.</p></header>' +
    '<section class="sleep-card" aria-labelledby="sleep-breath-title"><h2 id="sleep-breath-title">Breathe with the circle</h2>' +
    '<div class="sleep-stage"><div class="sleep-circle" id="sleep-circle" aria-hidden="true"></div></div>' +
    '<p class="sleep-cue" id="sleep-cue" aria-live="polite">Breathe in for 4</p>' +
    '<div class="sleep-row"><button type="button" class="sleep-btn" id="sleep-breath-btn" aria-pressed="false">Start breathing</button></div>' +
    '<p class="sleep-note">4 counts in, 7 held, 8 out. Repeat as long as you like.</p></section>' +
    '<section class="sleep-card" aria-labelledby="sleep-timer-title"><h2 id="sleep-timer-title">Wind-down timer</h2>' +
    '<div class="sleep-row" role="group" aria-label="Choose minutes">' +
    '<button type="button" class="sleep-btn" data-min="10" aria-pressed="false">10 min</button>' +
    '<button type="button" class="sleep-btn" data-min="20" aria-pressed="true">20 min</button>' +
    '<button type="button" class="sleep-btn" data-min="30" aria-pressed="false">30 min</button></div>' +
    '<p class="sleep-clock" id="sleep-clock" aria-live="polite">20:00</p>' +
    '<div class="sleep-row"><button type="button" class="sleep-btn sleep-primary" id="sleep-timer-btn">Start timer</button></div>' +
    '<label class="sleep-slider"><span>Night sounds</span><select id="sleep-sound" class="sleep-select" aria-label="Night sound">' +
    '<option value="none">None</option><option value="rain">Soft rain</option><option value="river">River</option></select></label>' +
    '<p class="sleep-note">The sound fades out over the last minute of the timer.</p></section>' +
    '<section class="sleep-card" aria-labelledby="sleep-list-title"><h2 id="sleep-list-title">Before you sleep</h2>' +
    '<ul class="sleep-check">' +
    ['Put the phone face down or across the room', 'Dim the lights', 'Drink a glass of water', 'Write down tomorrow\'s first task', 'Set the room a little cooler'].map((item, i) =>
      '<li><label><input type="checkbox" data-check="' + i + '"> ' + e(item) + '</label></li>').join('') +
    '</ul><p class="sleep-note">Your ticks stay on this device.</p></section>' +
    '<p class="sleep-links"><a href="/moon">See tonight\'s moon</a> · <a href="/zen">The Zen Space</a></p>';
  return layout({
    lang: 'en',
    origin,
    path: '/sleep',
    title: 'Bedtime Wind-Down: Breathing, Timer and Night Sounds · Poojapathvala',
    description: 'A calm bedtime wind-down with a 4-7-8 breathing guide, a sleep timer, soft night sounds and a before-sleep checklist. Free, nothing is stored.',
    body,
    showLangToggle: false,
    extraCss: ['/sleep.css'],
    extraJs: ['/sleep.js'],
  });
}

// ---- Geeta Says ||: the tool, and one page per emotion ----
function verseData() {
  return JSON.stringify(GITA_VERSES.map((v) => ({
    id: v.id, keywords: v.keywords, ref: v.ref, sanskrit: v.sanskrit, translit: v.translit,
    meaning: v.meaning, reflection: v.reflection, mantraLine: v.mantraLine, microAction: v.microAction,
  }))).replace(/</g, '\\u003c');
}

// Share bar: WhatsApp, X, copy link and the phone's own share sheet. The text is the quote and the link.
function shareBar(url, text) {
  const msg = encodeURIComponent(text + ' ' + url);
  return '<div class="gs-share" id="gs-share" data-url="' + e(url) + '" data-text="' + e(text) + '">' +
    '<span class="gs-share-label">Share this card</span>' +
    '<a class="gs-share-btn" id="gs-share-wa" href="https://wa.me/?text=' + msg + '" target="_blank" rel="noopener">WhatsApp</a>' +
    '<a class="gs-share-btn" id="gs-share-x" href="https://x.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">X</a>' +
    '<button type="button" class="gs-share-btn" id="gs-share-copy">Copy link</button>' +
    '<button type="button" class="gs-share-btn" id="gs-share-native" hidden>Share…</button>' +
    '<p class="gs-share-note" id="gs-share-note" role="status" aria-live="polite"></p></div>';
}

export function geetaSaysPage({ origin, emotion, capsule }) {
  const capIndex = capsule != null ? capsuleIndexBySlug(capsule) : null;
  const cap = capIndex != null ? CAPSULES[capIndex] : null;
  const emo = emotion ? EMOTIONS[emotion] : null;
  const shown = cap ? verseById(cap[2]) : (emo ? verseById(emo.verse) : null);
  const title = cap ? cap[0] + ' · ' + cap[3].slice(0, 60) + ' · Geeta Says ||' : emo ? emo.title + ': a Bhagavad Gita verse and a one-minute reset · Geeta Says ||' : 'Geeta Says || · Feelings, quotes and a Bhagavad Gita verse';
  const description = cap ? cap[3] : emo ? emo.lede : 'Tap the feeling closest to you. Read a short quote and the Bhagavad Gita verse attached to it, then follow a one-minute reset.';
  const path = cap ? '/geeta-says/f/' + capsuleSlug(cap[0]) : emo ? '/geeta-says/' + emotion : '/geeta-says';
  const shareUrl = origin + path;
  const faq = [
    ['What is Geeta Says?', 'Geeta Says || is a calm tool. Tap a feeling, read a short quote with the Bhagavad Gita verse attached to it, then follow a one-minute reset.'],
    ['Are my choices stored?', 'Nothing is sent or stored. The page runs in your browser, and the verse card you save is made on your device.'],
    ['Where do the verses come from?', 'Each feeling is linked to a verse from the Bhagavad Gita. The Sanskrit is the ancient text, and the meanings and reflections are written for this site.'],
  ];
  if (cap) faq.push(['Which verse goes with ' + cap[0] + '?', shown.ref + '. ' + shown.meaning]);
  const shareText = cap ? '“' + cap[3] + '” — Geeta Says || ' + (shown ? shown.ref : '') : '';
  const groups = CAPSULE_GROUPS.map(([key, heading]) => {
    const items = CAPSULES.map((c, i) => [c, i]).filter(([c]) => c[1] === key);
    return '<section class="gs-group" aria-labelledby="gs-g-' + key + '"><h2 id="gs-g-' + key + '">' + e(heading) + '</h2><div class="gs-capsule-row">' +
      items.map(([c, i]) => '<button type="button" class="gs-capsule" data-capsule="' + i + '">' + e(c[0]) + '</button>').join('') +
      '</div></section>';
  }).join('');
  const body =
    '<div class="gs-wrap">' +
    '<header class="page-head"><p class="eyebrow">Geeta Says ||</p><h1>' + e(emo ? emo.title : 'How are you feeling?') + '</h1>' +
    '<p class="lede">' + e(description) + '</p></header>' +
    '<section class="gs-card" id="gs-capsules"' + (emo || cap ? ' hidden' : '') + '>' +
    '<p class="gs-note-privacy">Tap a feeling. A short quote and the verse attached to it will open, with a one-minute reset.</p>' +
    groups + '</section>' +
    '<section class="gs-card" id="gs-result" data-verse="' + (shown ? e(shown.id) : '') + '"' + (emo || cap ? '' : ' hidden') + '>' +
    '<span class="gs-badge" id="gs-label">' + e(cap ? cap[0] : emo ? emo.title : '') + '</span>' +
    '<blockquote class="gs-quote" id="gs-quote">' + e(cap ? cap[3] : '') + '</blockquote>' +
    '<span class="gs-badge" id="gs-ref">' + e(shown ? shown.ref : 'Bhagavad Gita') + '</span>' +
    '<p class="gs-sanskrit" id="gs-sanskrit">' + e(shown ? shown.sanskrit : '') + '</p>' +
    '<p class="gs-translit" id="gs-translit"></p>' +
    '<p class="gs-translation" id="gs-translation">' + e(shown ? shown.meaning : '') + '</p>' +
    '<div class="gs-reflection" id="gs-reflection">' + e(shown ? shown.reflection : '') + '</div>' +
    '<p class="gs-why" id="gs-why"></p>' +
    '<div class="gs-path-head"><span class="gs-step">1-minute pathway to stillness</span><span class="gs-timer" id="gs-timer">01:00</span></div>' +
    '<div class="gs-stage" id="gs-path"><p class="gs-step">Step 1 of 3 · Slow the breath</p><p class="gs-cue">Press start to begin the one-minute reset.</p></div>' +
    shareBar(cap ? shareUrl : origin + '/geeta-says', shareText) +
    '<div class="gs-actions"><button type="button" class="gs-primary" id="gs-start"' + (emo || cap ? '' : ' hidden') + '>Start the 1-minute reset</button></div>' +
    '<div class="gs-actions"><button type="button" class="gs-secondary" id="gs-export">Save verse card (PNG)</button>' +
    '<button type="button" class="gs-secondary" id="gs-release">Choose another feeling</button></div></section>' +
    '<section class="gs-card gs-faq" aria-labelledby="gs-faq-title"><h2 id="gs-faq-title">Questions about Geeta Says</h2>' +
    faq.map(([q, a]) => '<details><summary>' + e(q) + '</summary><p>' + e(a) + '</p></details>').join('') + '</section>' +
    '<p class="gs-cross">Overwhelmed more broadly? Try <a href="/zen">the Zen Space</a> or <a href="/sleep">the bedtime wind-down</a>.</p>' +
    '<script type="application/json" id="gs-data">' + capsuleData() + '</script>' +
    '</div>';
  return layout({
    lang: 'en',
    origin,
    path,
    title,
    description,
    body,
    showLangToggle: false,
    copy: cap ? CAPSULE_COPY[cap[0]] : emo ? TOOL_COPY['emotion:' + emotion] : TOOL_COPY['geeta-says'],
    copyHeading: cap ? 'Reflection on this feeling' : 'About this verse',
    extraCss: ['/geeta-says.css'],
    extraJs: ['/geeta-says.js'],
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Geeta Says ||', url: origin + path, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description: description },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });
}

function capsuleData() {
  const verses = GITA_VERSES.map((v) => ({
    id: v.id, ref: v.ref, sanskrit: v.sanskrit, translit: v.translit || '', meaning: v.meaning,
    reflection: v.reflection, mantraLine: v.mantraLine, microAction: v.microAction,
  }));
  const capsules = CAPSULES.map(([label, , verse, quote]) => ({ label, verse, quote, slug: capsuleSlug(label) }));
  return JSON.stringify({ verses, capsules }).replace(/</g, '\\u003c');
}

// The index: every tool on the site, in one place.
const TOOL_GLYPHS = { '/': '📜', '/tarot': '🔮', '/mantra-counter': '📿', '/zen': '🪷', '/geeta-says': '🕉', '/ritual/release': '🔥', '/moon': '🌙', '/panchang': '🪔', '/sleep': '🌿', '/pranayama': '🌬', '/meditation': '🧘' };
export function indexPage({ origin }) {
  const cards = TOOLS.map((tool) =>
    '<li><a class="ix-card" href="' + e(tool.path) + '">' +
    '<span class="ix-glyph" aria-hidden="true">' + (TOOL_GLYPHS[tool.path] || '✦') + '</span>' +
    '<h2 class="ix-name">' + e(tool.en) + '</h2>' +
    '<p class="ix-hi" lang="hi">' + e(tool.hi) + '</p>' +
    '<p class="ix-desc">' + e(tool.desc) + '</p>' +
    '<span class="ix-go">Open →</span></a></li>'
  ).join('');
  const chips = [['/', 'Library'], ['/chalisa', 'Chalisas'], ['/aarti', 'Aartis'], ['/stotra', 'Stotras'], ['/mantra', 'Mantras'], ['/puja', 'Puja vidhi']]
    .map(([href, label]) => '<a class="ix-chip" href="' + e(href) + '">' + e(label) + '</a>').join('');
  const body =
    '<header class="ix-hero"><p class="ix-eyebrow">Index</p><h1 class="ix-title">Everything on Poojapathvala</h1>' +
    '<p class="ix-lede">The devotional library and the calm tools, in one place.</p></header>' +
    '<section aria-labelledby="ix-tools"><h2 id="ix-tools" class="sr-only">Tools</h2><ul class="ix-grid">' + cards + '</ul></section>' +
    '<section class="ix-banner" aria-labelledby="ix-lib"><div><p id="ix-lib"><strong>Looking for a text?</strong> Start with the library, or browse by kind.</p></div>' +
    '<div class="ix-chips">' + chips + '</div></section>';
  return layout({
    lang: 'en',
    origin,
    path: '/index',
    title: 'Index · Poojapathvala',
    description: 'Every page on Poojapathvala: the devotional library, tarot, mala counter, Zen Space, Geeta Says, moon phase and bedtime wind-down.',
    body,
    showLangToggle: false,
    extraCss: ['/index.css'],
  });
}

// "Keep exploring": a short block on leaf pages that links to the other parts of the site.
function keepExploring(exclude) {
  const links = [
    ['/moon', 'Moon phase today', 'Today\u2019s phase and the next full moon.'],
    ['/mantra-counter', 'Mantra counter', 'Chant with a 108-bead mala and a timer.'],
    ['/zen', 'The Zen Space', 'Release a worry and breathe with the light.'],
    ['/geeta-says', 'Geeta Says', 'A Bhagavad Gita verse for how you feel.'],
    ['/tarot', 'Tarot reader', 'Draw cards for reflection.'],
    ['/sleep', 'Bedtime wind-down', 'Breathing, a timer and night sounds.'],
  ].filter(([href]) => href !== exclude);
  return '<section class="keep-exploring" aria-labelledby="keep-title"><h2 id="keep-title">Keep exploring</h2><ul class="ke-grid">' +
    links.map(([href, title, desc]) => '<li><a class="ke-card" href="' + e(href) + '"><strong>' + e(title) + '</strong><span>' + e(desc) + '</span></a></li>').join('') +
    '</ul></section>';
}

// Next dates on which the moon is in a given phase, found by scanning forward every six hours.
function nextPhaseDates(name, from, count) {
  const found = [];
  const step = 6 * 3600 * 1000;
  let prev = moonInfo(from).name === name;
  for (let t = from + step; found.length < count && t < from + 150 * 86400000; t += step) {
    const now = moonInfo(t).name === name;
    if (now && !prev) { found.push(t); t += 20 * 86400000; }
    prev = now;
  }
  return found;
}

// Lit fraction and waxing flag for each leaf page's moon drawing.
const MOON_ILLUMINATION = { 'new-moon': 0, 'waxing-crescent': 0.25, 'first-quarter': 0.5, 'waxing-gibbous': 0.75, 'full-moon': 1, 'waning-gibbous': 0.75, 'last-quarter': 0.5, 'waning-crescent': 0.25 };
const MOON_WAXING = new Set(['new-moon', 'waxing-crescent', 'first-quarter', 'waxing-gibbous']);

export function moonLeafPage({ origin, leaf, now }) {
  const dates = nextPhaseDates(leaf.name, now, 3);
  const list = dates.map((ms) => '<li>' + e(moonDate(ms)) + '</li>').join('');
  const title = leaf.name + ': dates, meaning and the moon today · Poojapathvala';
  const description = leaf.name + ' dates, what the phase is said to mean, and when it falls next. ' + leaf.text.slice(0, 90);
  const body =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/moon">Moon</a><span>/</span>' + e(leaf.name) + '</nav>' +
    '<header class="page-head"><p class="eyebrow">Moon phase</p><h1>' + e(leaf.name) + '</h1><p class="lede">' + e(leaf.text) + '</p></header>' +
    '<figure class="moon-fig">' + moonSvg(MOON_ILLUMINATION[leaf.slug] ?? 0, MOON_WAXING.has(leaf.slug)) + '</figure>' +
    '<section class="moon-card"><h2>Next ' + e(leaf.name) + ' dates</h2><ul class="leaf-list">' + list + '</ul>' +
    '<p class="moon-note">Dates come from the average lunar cycle and can differ from the exact moment by about a day. <a href="/moon">See today\u2019s phase and your birth moon</a>.</p></section>' +
    keepExploring('/moon');
  return layout({
    lang: 'en', origin, path: '/moon/' + leaf.slug, title, description, body,
    showLangToggle: false, extraCss: ['/moon.css'],
    copy: MOON_COPY[leaf.slug], copyHeading: 'The phase in depth',
  });
}

export function angelPage({ origin, angel }) {
  const title = 'Angel number ' + angel.n + ': meaning and what it may signal · Poojapathvala';
  const description = 'What angel number ' + angel.n + ' is often read to mean, and how to use the sign in everyday life.';
  const others = ANGEL_NUMBERS.filter((a) => a.n !== angel.n).slice(0, 6);
  const more = '<section class="moon-card"><h2>Other angel numbers</h2><ul class="leaf-list">' +
    others.map((a) => '<li><a href="/angel-number/' + e(a.n) + '">' + e(a.n) + '</a></li>').join('') + '</ul></section>';
  const body =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/moon">Moon</a><span>/</span>Angel number ' + e(angel.n) + '</nav>' +
    '<header class="page-head"><p class="eyebrow">Angel numbers</p><h1>Angel number ' + e(angel.n) + '</h1><p class="lede">' + e(angel.text) + '</p></header>' +
    '<figure class="num-fig">' + numberArt(angel.n) + '</figure>' +
    '<section class="moon-card"><h2>How to use this sign</h2><p>Angel numbers are a personal practice rather than a fact. Notice what you were thinking when you saw the number, and write down one small step it prompts you to take.</p></section>' +
    more + keepExploring('/moon');
  return layout({
    lang: 'en', origin, path: '/angel-number/' + angel.n, title, description, body,
    showLangToggle: false, extraCss: ['/moon.css'],
    copy: ANGEL_COPY[angel.n], copyHeading: 'The meaning in depth',
  });
}

// Pranayama pacer: a 1 : 4 : 2 breath ratio with a bowl cue for each phase, and a weekly progress view.
const PR_COPY = {
  en: {
    eyebrow: 'Breathwork · प्राणायाम', title: 'Pranayama Pacer', lede: 'Find your rhythm. Breathe mindfully.',
    experience: 'Breathing experience', ready: 'Ready to begin?', idleRound: 'Find a comfortable position and relax.',
    start: 'Start breathing', pause: 'Pause', resume: 'Resume', exit: 'Exit', startAgain: 'Start again',
    hint: 'Eyes can stay closed. Follow the circle, or the sound and vibration if they are on.',
    phase: { in: 'Breathe in', hold: 'Hold gently', out: 'Breathe out' },
    round: 'Round {n} of {t}', paused: 'Paused · breathe naturally', complete: 'Session complete', stopped: 'Session stopped',
    roundsDone: '{d} of {t} rounds completed', sec: 's', estimate: 'About {m} minutes · {r} rounds',
    setup: 'Choose your practice',
    modes: [
      { value: 'beginner', name: 'Beginner', desc: 'Natural, comfortable breathing: inhale 4 seconds, exhale 6 seconds. No holds. A good place to start.' },
      { value: 'equal', name: 'Equal breathing', desc: 'The same length for inhale and exhale, at a pace you choose. No holds.' },
      { value: 'practice', name: '1 : 4 : 2 practice', desc: 'Inhale, hold and exhale in a 1 : 4 : 2 pattern, with longer holds.' },
    ],
    paceNote: 'Pace: seconds for each breath', baseNote: 'Base count: seconds for the inhale',
    warning: 'In this mode, each hold lasts four times the base count. Stop and breathe normally at any time. If you have heart, lung or blood-pressure conditions, are pregnant, or are unsure, check with a doctor first.',
    rounds: 'Rounds',
    sound: 'Sound and experience', bowls: 'Bowl sounds', vibe: 'Vibration (phones)', voice: 'Voice guidance',
    soundNote: 'Each phase has its own bowl, so you can follow with your eyes closed. Sound and vibration are optional, and the circle always guides you.',
    progress: 'Your practice', weekSessions: 'Sessions this week', weekMinutes: 'Minutes this week', streak: 'Day streak',
    empty: 'No sessions yet. Your first session will appear here.',
    patterns: { beginner: 'beginner', equal: 'equal, {p} s', practice: '1:4:2, base {b}' }, roundsShort: '{d}/{r} rounds', stoppedTag: '(stopped)',
    learn: 'Learn about pranayama',
    technique: 'Technique', techniqueText: 'Pranayama is the practice of breath regulation. The word combines prana (breath, or life force) with ayama (extension or control). The practice is about making the breath slow, even and easy to follow.',
    instructions: 'Instructions',
    steps: ['Sit upright but relaxed, with your shoulders soft and your jaw loose.', 'Breathe through the nose, as quietly as you can.', 'Follow the circle: it grows as you breathe in and shrinks as you breathe out.', 'Never strain. If a hold feels uncomfortable, breathe normally.'],
    safety: 'Safety',
    safetyText: ['Breathe comfortably. Stop and breathe normally if you feel dizzy, light-headed or unwell. Do not hold your breath beyond what feels calm.', 'If you have heart, lung or blood-pressure conditions, are pregnant, or are unsure, speak with a doctor before practising breath holds.'],
    metaTitle: 'Pranayama Pacer: Guided Breathing Circle · Poojapathvala',
    metaDesc: 'A guided breathing circle for pranayama: beginner, equal and 1:4:2 modes, with optional bowl sounds, vibration and voice guidance. Eyes-closed friendly.',
    speechLang: 'en-IN',
  },
  hi: {
    eyebrow: 'श्वास-अभ्यास · प्राणायाम', title: 'प्राणायाम पेसर', lede: 'अपनी लय खोजें। सजगता से श्वास लें।',
    experience: 'श्वास का अभ्यास', ready: 'शुरू करने के लिए तैयार?', idleRound: 'आरामदायक स्थिति में बैठें और शिथिल हों।',
    start: 'श्वास शुरू करें', pause: 'रोकें', resume: 'फिर शुरू करें', exit: 'बाहर निकलें', startAgain: 'फिर से शुरू करें',
    hint: 'आँखें बंद रख सकते हैं। वृत्त का अनुसरण करें, या चालू होने पर ध्वनि और कंपन का।',
    phase: { in: 'श्वास लें', hold: 'धीरे से रोकें', out: 'श्वास छोड़ें' },
    round: 'चक्र {n} / {t}', paused: 'रुका हुआ · सहजता से श्वास लें', complete: 'अभ्यास पूरा हुआ', stopped: 'अभ्यास रोका गया',
    roundsDone: '{t} में से {d} चक्र पूरे हुए', sec: 'सेक', estimate: 'लगभग {m} मिनट · {r} चक्र',
    setup: 'अपना अभ्यास चुनें',
    modes: [
      { value: 'beginner', name: 'शुरुआती', desc: 'सहज, आरामदायक श्वास: 4 सेकंड श्वास लें, 6 सेकंड छोड़ें। कोई रोक नहीं। शुरुआत के लिए अच्छा।' },
      { value: 'equal', name: 'समान श्वास', desc: 'श्वास लेने और छोड़ने का समान समय, आपकी चुनी गति से। कोई रोक नहीं।' },
      { value: 'practice', name: '1 : 4 : 2 अभ्यास', desc: '1 : 4 : 2 क्रम में श्वास लें, रोकें और छोड़ें, लंबी रोक के साथ।' },
    ],
    paceNote: 'गति: प्रति श्वास सेकंड', baseNote: 'आधार गिनती: श्वास लेने के सेकंड',
    warning: 'इस मोड में हर रोक आधार गिनती का चार गुना होती है। किसी भी समय रुककर सामान्य श्वास लें। हृदय, फेफड़े या रक्तचाप की समस्या हो, गर्भवती हों, या अनिश्चित हों, तो पहले डॉक्टर से पूछें।',
    rounds: 'चक्र',
    sound: 'ध्वनि और अनुभव', bowls: 'कटोरी की ध्वनि', vibe: 'कंपन (फ़ोन)', voice: 'आवाज़ से मार्गदर्शन',
    soundNote: 'हर चरण की अपनी कटोरी-ध्वनि है, ताकि आप आँखें बंद करके भी साथ चल सकें। ध्वनि और कंपन वैकल्पिक हैं, और वृत्त हमेशा मार्गदर्शन करता है।',
    progress: 'आपका अभ्यास', weekSessions: 'इस सप्ताह सत्र', weekMinutes: 'इस सप्ताह मिनट', streak: 'दिनों की लगातार शृंखला',
    empty: 'अभी कोई सत्र नहीं। आपका पहला सत्र यहाँ दिखेगा।',
    patterns: { beginner: 'शुरुआती', equal: 'समान, {p} सेक', practice: '1:4:2, आधार {b}' }, roundsShort: '{d}/{r} चक्र', stoppedTag: '(रोका गया)',
    learn: 'प्राणायाम के बारे में जानें',
    technique: 'तकनीक', techniqueText: 'प्राणायाम श्वास के नियमन का अभ्यास है। शब्द दो भागों से बना है: प्राण (श्वास, या जीवन-शक्ति) और आयाम (विस्तार या नियंत्रण)। इस अभ्यास में श्वास को धीमा, समान और सहज बनाना है।',
    instructions: 'निर्देश',
    steps: ['रीढ़ सीधी रखें पर शरीर ढीला रहे, कंधे कोमल और जबड़ा शिथिल हो।', 'नाक से श्वास लें, यथासंभव धीरे।', 'वृत्त का अनुसरण करें: श्वास लेते समय वह बढ़ता है और छोड़ते समय सिकुड़ता है।', 'ज़ोर न लगाएँ। रोक असहज लगे तो सामान्य श्वास लें।'],
    safety: 'सुरक्षा',
    safetyText: ['आराम से श्वास लें। चक्कर, हल्कापन या अस्वस्थता महसूस हो तो रुककर सामान्य श्वास लें। जितना सहज हो, उससे अधिक श्वास न रोकें।', 'हृदय, फेफड़े या रक्तचाप की समस्या हो, गर्भवती हों, या अनिश्चित हों, तो श्वास रोकने का अभ्यास शुरू करने से पहले डॉक्टर से बात करें।'],
    metaTitle: 'प्राणायाम पेसर: निर्देशित श्वास-वृत्त · पूजापाठवाला',
    metaDesc: 'प्राणायाम के लिए निर्देशित श्वास-वृत्त: शुरुआती, समान और 1:4:2 मोड, वैकल्पिक कटोरी-ध्वनि, कंपन और आवाज़ का मार्गदर्शन। आँखें बंद करके भी उपयोग करें।',
    speechLang: 'hi-IN',
  },
};

export function pranayamaPage({ origin, lang = 'en' }) {
  const c = PR_COPY[lang] || PR_COPY.en;
  const hi = lang === 'hi';
  const baseButtons = [3, 4, 5, 6, 7, 8].map((n) => '<button type="button" class="pr-btn" data-base="' + n + '" aria-pressed="false">' + n + '</button>').join('');
  const paceButtons = [3, 4, 5, 6, 7, 8].map((n) => '<button type="button" class="pr-btn" data-pace="' + n + '" aria-pressed="false">' + n + '</button>').join('');
  const modes = c.modes
    .map((m) => '<label class="pr-mode"><input type="radio" name="pr-mode" value="' + m.value + '"><strong>' + e(m.name) + '</strong><span>' + e(m.desc) + '</span></label>')
    .join('');
  // Labels the script needs: it reads them from this block so the page works in both languages.
  const config = {
    lang, speechLang: c.speechLang, phase: c.phase, round: c.round, paused: c.paused, pause: c.pause, resume: c.resume,
    complete: c.complete, stopped: c.stopped, roundsDone: c.roundsDone, sec: c.sec, estimate: c.estimate, startAgain: c.startAgain,
    patterns: c.patterns, roundsShort: c.roundsShort, stoppedTag: c.stoppedTag, empty: c.empty,
  };
  const body =
    '<div class="pr-app">' +
    '<header class="page-head pr-intro"><p class="eyebrow">' + e(c.eyebrow) + '</p><h1>' + e(c.title) + '</h1>' +
    '<p class="lede">' + e(c.lede) + '</p></header>' +

    '<section class="pr-card pr-stage pr-experience" aria-labelledby="pr-experience-title">' +
    '<h2 id="pr-experience-title" class="sr-only">' + e(c.experience) + '</h2>' +
    '<div class="pr-circle-wrap"><div class="pr-circle" id="pr-circle" data-phase="rest" aria-hidden="true"><span class="pr-om">ॐ</span></div></div>' +
    '<p class="pr-phase" id="pr-phase" aria-live="polite">' + e(c.ready) + '</p>' +
    '<p class="pr-count" id="pr-count" aria-hidden="true">—</p>' +
    '<p class="pr-round" id="pr-round">' + e(c.idleRound) + '</p>' +
    '<div class="pr-track" aria-hidden="true"><div class="pr-bar" id="pr-bar"></div></div>' +
    '<div class="pr-controls">' +
    '<button type="button" class="pr-btn pr-primary pr-big" id="pr-start">' + e(c.start) + '</button>' +
    '<button type="button" class="pr-btn" id="pr-pause" hidden>' + e(c.pause) + '</button>' +
    '<button type="button" class="pr-btn" id="pr-stop" hidden>' + e(c.exit) + '</button></div>' +
    '<p class="pr-note pr-hint">' + e(c.hint) + '</p>' +
    '</section>' +

    '<section class="pr-card pr-setup" aria-labelledby="pr-setup-title"><h2 id="pr-setup-title">' + e(c.setup) + '</h2>' +
    '<div class="pr-modes" role="radiogroup" aria-label="' + e(c.setup) + '">' + modes + '</div>' +
    '<div class="pr-config" data-pace-only hidden><p class="pr-note">' + e(c.paceNote) + '</p>' +
    '<div class="pr-seg" role="group" aria-label="' + e(c.paceNote) + '">' + paceButtons + '</div></div>' +
    '<div class="pr-config" data-practice-only hidden><p class="pr-note">' + e(c.baseNote) + '</p>' +
    '<div class="pr-seg" role="group" aria-label="' + e(c.baseNote) + '">' + baseButtons + '</div>' +
    '<p class="pr-warning">' + e(c.warning) + '</p></div>' +
    '<div class="pr-field"><label for="pr-rounds">' + e(c.rounds) + '</label><input id="pr-rounds" type="number" min="1" max="12" value="5" inputmode="numeric"></div>' +
    '<p class="pr-preview" id="pr-preview"></p><p class="pr-note" id="pr-estimate"></p>' +
    '</section>' +

    '<section class="pr-card pr-setup" aria-labelledby="pr-sound-title"><h2 id="pr-sound-title">' + e(c.sound) + '</h2>' +
    '<div class="pr-toggles">' +
    '<label><input type="checkbox" id="pr-bowls"> ' + e(c.bowls) + '</label>' +
    '<label><input type="checkbox" id="pr-vibe"> ' + e(c.vibe) + '</label>' +
    '<label><input type="checkbox" id="pr-voice"> ' + e(c.voice) + '</label></div>' +
    '<p class="pr-note">' + e(c.soundNote) + '</p>' +
    '</section>' +

    '<section class="pr-card pr-progress" aria-labelledby="pr-progress-title"><h2 id="pr-progress-title">' + e(c.progress) + '</h2>' +
    '<div class="pr-stats">' +
    '<div class="pr-stat"><strong id="pr-week-sessions">0</strong><span>' + e(c.weekSessions) + '</span></div>' +
    '<div class="pr-stat"><strong id="pr-week-minutes">0</strong><span>' + e(c.weekMinutes) + '</span></div>' +
    '<div class="pr-stat"><strong id="pr-streak">0</strong><span>' + e(c.streak) + '</span></div></div>' +
    '<ul class="pr-log" id="pr-log" aria-label="' + e(c.progress) + '"></ul></section>' +

    '<section class="pr-card pr-learn" aria-labelledby="pr-learn-title"><h2 id="pr-learn-title">' + e(c.learn) + '</h2>' +
    '<details><summary>' + e(c.technique) + '</summary><p>' + e(c.techniqueText) + '</p></details>' +
    '<details><summary>' + e(c.instructions) + '</summary><ol>' +
    c.steps.map((s) => '<li>' + e(s) + '</li>').join('') + '</ol></details>' +
    '<details open><summary>' + e(c.safety) + '</summary>' +
    c.safetyText.map((s) => '<p>' + e(s) + '</p>').join('') + '</details>' +
    '</section>' +
    '<script type="application/json" id="pr-copy">' + safeJson(config) + '</script>' +
    '</div>';
  return layout({
    lang, origin, path: '/pranayama',
    title: c.metaTitle,
    description: c.metaDesc,
    body, showLangToggle: true,
    extraCss: ['/pranayama.css'], extraJs: ['/pranayama.js'],
  });
}

// Meditation: a guided 10-minute calm practice, practice guides, and visible questions with structured data.
const MEDITATION_FAQ = [
  ['What is guided meditation?', 'Guided meditation is a practice where a calm voice leads you through the steps: posture, attention, breath and body awareness. You never have to work out what to do next.'],
  ['How long should a guided meditation be?', 'Two minutes is enough to pause and reset. Five minutes suits a busy day, and ten minutes gives time to settle more deeply. Start with the length that feels easy, then build up.'],
  ['Is the voice guide free?', 'Yes. Tick “Guide me aloud” before you press start. The voice uses the built-in speech of your browser, so it depends on the voices your device has installed.'],
  ['Do I need to be experienced to start?', 'No. Sit comfortably, follow the prompts, and come back to the breath whenever your attention wanders. That return is the practice.'],
  ['Can guided meditation help with peace and calm?','Many people practise meditation to feel calmer and more at ease. It does not replace medical or mental-health care; speak to a professional if you are struggling.'],
  ['Is my practice stored anywhere?', 'Nothing is stored. The timer and bowl sounds run in your browser only.'],
];
export function meditationPage({ origin }) {
  const faq = MEDITATION_FAQ;
  const body =
    '<div class="pr-app">' +
    '<header class="page-head"><p class="eyebrow">Guided meditation · ध्यान</p><h1>Free guided meditation for peace and calm</h1>' +
    '<p class="lede">Follow a calm guided meditation in 2, 5 or 10 minutes. Turn on the voice guide for spoken instructions, with a bowl sound at each change. Close your eyes and let the guide lead you.</p></header>' +
    '<section class="pr-card pr-stage" aria-labelledby="med-session-title"><h2 id="med-session-title">Choose your practice</h2>' +
    '<div class="med-options med-lengths" role="radiogroup" aria-label="Session length">' +
    '<label><input type="radio" name="med-length" value="2"> 2 minutes</label>' +
    '<label><input type="radio" name="med-length" value="5"> 5 minutes</label>' +
    '<label><input type="radio" name="med-length" value="10" checked> 10 minutes</label></div>' +
    '<div class="med-options">' +
    '<label><input type="checkbox" id="med-voice"> Guide me aloud (spoken meditation)</label>' +
    '<label><input type="checkbox" id="med-repeat"> Repeat the practice 5 minutes after it ends</label></div>' +
    '<p class="med-repeat-note" id="med-repeat-note" aria-live="polite"></p>' +
    '<div class="pr-controls">' +
    '<button type="button" class="pr-btn pr-primary" id="med-start">Start the practice</button>' +
    '<button type="button" class="pr-btn" id="med-pause" hidden>Pause</button>' +
    '<button type="button" class="pr-btn" id="med-stop" hidden>Stop</button></div>' +
    '<div class="pr-circle-wrap"><div class="pr-circle med-figure" id="pr-circle" data-phase="rest">' +
    '<img src="/meditation-figure.png" width="600" height="600" alt="Line drawing of a woman sitting cross-legged in meditation" decoding="async">' +
    '</div></div>' +
    '<p class="pr-phase" id="pr-phase" aria-live="polite">Ready when you are</p>' +
    '<p class="med-prompt" id="med-prompt">Find a comfortable seat. Close your eyes if that feels right.</p>' +
    '<p class="pr-count" id="med-stage-time" aria-label="Time left in this stage">2:00</p>' +
    '<p class="pr-round">Total time left: <span id="med-total-time">10:00</span></p>' +
    '<div class="pr-track" aria-hidden="true"><div class="pr-bar" id="pr-bar"></div></div>' +
    '<ol class="med-stages" id="med-stages" aria-label="Stages"></ol></section>' +
    '<section class="pr-card" aria-labelledby="med-guide-title"><h2 id="med-guide-title">What is guided meditation?</h2>' +
    '<p>Guided meditation is a practice where a calm voice leads you through each step: how to sit, where to place your attention, and when to return to the breath. It suits beginners, and anyone whose mind wanders when they sit alone.</p>' +
    '<p>Choose 2, 5 or 10 minutes. Tick “Guide me aloud” for a spoken guide, or follow the on-screen prompts in silence. It is free, needs no sign-up, and runs in your browser.</p></section>' +
    '<section class="pr-card" aria-labelledby="med-practices-title"><h2 id="med-practices-title">Practices to try</h2>' +
    '<div class="med-practices">' +
    '<article><h3>Breath awareness</h3><p>Count each exhale from one to ten, then begin again. When you lose count, start again at one without judgement.</p></article>' +
    '<article><h3>Body scan</h3><p>Move attention slowly through the body, from the toes to the crown. Notice sensation without trying to change it.</p></article>' +
    '<article><h3>Walking meditation</h3><p>Walk slowly for five minutes and feel each step meeting the ground. When the mind wanders, return to the feet.</p></article>' +
    '<article><h3>Mantra repetition</h3><p>Repeat one short word or phrase silently, in rhythm with the breath. A mala can help you keep count.</p></article>' +
    '</div>' +
    '<p class="med-links"><a href="/pranayama">Breath pacer</a> · <a href="/mantra-counter">Mantra counter</a> · <a href="/zen">The Zen Space</a> · <a href="/sleep">Bedtime wind-down</a></p></section>' +
    '<section class="pr-card" aria-labelledby="med-faq-title"><h2 id="med-faq-title">Questions about meditation</h2>' +
    faq.map(([q, a]) => '<details><summary>' + e(q) + '</summary><p>' + e(a) + '</p></details>').join('') + '</section>' +
    '</div>';
  return layout({
    lang: 'en', origin, path: '/meditation',
    title: 'Free Guided Meditation: 2, 5 & 10 Minutes · Poojapathvala',
    description: 'Free guided meditation with a spoken voice guide. Choose 2, 5 or 10 minutes, with bowl cues, breath awareness and a body scan. No sign-up, and nothing is stored.',
    body, showLangToggle: false,
    extraCss: ['/pranayama.css', '/meditation.css'], extraJs: ['/meditation.js'],
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Free Guided Meditation · Poojapathvala', url: origin + '/meditation', applicationCategory: 'HealthApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description: 'Free guided meditation in 2, 5 or 10 minutes, with an optional spoken voice guide, bowl cues, breath awareness and a body scan.' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });
}

// ---- Work with us: service page, booking form, and provider sign-up ----
const SVC_DISCLAIMER = 'Sessions are for guidance and reflection. They are not medical, legal or financial advice. We confirm availability and price by email or phone. No payment is taken on this page yet.';
function field(id, label, value, opts = {}) {
  const err = opts.error ? '<p class="svc-err" id="' + id + '-err">' + e(opts.error) + '</p>' : '';
  const input = opts.textarea
    ? '<textarea id="' + id + '" name="' + id + '" rows="' + (opts.rows || 4) + '" maxlength="' + (opts.max || 1000) + '">' + e(value || '') + '</textarea>'
    : '<input id="' + id + '" name="' + id + '" type="' + (opts.type || 'text') + '" value="' + e(value || '') + '"' + (opts.required ? ' required' : '') + (opts.placeholder ? ' placeholder="' + e(opts.placeholder) + '"' : '') + '>';
  return '<div class="svc-field"><label for="' + id + '">' + e(label) + (opts.required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' + input + err + '</div>';
}
function svcPage({ origin, path, title, description, body }) {
  return layout({ lang: 'en', origin, path, title, description, body, showLangToggle: false, extraCss: ['/services.css'] });
}
export function servicesPage({ origin, sent = false, values = {}, errors = {} }) {
  const cards = SERVICES.map((svc) =>
    '<article class="svc-card"><h2>' + e(svc.name) + '</h2><p>' + e(svc.desc) + '</p>' +
    '<a class="svc-link" href="#book">Request this service</a></article>').join('');
  const notice = sent ? '<div class="svc-ok" role="status">Thank you. We have your request and will reply by phone or email.</div>' : '';
  const errBox = Object.keys(errors).length ? '<div class="svc-alert" role="alert">Please check the highlighted fields.</div>' : '';
  const options = SERVICES.map((svc) => '<option value="' + svc.id + '"' + (values.service === svc.id ? ' selected' : '') + '>' + e(svc.name) + '</option>').join('');
  const body =
    '<header class="page-head"><p class="eyebrow">Online Verified Consultations</p><h1>Book a verified pandit or astrologer</h1>' +
    '<p class="lede">Choose a live online session, or request a pooja led by a pandit. Tell us what you need and we will confirm a time.</p></header>' +
    '<section class="svc-grid" aria-label="Services">' + cards + '</section>' +
    '<p class="svc-disclaimer">' + e(SVC_DISCLAIMER) + '</p>' +
    notice + errBox +
    '<section class="svc-card svc-form-card" id="book" aria-labelledby="book-title"><h2 id="book-title">Request a booking</h2>' +
    '<form method="post" action="/services/book" class="svc-form" novalidate>' +
    '<div class="svc-hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>' +
    field('name', 'Your name', values.name, { required: true, error: errors.name }) +
    field('contact', 'Phone or email', values.contact, { required: true, error: errors.contact, placeholder: 'So we can reply' }) +
    '<div class="svc-field"><label for="service">Service <span aria-hidden="true">*</span></label><select id="service" name="service"><option value="">Choose one</option>' + options + '</select>' + (errors.service ? '<p class="svc-err">' + e(errors.service) + '</p>' : '') + '</div>' +
    field('date', 'Preferred date', values.date, { type: 'date' }) +
    field('time', 'Preferred time', values.time, { placeholder: 'e.g. evening, after 7 pm' }) +
    field('language', 'Language', values.language, { placeholder: 'e.g. Hindi, English' }) +
    field('notes', 'What would you like help with?', values.notes, { textarea: true, rows: 4, max: 1000 }) +
    '<label class="svc-check"><input type="checkbox" name="consent" value="yes"> I agree to be contacted about this request.</label>' + (errors.consent ? '<p class="svc-err">' + e(errors.consent) + '</p>' : '') +
    '<button type="submit" class="svc-btn">Send my request</button></form></section>' +
    '<p class="svc-join">Are you a pandit or astrologer? <a href="/services/join">Join as a provider</a>.</p>';
  return svcPage({ origin, path: '/services', title: 'Online Verified Consultations: Book a Pandit or Astrologer · Poojapathvala', description: 'Request an online pandit video session, an astrology session, or a pooja led over video. Confirmed by our team.', body });
}
export function joinPage({ origin, sent = false, values = {}, errors = {} }) {
  const notice = sent ? '<div class="svc-ok" role="status">Thank you. We will review your details and contact you.</div>' : '';
  const errBox = Object.keys(errors).length ? '<div class="svc-alert" role="alert">Please check the highlighted fields.</div>' : '';
  const checks = SERVICES.map((svc) => '<label class="svc-check"><input type="checkbox" name="service_' + svc.id + '" value="yes"' + ((values.services || []).includes(svc.id) ? ' checked' : '') + '> ' + e(svc.name) + '</label>').join('');
  const body =
    '<header class="page-head"><p class="eyebrow">Online Verified Consultations</p><h1>Join as a verified pandit or astrologer</h1>' +
    '<p class="lede">Tell us about your training and the services you offer. We review each application before any booking is shared with you.</p></header>' +
    '<section class="svc-card"><p class="svc-disclaimer">Providers keep 80% of each booking fee. We keep 20% to cover the platform. Online payments will be introduced later, and we will tell you before that happens.</p></section>' +
    notice + errBox +
    '<section class="svc-card svc-form-card" aria-labelledby="join-title"><h2 id="join-title">Your details</h2>' +
    '<form method="post" action="/services/join" class="svc-form" novalidate>' +
    '<div class="svc-hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>' +
    field('name', 'Full name', values.name, { required: true, error: errors.name }) +
    field('contact', 'Phone or email', values.contact, { required: true, error: errors.contact }) +
    field('city', 'City', values.city, { required: true, error: errors.city }) +
    field('languages', 'Languages you speak', values.languages, { required: true, error: errors.languages, placeholder: 'e.g. Hindi, Sanskrit, English' }) +
    field('experience', 'Training and experience', values.experience, { required: true, textarea: true, rows: 5, max: 500, error: errors.experience }) +
    '<fieldset class="svc-fieldset"><legend>Services you offer</legend>' + checks + (errors.services ? '<p class="svc-err">' + e(errors.services) + '</p>' : '') + '</fieldset>' +
    '<label class="svc-check"><input type="checkbox" name="consent" value="yes"> The details above are correct, and I agree to be contacted.</label>' + (errors.consent ? '<p class="svc-err">' + e(errors.consent) + '</p>' : '') +
    '<button type="submit" class="svc-btn">Send my application</button></form></section>';
  return svcPage({ origin, path: '/services/join', title: 'Join as a Verified Pandit or Astrologer · Poojapathvala', description: 'Apply to offer online pandit sessions, astrology sessions and poojas through Poojapathvala.', body });
}
