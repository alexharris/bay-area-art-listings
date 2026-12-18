// Picks the order a caller hears shows in: nearby venues first, then venues further out, so
// a zip with nothing open still gets nearby shows. Venues are shuffled in groups of the
// nearest seven, so a call doesn't always start with the single closest venue. The shuffle
// is seeded from the call, so pressing 2 never repeats a show during one call, but every
// call, even from the same caller on the same day, hears a different order.
import { addDays, dayName, nextOpening } from "./hours.js";

// Small seeded random number generator (mulberry32 seeded by a string hash)
export function seededRandom(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function milesBetween(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

const average = (points) => ({
  lat: points.reduce((sum, p) => sum + p.lat, 0) / points.length,
  lng: points.reduce((sum, p) => sum + p.lng, 0) / points.length,
});

// Where to measure distance from for a zip: the middle of its venues if it has any,
// otherwise the middle of its county's venues. Null for zips outside the Bay Area list.
// zipCounties maps zip -> county name.
export function zipCenter(zip, shows, zipCounties) {
  const located = shows.filter((s) => s.geo);
  const inZip = located.filter((s) => s.zip === zip);
  if (inZip.length) return average(inZip.map((s) => s.geo));
  const county = zipCounties[zip];
  if (!county) return null;
  const inCounty = located.filter((s) => s.county === county);
  return inCounty.length ? average(inCounty.map((s) => s.geo)) : null;
}

// Venues sorted by distance are shuffled in groups this size: the first show comes from one
// of the 7 nearest venues, the next six from the rest of those 7, then the next 7, and so on.
// Big enough for variety between calls, small enough that a caller in Oakland still hears
// Oakland before San Jose.
export const SHUFFLE_GROUP = 7;

// Shows open on `day` (YYYY-MM-DD) from `fromMinutes`, each with the hours to announce
function openOn(shows, day, fromMinutes) {
  const weekday = dayName(day);
  return shows.flatMap((show) => {
    if (!show.start || show.start > day || show.end < day) return [];
    const hours = nextOpening(show.hours, weekday, fromMinutes);
    return hours ? [{ ...show, open: hours }] : [];
  });
}

// How close a show open today must be for the caller to hear today's shows. Without one,
// the call plays tomorrow's: nearby galleries tomorrow beat a show across the Bay tonight.
export const NEARBY_MILES = 5;

// The caller's playlist. `zip` is a 5-digit string or null for "anywhere"; `center` is
// zipCenter's answer. Today's shows if a venue in the caller's zip or within NEARBY_MILES
// is still open for at least half an hour (any venue, when there's no zip), otherwise
// tomorrow's. Today's list still includes farther shows, after the nearby ones.
// Returns { day, when: "today" | "tomorrow", items }.
export function buildPlaylist(shows, { zip, center, now, seed }) {
  const random = seededRandom(seed);
  const isNearby = (show) =>
    !center || (Boolean(zip) && show.zip === zip) || (show.geo && milesBetween(center, show.geo) <= NEARBY_MILES);
  let when = "today";
  let day = now.ymd;
  let open = openOn(shows, day, now.minutes);
  if (!open.some(isNearby)) {
    const tomorrow = addDays(now.ymd, 1);
    const openTomorrow = openOn(shows, tomorrow, 0);
    // If nothing at all is open tomorrow, farther shows tonight are better than nothing
    if (openTomorrow.length || !open.length) {
      when = "tomorrow";
      day = tomorrow;
      open = openTomorrow;
    }
  }

  // One entry per venue, with its shows shuffled
  const venues = new Map();
  for (const show of open) {
    if (!venues.has(show.venue)) venues.set(show.venue, []);
    venues.get(show.venue).push(show);
  }
  let order = [...venues.values()].map((venueShows) => {
    const first = venueShows[0];
    const miles = center && first.geo ? milesBetween(center, first.geo) : null;
    return { shows: shuffle(venueShows, random), miles, inZip: Boolean(zip) && first.zip === zip };
  });

  // Shuffle first, so venues tied on distance (all those in the caller's zip count as
  // nearest) land in random order, then sort by distance and shuffle each group of 7
  order = shuffle(order, random);
  if (center) {
    const distance = (v) => (v.inZip ? 0 : v.miles ?? Infinity);
    order.sort((a, b) => distance(a) - distance(b));
    const groups = [];
    for (let g = 0; g < order.length; g += SHUFFLE_GROUP) {
      groups.push(...shuffle(order.slice(g, g + SHUFFLE_GROUP), random));
    }
    order = groups;
  }

  // One show from each venue in turn, then the venues' second shows, and so on
  const items = [];
  for (let round = 0; items.length < open.length; round++) {
    for (const venue of order) {
      const show = venue.shows[round];
      if (show) items.push({ ...show, miles: venue.miles, inZip: venue.inZip });
    }
  }
  return { day, when, items };
}
