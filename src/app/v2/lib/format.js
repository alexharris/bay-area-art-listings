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

// "2027-01-08" as "Friday, January 8th", for the day headings in the Events list
export function dayHeading(date) {
  const d = new Date(`${date}T12:00:00`);
  const n = d.getDate();
  const suffix = n >= 11 && n <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th");
  return `${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${suffix}`;
}

export function href(url) {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

// A venue's Instagram handle. Sanity holds a mix of "sfmoma", "@sfmoma", "/sfmoma/" and
// full web addresses; anything that isn't a handle after tidying is left out.
export function instagramHandle(value) {
  const handle = value
    ?.trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/[?#].*$/, "")
    .replace(/^[@/]+|\/+$/g, "");
  return handle && /^[\w.]+$/.test(handle) ? handle : null;
}

// Each section's colour: the shape on its active tab, and its dots on the map. `open` is for open today
// (or an event today), `closed` a paler tint of it. The pair is at least 2:1 apart in
// lightness, so it shows without colour vision too. `bar` is the filter bar's background,
// lighter still: on the map it would be hard to tell from the grey dots.
export const SECTION_COLORS = {
  exhibitions: { open: "#DB1F1F", closed: "#F9C9C7", bar: "#FDE9E8" },
  events: { open: "#008837", closed: "#BDE5CA", bar: "#E4F5EA" },
  locations: { open: "#0057E0", closed: "#C3D9FB", bar: "#E7F0FE" },
};

// The dots for a map whose legend says Exhibition, Event or Location
export const DOT_COLORS = {
  inactive: "#D4D4D4", // venues with no exhibitions listed
  highlight: "#E020F0", // the venue a page is about, or the "View in Map" one
};
const LABEL_SECTION = { Exhibition: "exhibitions", Event: "events", Location: "locations" };
export const mapSection = (label) => LABEL_SECTION[label] ?? "locations";
export const mapColors = (label) => ({ ...DOT_COLORS, ...SECTION_COLORS[mapSection(label)] });
export const dotColor = (p, colors) => (p.inactive ? colors.inactive : p.open ? colors.open : colors.closed);

// Exhibition filters shown in the FILTERS panel
export const todayLA = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

function daysUntil(dateString) {
  const ms = new Date(`${dateString}T00:00:00`) - new Date(`${todayLA()}T00:00:00`);
  return Math.ceil(ms / 86400000);
}

// On every tab. ctx.starred: this device's starred ids (see lib/stars), passed in by Browse
const STARRED = { key: "starred", label: "Starred", test: (i, ctx) => ctx.starred.has(i._id) };

export const EXHIBITION_FILTERS = [
  { key: "hasEvents", label: "Has Events", test: (l) => l.openingDates.some((d) => d >= todayLA()) },
  { key: "onViewToday", label: "On View Today", test: (l) => l.isOnViewToday },
  { key: "endingSoon", label: "Ending Soon", test: (l) => { const d = daysUntil(l.EndDate); return d >= 0 && d <= 7; } },
  { key: "comingUp", label: "Coming Up", test: (l) => l.StartDate > todayLA() },
  STARRED,
];

export const FURTHER = { key: "further", label: "Further Triennial", test: (l) => hasTag(l, "further2027") };
export const SFAW = { key: "sfaw", label: "SF Art Week", test: (l) => !!l.sfawUrl };

// Featured-program chips (yellow), shown at the top of the Filters column. An event
// matches through the exhibition it belongs to (see toEvent in lib/data)
export const FEATURED_FILTERS = [FURTHER, SFAW];

// Events have no type in Sanity, so an opening is told by its title: "opening" (but not
// "opening hours"), or a reception or preview within a week of its show's first day.
export function isOpening({ title, date, showStart }) {
  const t = title ?? "";
  if (/opening(?! hours)/i.test(t)) return true;
  if (!/reception|preview/i.test(t) || /closing|press/i.test(t) || !showStart) return false;
  return Math.abs(Date.parse(date) - Date.parse(showStart)) <= 7 * 86400000;
}

// Likewise for closings, talks and tours (walkthroughs included, neighborhood art walks not)
const isClosing = (e) => /\bclosing\b(?! hours)/i.test(e.title ?? "");
const isTalk = (e) =>
  /\btalks?\b|conversation|lecture|\bpanel\b|discussion|roundtable|symposium|\breadings?\b|q\s?&\s?a/i.test(e.title ?? "");
const isTour = (e) => /\btours?\b|\bwalk[\s-]?throughs?\b/i.test(e.title ?? "");

// Event filters
export const EVENT_FILTERS = [
  { key: "happeningToday", label: "Happening Today", test: (e) => e.date === todayLA() },
  { key: "openings", label: "Openings", test: isOpening },
  { key: "closings", label: "Closings", test: isClosing },
  { key: "talks", label: "Talks", test: isTalk },
  { key: "tours", label: "Tours", test: isTour },
  STARRED,
];

// The FILTERS column for each tab
export const TAB_FILTERS = { exhibitions: EXHIBITION_FILTERS, events: EVENT_FILTERS, locations: [STARRED] };

// Every filter a tab offers, featured programs first (venues don't belong to those)
export const featuredFor = (tab) => (tab === "locations" ? [] : FEATURED_FILTERS);
export const filtersFor = (tab) => [...featuredFor(tab), ...TAB_FILTERS[tab]];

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
