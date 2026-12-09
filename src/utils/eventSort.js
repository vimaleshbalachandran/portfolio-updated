const MONTH_INDEX = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Parses flexible event date strings (e.g. "Dec 2025", "Sept 2026", "2026-03-15", "02/2026")
 * into a UTC timestamp for chronological sorting. Undated/unparseable values sort last.
 */
export function parseEventTimestamp(rawDate) {
  const text = String(rawDate || '').trim();
  if (!text) return Number.POSITIVE_INFINITY;

  // ISO-like YYYY-MM or YYYY-MM-DD
  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Math.min(11, Math.max(0, Number(isoMatch[2]) - 1));
    const day = Math.min(31, Math.max(1, Number(isoMatch[3] || 1)));
    return Date.UTC(year, month, day);
  }

  // Numeric MM/YYYY or MM-YYYY
  const monthYearMatch = text.match(/^(\d{1,2})[-/](\d{4})$/);
  if (monthYearMatch) {
    const month = Math.min(11, Math.max(0, Number(monthYearMatch[1]) - 1));
    const year = Number(monthYearMatch[2]);
    return Date.UTC(year, month, 1);
  }

  // Month name + 4-digit year (with optional day)
  const yearMatch = text.match(/\b((?:19|20)\d{2})\b/);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    let month = 0;
    let foundMonth = false;
    for (const token of tokens) {
      if (Object.hasOwn(MONTH_INDEX, token)) {
        month = MONTH_INDEX[token];
        foundMonth = true;
        break;
      }
    }

    let day = 1;
    if (foundMonth) {
      for (const token of tokens) {
        if (/^\d{1,2}$/.test(token)) {
          const n = Number(token);
          if (n >= 1 && n <= 31) {
            day = n;
            break;
          }
        }
      }
      return Date.UTC(year, month, day);
    }

    return Date.UTC(year, 0, 1);
  }

  const fallback = Date.parse(text);
  return Number.isFinite(fallback) ? fallback : Number.POSITIVE_INFINITY;
}

export function compareEventsChronologically(a, b) {
  const tsA = parseEventTimestamp(a?.date);
  const tsB = parseEventTimestamp(b?.date);
  if (tsA !== tsB) return tsA - tsB;

  const orderA = Number.isFinite(Number(a?.sortOrder)) ? Number(a.sortOrder) : 100;
  const orderB = Number.isFinite(Number(b?.sortOrder)) ? Number(b.sortOrder) : 100;
  if (orderA !== orderB) return orderA - orderB;

  return Number(a?.id || 0) - Number(b?.id || 0);
}

export function sortEventsChronologically(events) {
  return [...(Array.isArray(events) ? events : [])].sort(compareEventsChronologically);
}
