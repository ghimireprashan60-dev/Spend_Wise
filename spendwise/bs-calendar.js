
/* BS 2000-2099 month-day data from bright-office/date-np; see CALENDAR-DATA-LICENSE.txt. */
(function (global) {
  "use strict";
  const DAY_MS = 86400000;
  const MIN_BS_YEAR = 2000;
  const MAX_BS_YEAR = 2099;
  const MONTH_NAMES = Object.freeze([
    "\u0935\u0948\u0936\u093e\u0916", "\u091c\u0947\u0920", "\u0905\u0938\u093e\u0930", "\u0938\u093e\u0909\u0928",
    "\u092d\u0926\u094c", "\u0905\u0938\u094b\u091c", "\u0915\u093e\u0930\u094d\u0924\u093f\u0915", "\u092e\u0902\u0938\u093f\u0930",
    "\u092a\u0941\u0937", "\u092e\u093e\u0918", "\u092b\u093e\u0917\u0941\u0928", "\u091a\u0948\u0924"
  ]);
  const WEEKDAYS = Object.freeze([
    "\u0906\u0907\u0924", "\u0938\u094b\u092e", "\u092e\u0902\u0917\u0932", "\u092c\u0941\u0927",
    "\u092c\u093f\u0939\u093f", "\u0936\u0941\u0915\u094d\u0930", "\u0936\u0928\u093f"
  ]);
  const NEPALI_DIGITS = Object.freeze([
    "\u0966", "\u0967", "\u0968", "\u0969", "\u096a",
    "\u096b", "\u096c", "\u096d", "\u096e", "\u096f"
  ]);
  const MONTH_DAYS = {
  "2000": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2001": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2002": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2003": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2004": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2005": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2006": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2007": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2008": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    29,
    31
  ],
  "2009": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2010": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2011": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2012": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    30,
    30
  ],
  "2013": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2014": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2015": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2016": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    30,
    30
  ],
  "2017": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2018": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2019": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2020": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2021": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2022": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    30
  ],
  "2023": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2024": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2025": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2026": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2027": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2028": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2029": [
    31,
    31,
    32,
    31,
    32,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2030": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2031": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2032": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2033": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2034": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2035": [
    30,
    32,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    29,
    31
  ],
  "2036": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2037": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2038": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2039": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    30,
    30
  ],
  "2040": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2041": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2042": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2043": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    30,
    30
  ],
  "2044": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2045": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2046": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2047": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2048": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2049": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    30
  ],
  "2050": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2051": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2052": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2053": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    30
  ],
  "2054": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2055": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2056": [
    31,
    31,
    32,
    31,
    32,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2057": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2058": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2059": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2060": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2061": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2062": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    29,
    30,
    29,
    31
  ],
  "2063": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2064": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2065": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2066": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    29,
    31
  ],
  "2067": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2068": [
    31,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2069": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2070": [
    31,
    31,
    31,
    32,
    31,
    31,
    29,
    30,
    30,
    29,
    30,
    30
  ],
  "2071": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2072": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2073": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2074": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2075": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2076": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    30
  ],
  "2077": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2078": [
    31,
    31,
    31,
    32,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2079": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2080": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    30
  ],
  "2081": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2082": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2083": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2084": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ],
  "2085": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    29,
    31
  ],
  "2086": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2087": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2088": [
    30,
    31,
    32,
    32,
    30,
    31,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2089": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2090": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2091": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2092": [
    30,
    31,
    32,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2093": [
    30,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2094": [
    31,
    31,
    32,
    31,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2095": [
    31,
    31,
    32,
    31,
    31,
    31,
    30,
    29,
    30,
    30,
    30,
    30
  ],
  "2096": [
    30,
    31,
    32,
    32,
    31,
    30,
    30,
    29,
    30,
    29,
    30,
    30
  ],
  "2097": [
    31,
    32,
    31,
    31,
    31,
    30,
    30,
    30,
    29,
    30,
    30,
    30
  ],
  "2098": [
    31,
    31,
    32,
    31,
    31,
    31,
    29,
    30,
    29,
    30,
    29,
    31
  ],
  "2099": [
    31,
    32,
    31,
    32,
    31,
    30,
    30,
    30,
    29,
    29,
    30,
    31
  ]
};
  const MONTHS = [];
  let totalDays = 0;
  for (let year = MIN_BS_YEAR; year <= MAX_BS_YEAR; year += 1) {
    const lengths = MONTH_DAYS[year];
    if (!lengths || lengths.length !== 12) throw new Error("Incomplete Bikram Sambat calendar data for " + year);
    for (let month = 0; month < 12; month += 1) {
      MONTHS.push({ year, month, startDay: totalDays, days: lengths[month] });
      totalDays += lengths[month];
    }
  }
  const anchorMonth = MONTHS.find((entry) => entry.year === 2083 && entry.month === 0);
  if (!anchorMonth) throw new Error("Bikram Sambat conversion anchor is missing.");
  const AD_ANCHOR_DAY = Math.floor(Date.UTC(2026, 3, 14) / DAY_MS);
  const DIGIT_PATTERN = /[0-9]/g;

  function readDateParts(value) {
    let year;
    let month;
    let day;
    if (value instanceof Date && Number.isFinite(value.getTime())) {
      year = value.getFullYear();
      month = value.getMonth();
      day = value.getDate();
    } else if (typeof value === "string") {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return null;
      year = Number(match[1]);
      month = Number(match[2]) - 1;
      day = Number(match[3]);
    } else {
      return null;
    }
    if (year < 100 || year > 9999 || month < 0 || month > 11 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month, day));
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) return null;
    return { year, month, day };
  }

  function toBikramSambat(value) {
    const parts = readDateParts(value);
    if (!parts) return null;
    const adDay = Math.floor(Date.UTC(parts.year, parts.month, parts.day) / DAY_MS);
    const absoluteDay = anchorMonth.startDay + adDay - AD_ANCHOR_DAY;
    if (absoluteDay < 0 || absoluteDay >= totalDays) return null;
    let low = 0;
    let high = MONTHS.length - 1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const entry = MONTHS[middle];
      if (absoluteDay < entry.startDay) high = middle - 1;
      else if (absoluteDay >= entry.startDay + entry.days) low = middle + 1;
      else return { year: entry.year, month: entry.month, day: absoluteDay - entry.startDay + 1 };
    }
    return null;
  }

  function toNepaliDigits(value) {
    return String(value).replace(DIGIT_PATTERN, (digit) => NEPALI_DIGITS[Number(digit)]);
  }

  function formatGregorianFallback(parts) {
    if (!parts) return "AD date unavailable (BS unavailable)";
    const month = String(parts.month + 1).padStart(2, "0");
    const day = String(parts.day).padStart(2, "0");
    return "AD " + parts.year + "-" + month + "-" + day + " (BS unavailable)";
  }

  function formatDate(value) {
    const parts = readDateParts(value);
    const nepaliDate = toBikramSambat(value);
    if (!nepaliDate) return formatGregorianFallback(parts);
    return toNepaliDigits(nepaliDate.day) + " " + MONTH_NAMES[nepaliDate.month] + " " + toNepaliDigits(nepaliDate.year);
  }

  function formatShortDate(value) {
    const parts = readDateParts(value);
    const nepaliDate = toBikramSambat(value);
    if (!nepaliDate) return formatGregorianFallback(parts);
    return toNepaliDigits(nepaliDate.day) + " " + MONTH_NAMES[nepaliDate.month];
  }

  function formatDayNumber(value) {
    const parts = readDateParts(value);
    const nepaliDate = toBikramSambat(value);
    return nepaliDate ? toNepaliDigits(nepaliDate.day) : (parts ? "AD " + parts.day : "AD");
  }

  function formatWeekday(value) {
    const parts = readDateParts(value);
    if (!parts) return "";
    return WEEKDAYS[new Date(Date.UTC(parts.year, parts.month, parts.day)).getUTCDay()];
  }

  global.BikramSambat = Object.freeze({
    convert: toBikramSambat,
    formatDate,
    formatShortDate,
    formatDayNumber,
    formatWeekday,
    toNepaliDigits,
    supportedRange: "BS 2000-2099"
  });
})(window);
