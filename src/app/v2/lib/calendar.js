// Add-to-calendar for v2. Everything is an all-day entry: exhibition dates have no time,
// and event times are free text ("6-9pm"), so they go in the title rather than being parsed.
// Pure functions, shared by the date popover (browser) and the .ics route (server).

// Same as the root layout's metadataBase. Links point at /show/ like the share button does.
const SITE = "https://artboard.info";

// "2026-12-11" -> "20261211"
const compact = (d) => d.slice(0, 10).replace(/-/g, "");

// All-day end dates are exclusive in both Google and iCalendar, so the last day + 1
function dayAfter(d) {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

// The choices offered for an exhibition: its opening day, its closing day, or the whole run
export function exhibitionOptions(show) {
  const base = {
    location: show.locationName ?? "",
    details: `${SITE}/show/${show.slug}`,
  };
  const ics = (date) => `/v2/ics?show=${encodeURIComponent(show.slug)}&date=${date}`;
  const options = [];
  if (show.StartDate) {
    options.push({ key: "opening", label: "Opening day", title: `${show.Event} (Opening)`, start: show.StartDate, end: show.StartDate, icsHref: ics("opening"), ...base });
  }
  if (show.EndDate) {
    options.push({ key: "closing", label: "Closing day", title: `${show.Event} (Closing)`, start: show.EndDate, end: show.EndDate, icsHref: ics("closing"), ...base });
  }
  if (show.StartDate && show.EndDate && show.StartDate !== show.EndDate) {
    options.push({ key: "run", label: "Whole run", title: show.Event, start: show.StartDate, end: show.EndDate, icsHref: ics("run"), ...base });
  }
  return options;
}

// "Opening Reception: Victor Reyes (6 - 9 PM)": the exhibition's name, since an event
// title alone is often generic once it's sitting in someone's calendar
export function eventTitle(event) {
  const name = event.relatedShow && !event.title.includes(event.relatedShow) ? `${event.title}: ${event.relatedShow}` : event.title;
  return event.time ? `${name} (${event.time})` : name;
}

export function eventOptions(event) {
  return [
    {
      key: "event",
      label: null,
      title: eventTitle(event),
      start: event.date,
      end: event.date,
      location: event.locationName ?? "",
      details: event.url ?? (event.relatedShowSlug ? `${SITE}/show/${event.relatedShowSlug}` : ""),
      icsHref: `/v2/ics?event=${encodeURIComponent(event._id)}`,
    },
  ];
}

export function googleCalendarUrl({ title, start, end, location, details }) {
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", title);
  url.searchParams.set("dates", `${compact(start)}/${compact(dayAfter(end))}`);
  if (location) url.searchParams.set("location", location);
  if (details) url.searchParams.set("details", details);
  url.searchParams.set("ctz", "America/Los_Angeles");
  return url.toString();
}

// iCalendar text values escape backslashes, semicolons, commas and newlines (RFC 5545 3.3.11)
const escapeText = (s = "") =>
  String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Lines longer than 75 octets are folded onto continuation lines starting with a space
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

// One all-day VEVENT. uid should be stable for the same entry, so re-adding updates it.
export function icsFile({ uid, title, start, end, location, details }) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Art Board//Bay Area Art Listings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}@artboard.info`,
    `DTSTAMP:${stamp()}`,
    `DTSTART;VALUE=DATE:${compact(start)}`,
    `DTEND;VALUE=DATE:${compact(dayAfter(end))}`,
    `SUMMARY:${escapeText(title)}`,
    location && `LOCATION:${escapeText(location)}`,
    details && `DESCRIPTION:${escapeText(details)}`,
    details?.startsWith("http") && `URL:${details}`,
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.map(fold).join("\r\n") + "\r\n";
}
