// Pacific Time clock and venue-hours parsing for the phone line.
// Venue hours are free-text strings synced from Google ("Friday: 11:00 AM – 6:00 PM",
// "Thursday: 11:00 – 6:00 PM", "Closed", "Open 24 hours") or typed by hand ("10AM - 5PM").
// The phone line needs real times so it can say "open until 6" and skip venues that have
// already closed, which the site's plain open/closed check can't do.

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Today's date, weekday and minutes since midnight in Pacific Time
export function nowPT(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  const ymd = `${parts.year}-${parts.month}-${parts.day}`;
  return { ymd, dayName: dayName(ymd), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function addDays(ymd, n) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function dayName(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

// "11:00 AM – 6:00 PM", "11:00 – 6:00 PM", "10AM - 5PM", "6 PM – 1 AM". \s covers the
// narrow no-break and thin spaces Google uses.
const RANGE =
  /(\d{1,2})(?::(\d{2}))?(?:\s*([AaPp])\.?[Mm]\.?)?\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?(?:\s*([AaPp])\.?[Mm]\.?)?/g;

const toMinutes = (h, m, ap) => ((Number(h) % 12) + (ap === "p" ? 12 : 0)) * 60 + Number(m || 0);

// One day's hours as { closed }, { appointment }, { ranges: [{ open, close }] } in minutes
// since midnight (close can pass 1440 for late nights), or null when unknown or unreadable.
export function parseDayHours(raw) {
  if (!raw || typeof raw !== "string") return null;
  const text = raw.replace(/^[A-Za-z]+day:\s*/, "").trim();
  if (/closed/i.test(text)) return { closed: true };
  if (/24 hours/i.test(text)) return { ranges: [{ open: 0, close: 1440 }] };
  if (/appointment/i.test(text)) return { appointment: true };

  const ranges = [];
  for (const [, sh, sm, sAp, eh, em, eAp] of text.matchAll(RANGE)) {
    let endAp = eAp?.toLowerCase();
    let startAp = sAp?.toLowerCase();
    if (!endAp && !startAp) {
      // No AM/PM at all: read 7–11 as morning openings and the close as afternoon
      startAp = Number(sh) >= 7 && Number(sh) < 12 ? "a" : "p";
      endAp = "p";
    }
    endAp ??= startAp;
    if (!startAp) {
      // "11:00 – 6:00 PM": the start shares the end's AM/PM unless that puts it after the end
      startAp = toMinutes(sh, sm, endAp) > toMinutes(eh, em, endAp) ? "a" : endAp;
    }
    const open = toMinutes(sh, sm, startAp);
    let close = toMinutes(eh, em, endAp);
    if (close <= open) close += 1440;
    ranges.push({ open, close });
  }
  return ranges.length ? { ranges } : null;
}

// The opening hours a caller should hear about on `day`: the first range that still has at
// least `minLeft` minutes to go after `fromMinutes`, or null if the venue isn't open then.
export function nextOpening(hours, day, fromMinutes = 0, minLeft = 30) {
  const parsed = parseDayHours(hours?.[day]);
  if (!parsed?.ranges) return null;
  return parsed.ranges.find((r) => r.close - fromMinutes >= minLeft) ?? null;
}
