// Turns listing data into sentences that sound right read aloud by text-to-speech.
import { addDays } from "./hours.js";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// 1080 -> "6 PM", 690 -> "11:30 AM", 0 -> "midnight"
export function spokenTime(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m === 0) return "midnight";
  if (m === 720) return "noon";
  const h = Math.floor(m / 60);
  const min = m % 60;
  const h12 = h % 12 || 12;
  return `${h12}${min ? `:${String(min).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export function spokenDate(ymd) {
  const [, month, day] = ymd.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

// "9 4 6 1 2", so the voice reads digits and not "ninety-four thousand..."
export const spokenZip = (zip) => zip.split("").join(" ");

// Titles use "|" and "/" as separators, which the voice reads as "vertical bar" or "slash"
export function spokenTitle(title) {
  return (title ?? "Untitled")
    .replace(/\s*[|/]\s*/g, ", ")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

const STREET_WORDS = {
  st: "Street", ave: "Avenue", av: "Avenue", blvd: "Boulevard", dr: "Drive", rd: "Road",
  ln: "Lane", ct: "Court", pl: "Place", hwy: "Highway", pkwy: "Parkway", sq: "Square",
  ter: "Terrace", cir: "Circle", ste: "Suite", fl: "Floor",
};
const DIRECTIONS = { n: "North", s: "South", e: "East", w: "West" };

// "770 W Grand Ave B, Oakland, CA 94612, USA" -> "770 West Grand Avenue B"
export function spokenStreet(address) {
  if (!address) return null;
  const street = address.split(",")[0].trim();
  const words = street.split(/\s+/);
  return words
    .map((word, i) => {
      const key = word.replace(/\.$/, "").toLowerCase();
      if (word.startsWith("#")) return `number ${word.slice(1)}`;
      // A lone N/S/E/W after the house number is a direction: "W Grand Ave", "Highway S"
      if (DIRECTIONS[key] && i > 0) return DIRECTIONS[key];
      // Street words only after the street name, so "St Helena" at the start stays as is
      if (STREET_WORDS[key] && i > 1) return STREET_WORDS[key];
      return word;
    })
    .join(" ");
}

// A show's description, cleaned up for reading aloud: no "+++" preview marker, a space
// after every sentence (some run together, as in "form.The"), and cut at a sentence end if
// it's very long, since Twilio won't speak more than about 4,000 characters at once.
const MAX_DESCRIPTION = 2500;
export function spokenDescription(text) {
  let out = (text ?? "")
    .replace(/\+\+\+/g, " ")
    .replace(/([.!?])(?=[A-Z])/g, "$1 ")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
  if (out.length > MAX_DESCRIPTION) {
    const cut = out.slice(0, MAX_DESCRIPTION);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    out = end > 0 ? cut.slice(0, end + 1) : cut;
  }
  return out;
}

function distancePhrase(item) {
  if (item.inZip || item.miles == null) return "";
  if (item.miles < 1) return "Less than a mile away. ";
  const miles = Math.round(item.miles);
  return `About ${miles} ${miles === 1 ? "mile" : "miles"} away. `;
}

function hoursPhrase(item, when, nowMinutes) {
  const { open, close } = item.open;
  if (close - open >= 1440) return `Open all day ${when}.`;
  if (when === "today" && nowMinutes >= open) return `Open until ${spokenTime(close)} today.`;
  return `Open ${when} from ${spokenTime(open)} to ${spokenTime(close)}.`;
}

function runPhrase(item, day, when) {
  if (item.end === day) return item.end === item.start ? "One day only." : `${when === "today" ? "Today" : "Tomorrow"} is the last day.`;
  if (item.start === day) return `It opens ${when}.`;
  // Long-running or permanent shows: an end date a year out isn't useful to hear
  if (item.end > addDays(day, 365)) return "";
  return `On view through ${spokenDate(item.end)}.`;
}

// Everything said about one show
export function describeShow(item, { when, day, nowMinutes }) {
  // Some venues' addresses start with the venue's own name ("Presidio of San Francisco, ...")
  const street = spokenStreet(item.address);
  const where = [street !== item.venue ? street : null, item.city ? `in ${item.city}` : null].filter(Boolean).join(", ");
  return [
    `${distancePhrase(item)}${spokenTitle(item.title)}.`,
    `At ${item.venue}${where ? `, ${where}` : ""}.`,
    hoursPhrase(item, when, nowMinutes),
    runPhrase(item, day, when),
  ]
    .filter(Boolean)
    .join(" ");
}
