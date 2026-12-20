import { DAYS_OF_WEEK_DISPLAY, formatDate, getTodayName } from "@/utils/shared";
import { hasTag } from "@/utils/filters";

export const arial = "font-[Arial,Helvetica,sans-serif]";

export function dateRange(start, end) {
  return `${formatDate(start)} - ${formatDate(end)}`;
}

export function eventDate(event) {
  return event.time ? `${formatDate(event.date)}, ${event.time}` : formatDate(event.date);
}

// "Friday: 11:00 AM – 9:00 PM", from a venue's day-of-week hours object
export function todaysHours(hours) {
  if (!hours) return null;
  const day = getTodayName();
  const raw = hours[day];
  if (!raw) return null;
  return `${day}: ${raw.replace(`${day}:`, "").trim()}`;
}

// The whole week, Monday first, as [day, hours, isToday]. Days with no hours given are
// left out; null when there are none at all.
export function weeklyHours(hours) {
  if (!hours) return null;
  const today = getTodayName();
  const rows = DAYS_OF_WEEK_DISPLAY.filter((day) => hours[day]).map((day) => [
    day,
    hours[day].replace(`${day}:`, "").trim(),
    day === today,
  ]);
  return rows.length ? rows : null;
}

// Whether a venue's hours say it's open today (Pacific Time). Unknown hours count as not open.
export function isOpenToday(hours) {
  const day = new Date().toLocaleDateString("en-US", { weekday: "long", timeZone: "America/Los_Angeles" });
  const raw = hours?.[day];
  return Boolean(raw) && !raw.toLowerCase().includes("closed");
}

export function displayUrl(url) {
  return url?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? null;
}

export function href(url) {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

// Exhibition filters shown in the FILTERS panel
export const todayLA = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

function daysUntil(dateString) {
  const ms = new Date(`${dateString}T00:00:00`) - new Date(`${todayLA()}T00:00:00`);
  return Math.ceil(ms / 86400000);
}

export const EXHIBITION_FILTERS = [
  { key: "hasEvents", label: "Has Events", test: (l) => l.openingDates.some((d) => d >= todayLA()) },
  { key: "onViewToday", label: "On View Today", test: (l) => l.isOnViewToday },
  { key: "endingSoon", label: "Ending Soon", test: (l) => { const d = daysUntil(l.EndDate); return d >= 0 && d <= 7; } },
  { key: "comingUp", label: "Coming Up", test: (l) => l.StartDate > todayLA() },
  // ctx.starred: this device's starred ids (see lib/stars), passed in by Browse
  { key: "starred", label: "Starred", test: (l, ctx) => ctx.starred.has(l._id) },
];

export const FURTHER = { key: "further", label: "Further Triennial", test: (l) => hasTag(l, "further2027") };
export const SFAW = { key: "sfaw", label: "SF Art Week", test: (l) => !!l.sfawUrl };

// Featured-program chips (yellow), shown above the County and Filters columns on Exhibitions
export const FEATURED_FILTERS = [FURTHER, SFAW];

// Event filters, matching the original app's Events view
export const EVENT_FILTERS = [
  { key: "happeningToday", label: "Happening Today", test: (e) => e.date === todayLA() },
  { key: "openings", label: "Openings", test: (e) => /opening/i.test(e.title ?? "") },
];

// The FILTERS column for each tab (Locations has none)
export const TAB_FILTERS = { exhibitions: EXHIBITION_FILTERS, events: EVENT_FILTERS, locations: [] };

// Date ranges for the CALENDAR pane, mirroring the original app's "When" picker.
// Ranges are inclusive YYYY-MM-DD strings in Pacific Time.
function laToday() {
  const [y, m, d] = todayLA().split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const DATE_PRESETS = [
  { key: "anytime", label: "Anytime", range: () => null },
  {
    key: "next7",
    label: "Next 7 Days",
    range: () => {
      const t = laToday();
      return { from: todayLA(), to: ymdLocal(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 7)) };
    },
  },
  {
    key: "thismonth",
    label: "This Month",
    range: () => {
      const t = laToday();
      return { from: ymdLocal(new Date(t.getFullYear(), t.getMonth(), 1)), to: ymdLocal(new Date(t.getFullYear(), t.getMonth() + 1, 0)) };
    },
  },
  {
    key: "nextmonth",
    label: "Next Month",
    range: () => {
      const t = laToday();
      return { from: ymdLocal(new Date(t.getFullYear(), t.getMonth() + 1, 1)), to: ymdLocal(new Date(t.getFullYear(), t.getMonth() + 2, 0)) };
    },
  },
];

function ymdLocal(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Exhibitions match when their run overlaps the range; events when their date falls in it
export function inDateRange(tab, item, range) {
  if (!range) return true;
  if (tab === "exhibitions") return item.StartDate <= range.to && item.EndDate >= range.from;
  if (tab === "events") return item.date >= range.from && item.date <= range.to;
  return true;
}
