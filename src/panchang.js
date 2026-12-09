// Panchang: the five limbs of the Hindu day (tithi, vara, nakshatra, yoga, karana),
// plus sunrise, sunset and Rahukaal for a city, and the festival dates derived from them.
//
// Method: low-precision solar and lunar positions (Meeus, the main periodic terms of the
// Moon) with the Lahiri ayanamsa for sidereal longitudes. Sunrise and sunset use the
// NOAA general solar equations. Expect tithi and nakshatra boundaries to be within
// roughly 15 to 30 minutes of a published panchang. Festival days are derived from the
// rules in FESTIVALS and must be checked against a local panchang before they are relied on.

const H = 3600000;
const MIN = 60000;
const DAY = 86400000;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const TZ_IST = 5.5; // every city in CITIES is on India Standard Time

const norm = (x) => ((x % 360) + 360) % 360;
const sinD = (x) => Math.sin(x * RAD);
const julian = (ms) => ms / DAY + 2440587.5;
const centuries = (ms) => (julian(ms) - 2451545) / 36525;

// ---- astronomy ----

// Apparent geocentric longitude of the sun, degrees (tropical).
export function sunLongitude(ms) {
  const T = centuries(ms);
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sinD(M) +
    (0.019993 - 0.000101 * T) * sinD(2 * M) + 0.000289 * sinD(3 * M);
  const omega = 125.04 - 1934.136 * T;
  return norm(L0 + C - 0.00569 - 0.00478 * sinD(omega));
}

// Terms of the Moon's longitude: [D, M, M', F, coefficient in millionths of a degree].
const MOON_TERMS = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
  [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
  [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
  [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110], [3, 0, -1, 0, -892],
  [2, 1, 1, 0, -810], [4, -1, -2, 0, 759], [0, 2, -1, 0, -713], [2, 2, -1, 0, -700],
  [2, 1, -2, 0, 691], [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
  [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399], [0, 0, 2, -2, -381],
  [1, 1, 1, 0, 351], [3, 0, -2, 0, -340], [4, 0, -3, 0, 330], [2, -1, 2, 0, 327],
  [0, 2, 1, 0, -323], [1, 1, -1, 0, 299], [2, 0, 3, 0, 294],
];

// Geocentric longitude of the moon, degrees (tropical).
export function moonLongitude(ms) {
  const T = centuries(ms);
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  let sum = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) {
    const fac = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
    sum += c * fac * sinD(d * D + m * M + mp * Mp + f * F);
  }
  return norm(Lp + sum / 1e6);
}

// Lahiri ayanamsa: the offset between tropical and sidereal longitudes used in India.
export function ayanamsa(ms) {
  return 23.85306 + 0.0139713 * ((julian(ms) - 2451545) / 365.25);
}

export const siderealSun = (ms) => norm(sunLongitude(ms) - ayanamsa(ms));
export const siderealMoon = (ms) => norm(moonLongitude(ms) - ayanamsa(ms));

// Elongation of the moon from the sun, 0 to 360. Each 12 degrees is one tithi.
export function elongation(ms) {
  return norm(moonLongitude(ms) - sunLongitude(ms));
}

// Tithi index 0..29: 0 is Shukla Pratipada, 14 is Purnima, 29 is Amavasya.
export const tithiIndex = (ms) => Math.floor(elongation(ms) / 12);

// ---- sunrise and sunset ----

function equationOfTimeMin(ms) {
  const T = centuries(ms);
  const L0 = norm(280.46646 + 36000.76983 * T + 0.0003032 * T * T) * RAD;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const e = 0.016708634 - 0.000042037 * T;
  const y = Math.tan((23.439291 - 0.0130042 * T) * RAD / 2) ** 2;
  const v = y * Math.sin(2 * L0) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L0) -
    0.5 * y * y * Math.sin(4 * L0) - 1.25 * e * e * Math.sin(2 * M);
  return 4 * v * DEG;
}

// Sunrise, sunset and solar noon (UTC ms) for a civil date at a latitude and longitude.
export function sunTimes(y, m, d, lat, lon) {
  const base = Date.UTC(y, m - 1, d);
  let noon = base + (720 - 4 * lon) * MIN;
  for (let i = 0; i < 3; i++) noon = base + (720 - 4 * lon - equationOfTimeMin(noon)) * MIN;
  const eps = (23.439291 - 0.0130042 * centuries(noon)) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(sunLongitude(noon) * RAD));
  const latR = lat * RAD;
  const c = Math.max(-1, Math.min(1, (Math.sin(-0.833 * RAD) - Math.sin(latR) * Math.sin(dec)) / (Math.cos(latR) * Math.cos(dec))));
  const halfMin = Math.acos(c) * DEG * 4;
  return { sunrise: Math.round(noon - halfMin * MIN), sunset: Math.round(noon + halfMin * MIN), noon: Math.round(noon) };
}

// ---- transitions ----

// First instant after ms at which key() changes. Scans hourly, then bisects to the minute.
function nextChange(ms, key, maxHours = 60) {
  const k0 = key(ms);
  for (let t = ms + H; t <= ms + maxHours * H; t += H) {
    if (key(t) !== k0) {
      let a = t - H;
      let b = t;
      while (b - a > MIN) {
        const mid = Math.floor((a + b) / 2);
        if (key(mid) === k0) a = mid; else b = mid;
      }
      return b;
    }
  }
  return null;
}

const nakshatraIndex = (ms) => Math.floor(siderealMoon(ms) / (360 / 27));
const yogaIndex = (ms) => Math.floor(norm(siderealSun(ms) + siderealMoon(ms)) / (360 / 27));
export const karanaIndex = (ms) => Math.floor(elongation(ms) / 6); // 0..59

// The new moon instants (start of Shukla Pratipada) between two times.
export function newMoons(fromMs, toMs) {
  const out = [];
  let prev = tithiIndex(fromMs);
  for (let t = fromMs + H; t <= toMs; t += H) {
    const idx = tithiIndex(t);
    if (prev === 29 && idx === 0) {
      let a = t - H;
      let b = t;
      while (b - a > MIN) {
        const mid = Math.floor((a + b) / 2);
        if (tithiIndex(mid) === 0) b = mid; else a = mid;
      }
      out.push(b);
    }
    prev = idx;
  }
  return out;
}

// Amanta lunar month (0 = Chaitra ... 11 = Phalguna) of the lunation that starts at a new moon.
// The month takes the solar sign the sun is in at that new moon, shifted one place: the sun in
// Meena gives Chaitra, Kanya gives Ashwin, Simha gives Bhadrapada.
export function amantaMonthAt(newMoonMs) {
  return (Math.floor(siderealSun(newMoonMs) / 30) + 1) % 12;
}

// The amanta month and paksha of the lunation an instant falls in.
export function lunarMonthAt(ms) {
  let t = ms;
  for (let i = 0; i < 40 * 24; i++) {
    if (tithiIndex(t - H) === 29 && tithiIndex(t) === 0) break;
    t -= H;
  }
  let a = t - H;
  let b = t;
  while (b - a > MIN) {
    const mid = Math.floor((a + b) / 2);
    if (tithiIndex(mid) === 0) b = mid; else a = mid;
  }
  return amantaMonthAt(b);
}

// ---- the Panchang for one instant ----

export const TITHI_EN = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'];
export const TITHI_HI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा'];
export const VARA_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const VARA_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
export const NAKSHATRA_EN = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
export const NAKSHATRA_HI = ['अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती'];
export const YOGA_EN = ['Vishkumbha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
export const YOGA_HI = ['विष्कुम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इन्द्र', 'वैधृति'];
const KARANA_MOVABLE_EN = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
const KARANA_MOVABLE_HI = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि'];
const KARANA_FIXED_EN = ['Kimstughna', 'Shakuni', 'Chatushpada', 'Naga'];
const KARANA_FIXED_HI = ['किंस्तुघ्न', 'शकुनि', 'चतुष्पद', 'नाग'];
export const RASHI_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const RASHI_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
// Lunar month names, amanta (the month ends at Amavasya) and purnimanta (ends at Purnima).
export const MONTH_EN = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
export const MONTH_HI = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'];

export function tithiName(idx, lang) {
  const k = idx % 15;
  const list = lang === 'hi' ? TITHI_HI : TITHI_EN;
  if (k === 14) {
    if (idx < 15) return list[14];
    return lang === 'hi' ? 'अमावस्या' : 'Amavasya';
  }
  return list[k];
}

export function karanaName(idx, lang) {
  const hi = lang === 'hi';
  if (idx === 0) return hi ? KARANA_FIXED_HI[0] : KARANA_FIXED_EN[0];
  if (idx >= 57) return hi ? KARANA_FIXED_HI[idx - 56] : KARANA_FIXED_EN[idx - 56];
  return hi ? KARANA_MOVABLE_HI[(idx - 1) % 7] : KARANA_MOVABLE_EN[(idx - 1) % 7];
}

const sign = (lon) => Math.floor(lon / 30);

// The five limbs at an instant, with the moment each one ends after it.
export function panchangAt(ms, lat, lon, tz = TZ_IST) {
  const t = tithiIndex(ms);
  const n = nakshatraIndex(ms);
  const y = yogaIndex(ms);
  const k = karanaIndex(ms);
  const nakPos = siderealMoon(ms) % (360 / 27);
  return {
    tithi: { index: t, number: t + 1, paksha: t < 15 ? 'shukla' : 'krishna', endMs: nextChange(ms, tithiIndex) },
    nakshatra: { index: n, pada: Math.floor(nakPos / (360 / 108)) + 1, endMs: nextChange(ms, nakshatraIndex) },
    yoga: { index: y, endMs: nextChange(ms, yogaIndex) },
    karana: { index: k, endMs: nextChange(ms, karanaIndex) },
    moonRashi: sign(siderealMoon(ms)),
    sunRashi: sign(siderealSun(ms)),
    vara: new Date(ms + tz * H).getUTCDay(),
    lat,
    lon,
  };
}

// Rahukaal: an inauspicious eighth of the daylight, fixed by the weekday (1-based part of the day).
const RAHUKAAL_PART = [8, 2, 7, 5, 6, 4, 3];

export function rahukaal(vara, sunrise, sunset) {
  const seg = (sunset - sunrise) / 8;
  const start = sunrise + (RAHUKAAL_PART[vara] - 1) * seg;
  return { start: Math.round(start), end: Math.round(start + seg) };
}

// ---- cities (all on India Standard Time) ----

export const CITIES = [
  { slug: 'delhi', en: 'New Delhi', hi: 'नई दिल्ली', lat: 28.6139, lon: 77.209 },
  { slug: 'mumbai', en: 'Mumbai', hi: 'मुंबई', lat: 19.076, lon: 72.8777 },
  { slug: 'kolkata', en: 'Kolkata', hi: 'कोलकाता', lat: 22.5726, lon: 88.3639 },
  { slug: 'chennai', en: 'Chennai', hi: 'चेन्नई', lat: 13.0827, lon: 80.2707 },
  { slug: 'bengaluru', en: 'Bengaluru', hi: 'बेंगलुरु', lat: 12.9716, lon: 77.5946 },
  { slug: 'hyderabad', en: 'Hyderabad', hi: 'हैदराबाद', lat: 17.385, lon: 78.4867 },
  { slug: 'ahmedabad', en: 'Ahmedabad', hi: 'अहमदाबाद', lat: 23.0225, lon: 72.5714 },
  { slug: 'pune', en: 'Pune', hi: 'पुणे', lat: 18.5204, lon: 73.8567 },
  { slug: 'jaipur', en: 'Jaipur', hi: 'जयपुर', lat: 26.9124, lon: 75.7873 },
  { slug: 'lucknow', en: 'Lucknow', hi: 'लखनऊ', lat: 26.8467, lon: 80.9462 },
  { slug: 'varanasi', en: 'Varanasi', hi: 'वाराणसी', lat: 25.3176, lon: 82.9739 },
  { slug: 'patna', en: 'Patna', hi: 'पटना', lat: 25.5941, lon: 85.1376 },
  { slug: 'bhopal', en: 'Bhopal', hi: 'भोपाल', lat: 23.2599, lon: 77.4126 },
  { slug: 'chandigarh', en: 'Chandigarh', hi: 'चंडीगढ़', lat: 30.7333, lon: 76.7794 },
  { slug: 'guwahati', en: 'Guwahati', hi: 'गुवाहाटी', lat: 26.1445, lon: 91.7362 },
  { slug: 'ujjain', en: 'Ujjain', hi: 'उज्जैन', lat: 23.1765, lon: 75.7885 },
];

export const DEFAULT_CITY = CITIES[0];
export const cityBySlug = (slug) => CITIES.find((c) => c.slug === slug) || DEFAULT_CITY;

// ---- the calendar year: one record per civil day ----

// Civil day record for each date of a year at a city. Times are UTC ms.
// lun: index of the lunation the day falls in, taken at sunset; t: tithi index at sunrise, sunset and midnight.
export function yearDays(year, city = DEFAULT_CITY) {
  const moons = newMoons(Date.UTC(year - 1, 10, 1), Date.UTC(year + 1, 1, 1));
  const lunAt = (ms) => {
    let lo = 0;
    let hi = moons.length - 1;
    if (hi < 0 || ms < moons[0]) return -1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (moons[mid] <= ms) lo = mid; else hi = mid - 1;
    }
    return lo;
  };
  const days = [];
  for (let m = 1; m <= 12; m++) {
    const count = new Date(Date.UTC(year, m, 0)).getUTCDate();
    for (let d = 1; d <= count; d++) {
      const s = sunTimes(year, m, d, city.lat, city.lon);
      const nextMidnightIst = Date.UTC(year, m - 1, d + 1) - TZ_IST * H;
      days.push({
        y: year,
        m,
        d,
        iso: year + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'),
        sunrise: s.sunrise,
        sunset: s.sunset,
        vara: new Date(Date.UTC(year, m - 1, d)).getUTCDay(),
        lun: lunAt(s.sunset),
        karanaSunset: karanaIndex(s.sunset),
        t: {
          sunrise: tithiIndex(s.sunrise),
          noon: tithiIndex(s.noon),
          sunset: tithiIndex(s.sunset),
          midnight: tithiIndex(nextMidnightIst),
        },
      });
    }
  }
  return { days, moons, monthOfLunation: moons.map(amantaMonthAt) };
}

// The civil day on which a lunation's tithi falls. Looks at the reference time first, then sunrise, then sunset.
// When `avoidBhadra` is set, a day whose sunset falls in Bhadra (the Vishti karana) is passed over if another fits.
export function dayForTithi(cal, lunation, tithiNumber, ref = 'sunrise', avoidBhadra = false) {
  const want = tithiNumber - 1;
  const inLun = cal.days.filter((d) => d.lun === lunation);
  const clear = (d) => !avoidBhadra || !isVishti(d.karanaSunset);
  for (const key of [ref, 'sunrise', 'noon', 'sunset']) {
    const hit = inLun.find((d) => d.t[key] === want && clear(d));
    if (hit) return hit;
  }
  if (avoidBhadra) return dayForTithi(cal, lunation, tithiNumber, ref, false);
  return null;
}

// Vishti (Bhadra) is the seventh movable karana, repeated through the cycle.
const isVishti = (k) => k >= 1 && k <= 56 && (k - 1) % 7 === 6;

// Lunations that have at least one civil day in the year, each labelled by its amanta month.
export function lunationsOfYear(cal) {
  const seen = new Set();
  const out = [];
  for (const d of cal.days) {
    if (d.lun < 0 || seen.has(d.lun)) continue;
    seen.add(d.lun);
    out.push({ index: d.lun, startMs: cal.moons[d.lun], month: cal.monthOfLunation[d.lun] });
  }
  return out;
}

// Festival rules. month is the amanta month (0 = Chaitra); tithi is 1 to 30 (15 Purnima, 30 Amavasya,
// 16 to 29 are the Krishna paksha tithis, so Krishna 8 is tithi 23). ref is the time the tithi is read at:
// sunrise (udaya), noon (madhyahna), sunset (pradosha) or midnight (nishita).
export const FESTIVALS = [
  { key: 'vasant-panchami', en: 'Vasant Panchami', hi: 'वसंत पंचमी', month: 10, tithi: 5, ref: 'sunrise' },
  { key: 'maha-shivaratri', en: 'Maha Shivaratri', hi: 'महाशिवरात्रि', month: 10, tithi: 29, ref: 'midnight' },
  { key: 'holika-dahan', en: 'Holika Dahan', hi: 'होलिका दहन', month: 11, tithi: 15, ref: 'sunset', avoidBhadra: true },
  { key: 'holi', en: 'Holi (Rangwali)', hi: 'होली (रंगवाली)', after: 'holika-dahan', offset: 1 },
  { key: 'chaitra-navratri', en: 'Chaitra Navratri begins', hi: 'चैत्र नवरात्रि आरंभ', month: 0, tithi: 1, ref: 'sunrise' },
  { key: 'ram-navami', en: 'Ram Navami', hi: 'राम नवमी', month: 0, tithi: 9, ref: 'noon' },
  { key: 'hanuman-jayanti', en: 'Hanuman Jayanti (Purnima)', hi: 'हनुमान जयंती (पूर्णिमा)', month: 0, tithi: 15, ref: 'sunrise' },
  { key: 'akshaya-tritiya', en: 'Akshaya Tritiya', hi: 'अक्षय तृतीया', month: 1, tithi: 3, ref: 'noon' },
  { key: 'nirjala-ekadashi', en: 'Nirjala Ekadashi', hi: 'निर्जला एकादशी', month: 2, tithi: 11, ref: 'sunrise' },
  { key: 'devshayani-ekadashi', en: 'Devshayani Ekadashi', hi: 'देवशयनी एकादशी', month: 3, tithi: 11, ref: 'sunrise' },
  { key: 'guru-purnima', en: 'Guru Purnima', hi: 'गुरु पूर्णिमा', month: 3, tithi: 15, ref: 'sunrise' },
  { key: 'raksha-bandhan', en: 'Raksha Bandhan', hi: 'रक्षा बंधन', month: 4, tithi: 15, ref: 'sunrise' },
  { key: 'janmashtami', en: 'Janmashtami', hi: 'जन्माष्टमी', month: 4, tithi: 23, ref: 'midnight' },
  { key: 'ganesh-chaturthi', en: 'Ganesh Chaturthi', hi: 'गणेश चतुर्थी', month: 5, tithi: 4, ref: 'noon' },
  { key: 'sharad-navratri', en: 'Sharad Navratri begins', hi: 'शारदीय नवरात्रि आरंभ', month: 6, tithi: 1, ref: 'sunrise' },
  { key: 'sharad-purnima', en: 'Sharad Purnima', hi: 'शरद पूर्णिमा', month: 6, tithi: 15, ref: 'sunrise' },
  { key: 'karva-chauth', en: 'Karva Chauth', hi: 'करवा चौथ', month: 6, tithi: 19, ref: 'sunset' },
  { key: 'dhanteras', en: 'Dhanteras', hi: 'धनतेरस', month: 6, tithi: 28, ref: 'sunset' },
  { key: 'dussehra', en: 'Dussehra (Vijayadashami)', hi: 'दशहरा (विजयादशमी)', month: 6, tithi: 10, ref: 'sunset' },
  { key: 'diwali', en: 'Diwali (Lakshmi Puja)', hi: 'दीपावली (लक्ष्मी पूजा)', month: 6, tithi: 30, ref: 'sunset' },
  { key: 'govardhan-puja', en: 'Govardhan Puja', hi: 'गोवर्धन पूजा', month: 7, tithi: 1, ref: 'sunrise' },
  { key: 'bhai-dooj', en: 'Bhai Dooj', hi: 'भाई दूज', month: 7, tithi: 2, ref: 'sunrise' },
  { key: 'dev-uthani-ekadashi', en: 'Dev Uthani Ekadashi', hi: 'देवोत्थानी एकादशी', month: 7, tithi: 11, ref: 'sunrise' },
];

// Sankranti: the instant the sun enters a sidereal sign (0 Mesha ... 11 Meena). Returns UTC ms.
export function sankrantiIn(year, signIndex) {
  const inSign = (ms) => Math.floor(siderealSun(ms) / 30) === signIndex;
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  for (let t = start + DAY; t <= end; t += DAY) {
    if (inSign(t) && !inSign(t - DAY)) {
      let a = t - DAY;
      let b = t;
      while (b - a > MIN) {
        const mid = Math.floor((a + b) / 2);
        if (inSign(mid)) b = mid; else a = mid;
      }
      return b;
    }
  }
  return null;
}

// The festival dates of a year at a city. Each entry has a civil date (iso) and its lunar label.
export function festivalsOfYear(year, city = DEFAULT_CITY) {
  const cal = yearDays(year, city);
  const lunations = lunationsOfYear(cal);
  const out = [];
  const byKey = {};
  for (const f of FESTIVALS) {
    let day = null;
    let month = f.month;
    let tithi = f.tithi;
    if (f.after) {
      const base = byKey[f.after];
      if (base) {
        day = cal.days.find((x) => x.iso === shiftIso(base.iso, f.offset)) || null;
        month = base.month;
        tithi = base.tithi;
      }
    } else {
      const lun = lunations.find((l) => l.month === f.month);
      if (lun) day = dayForTithi(cal, lun.index, f.tithi, f.ref, Boolean(f.avoidBhadra));
    }
    if (!day) continue;
    const entry = { key: f.key, en: f.en, hi: f.hi, iso: day.iso, weekday: day.vara, month, tithi, sunrise: day.sunrise, sunset: day.sunset };
    byKey[f.key] = entry;
    out.push(entry);
  }
  for (const sign of [9, 0]) {
    const ms = sankrantiIn(year, sign);
    if (ms) {
      const iso = istIso(ms);
      out.push({ key: sign === 9 ? 'makar-sankranti' : 'mesha-sankranti', en: sign === 9 ? 'Makar Sankranti' : 'Mesha Sankranti (Baisakhi)', hi: sign === 9 ? 'मकर संक्रांति' : 'मेष संक्रांति (बैसाखी)', iso, weekday: new Date(ms + TZ_IST * H).getUTCDay(), sunrise: null, sunset: null });
    }
  }
  out.sort((a, b) => a.iso.localeCompare(b.iso));
  return out;
}

// One civil day per occurrence of a tithi: the run of days on which it is present at sunrise, noon or sunset.
// Within a run the day with the tithi at sunrise is taken, then noon, then sunset.
function occurrenceDays(cal, tithiNumber) {
  const want = tithiNumber - 1;
  const out = [];
  let run = [];
  const flush = () => {
    if (!run.length) return;
    const pick = run.find((d) => d.t.sunrise === want) || run.find((d) => d.t.noon === want) || run[0];
    out.push(pick);
    run = [];
  };
  for (const d of cal.days) {
    const present = d.t.sunrise === want || d.t.noon === want || d.t.sunset === want;
    if (present) run.push(d); else flush();
  }
  flush();
  return out;
}

// Purnima, Amavasya and both Ekadashis of each year at a city.
export function moonDaysOfYear(year, city = DEFAULT_CITY) {
  const cal = yearDays(year, city);
  const out = [];
  for (const [tithi, kind] of [[11, 'shukla-ekadashi'], [15, 'purnima'], [26, 'krishna-ekadashi'], [30, 'amavasya']]) {
    for (const day of occurrenceDays(cal, tithi)) {
      out.push({ kind, iso: day.iso, weekday: day.vara, month: cal.monthOfLunation[day.lun], tithi });
    }
  }
  out.sort((a, b) => a.iso.localeCompare(b.iso));
  return out;
}

function shiftIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// The civil date (India) of a UTC instant.
export function istIso(ms) {
  return new Date(ms + TZ_IST * H).toISOString().slice(0, 10);
}

// The full Panchang for one civil day at a city, as shown on the daily page.
export function panchangForDay(y, m, d, city = DEFAULT_CITY) {
  const s = sunTimes(y, m, d, city.lat, city.lon);
  const p = panchangAt(s.sunrise, city.lat, city.lon);
  return {
    ...p,
    sunrise: s.sunrise,
    sunset: s.sunset,
    rahukaal: rahukaal(p.vara, s.sunrise, s.sunset),
  };
}

// Local clock time (HH:MM, India) for a UTC instant.
export function istClock(ms) {
  const d = new Date(ms + TZ_IST * H);
  return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
}
