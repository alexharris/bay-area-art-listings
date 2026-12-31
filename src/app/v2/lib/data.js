// Server-side data for the v2 pages. Reuses the existing Sanity fetchers and
// trims each record down to the fields the v2 UI reads.
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { client } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";
import getListings from "../../components/getListings";
import getEvents from "../../components/getEvents";
import { generateSlug } from "@/utils/shared";
import { extractPortableTextContent } from "@/utils/helpers";
import { instagramHandle, isOpenToday } from "./format";

const geo = (g) => (g?.lat ? { lat: g.lat, lng: g.lng } : null);

function toListing(item) {
  return {
    _id: item._id,
    slug: generateSlug(item.Event),
    Event: item.Event,
    StartDate: item.StartDate,
    EndDate: item.EndDate,
    createdAt: item._createdAt ?? null, // when it was added in Sanity, for the list order
    url: item.EventUrl ?? null, // the show's own page on the venue's site
    eventImageUrl: item.eventImageUrl ?? null,
    tags: item.tags ?? [],
    sfawUrl: item.sfawUrl ?? null, // the show's SF Art Week page
    furtherUrl: item.furtherUrl ?? null, // the show's Further Triennial page
    isOnViewToday: item.isOnViewToday === true,
    openingDates: (item.openings ?? []).map((o) => o.date),
    locationName: item.locationName ?? null,
    locationSlug: item.locationName ? generateSlug(item.locationName) : null,
    locationCounty: item.locationCounty ?? null,
    locationGeolocation: geo(item.locationGeolocation),
    locationHours: item.locationHours ?? null,
  };
}

function toEvent(e) {
  return {
    _id: e._id,
    title: e.title,
    date: e.date,
    time: e.time ?? null,
    note: e.note?.trim() || null, // plain text that may hold [text](url) links
    url: e.url ?? null,
    relatedShow: e.relatedShow ?? null,
    showStart: e.relatedShowStart ?? null, // for the Openings filter
    // The exhibition's featured programs, for the Further Triennial and SF Art Week filters
    tags: e.relatedShowTags ?? [],
    sfawUrl: e.relatedShowSfawUrl ?? null,
    relatedShowSlug: e.relatedShow ? generateSlug(e.relatedShow) : null,
    locationName: e.locationName ?? null,
    locationSlug: e.locationName ? generateSlug(e.locationName) : null,
    locationCounty: e.locationCounty ?? null,
    locationGeolocation: geo(e.locationGeolocation),
    locationHours: e.locationHours ?? null,
  };
}

function toLocation(l) {
  return {
    _id: l._id,
    slug: generateSlug(l.Name),
    name: l.Name,
    address: l.Address ?? null,
    url: l.Url ?? null,
    instagram: instagramHandle(l.Instagram),
    hours: l.Hours ?? null,
    county: l.county ?? null,
    geolocation: geo(l.Geolocation),
  };
}

// The Sanity fetchers bypass Next's fetch cache, so cache their trimmed results here.
// Every tab and detail page shares these, so moving around the site doesn't re-query.
// They're refreshed (with every page built from them) when something is published in
// Sanity and nightly, by revalidating V2_DATA_TAG: see /api/revalidate and
// /api/cron/rebuild. Each refresh stores new copies of the data and pages (Vercel ISR
// writes), so they no longer expire every minute; the day is only a backstop.
// Bump DATA_VERSION whenever a cached function's output changes shape: the cache key
// doesn't change with the code, so old entries would otherwise keep being served.
export const V2_DATA_TAG = "v2-data";
const CACHE = { revalidate: 86400, tags: [V2_DATA_TAG] };
const DATA_VERSION = "12";

export const getV2Listings = unstable_cache(
  async () => ((await getListings()) ?? []).map(toListing),
  ["v2-listings", DATA_VERSION],
  CACHE
);

// Events borrow their exhibition's image and off-site link, matched by title like the
// "Part of" link
export const getV2Events = unstable_cache(
  async () => {
    const [events, listings] = await Promise.all([getEvents(), getV2Listings()]);
    const shows = new Map(listings.map((l) => [l.Event, l]));
    return (events ?? []).map((e) => {
      const show = e.relatedShow ? shows.get(e.relatedShow) : null;
      return {
        ...toEvent(e),
        imageUrl: show?.eventImageUrl ?? null,
        showUrl: show?.url ?? null,
      };
    });
  },
  ["v2-events", DATA_VERSION],
  CACHE
);

// Each exhibition with how many listed events belong to it (matched by title, like the
// exhibition page's Events section), for the count badge on its card
function withEventCounts(listings, events) {
  const counts = new Map();
  for (const e of events) if (e.relatedShow) counts.set(e.relatedShow, (counts.get(e.relatedShow) ?? 0) + 1);
  return listings.map((l) => ({ ...l, eventCount: counts.get(l.Event) ?? 0 }));
}

// Whether a venue has any listed exhibition (getListings only returns ones that haven't
// ended), and whether one is on view today (Pacific Time)
function showFlags(listings, venueName) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const shows = listings.filter((l) => l.locationName === venueName);
  return {
    hasShows: shows.length > 0,
    hasCurrentShows: shows.some((l) => l.StartDate <= today),
  };
}

// Venues for the LOCATIONS tab, each with its show flags and how many exhibitions
// (not yet ended) and events (not yet past) are listed there
export async function getV2LocationsWithShows(preloaded) {
  const [locations, listings, events] = await Promise.all([
    getV2Locations(),
    preloaded?.listings ?? getV2Listings(),
    preloaded?.events ?? getV2Events(),
  ]);
  const tally = (rows) => {
    const counts = new Map();
    for (const r of rows) counts.set(r.locationName, (counts.get(r.locationName) ?? 0) + 1);
    return counts;
  };
  const showCounts = tally(listings);
  const eventCounts = tally(events);
  return locations.map((l) => ({
    ...l,
    ...showFlags(listings, l.name),
    exhibitionCount: showCounts.get(l.name) ?? 0,
    eventCount: eventCounts.get(l.name) ?? 0,
  }));
}

// Every venue as a map dot, coloured like the Locations map. For the detail pages,
// which show all venues with the current one highlighted.
export const getV2VenuePoints = cache(async () => {
  const venues = await getV2LocationsWithShows();
  // Markers are keyed by name and a few venues share one, so keep the first of each
  const seen = new Set();
  return venues
    .filter((l) => l.geolocation && !seen.has(l.name) && seen.add(l.name))
    .map((l) => ({
      name: l.name,
      slug: l.slug,
      open: l.hasCurrentShows && isOpenToday(l.hours),
      inactive: !l.hasShows,
      ...l.geolocation,
    }));
});

export const getV2Locations = unstable_cache(
  async () => {
    // Straight from Sanity, not its CDN, so a refresh just after a venue is published
    // sees the change
    const rows = await client.withConfig({ useCdn: false }).fetch(
      `*[_type == "location" && defined(Name) && hideFromSite != true] | order(Name asc) {
        _id, Name, Address, Url, Instagram, Hours, county, Geolocation
      }`
    );
    return rows.map(toLocation);
  },
  ["v2-locations", DATA_VERSION],
  CACHE
);

// Everything the EXHIBITIONS / EVENTS / LOCATIONS tabs list. All three load together so
// switching tabs happens in the browser, with no server round trip.
export async function getV2BrowseData() {
  const [listings, events] = await Promise.all([getV2Listings(), getV2Events()]);
  const locations = await getV2LocationsWithShows({ listings, events });
  // Exhibitions most recently added first
  const exhibitions = withEventCounts(listings, events).sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
  );
  return { exhibitions, events, locations };
}

// The detail-page fields the list pages don't need (descriptions can be long, so they
// stay out of the browse data sent to the browser), keyed by slug
const getV2ShowExtras = unstable_cache(
  async () =>
    Object.fromEntries(
      ((await getListings()) ?? []).map((item) => [
        generateSlug(item.Event),
        {
          description: extractPortableTextContent(item.Notes).replace(/\+\+\+/g, "\n").trim(),
          locationAddress: item.locationAddress ?? null,
          locationUrl: item.locationUrl ?? null,
          locationInstagram: instagramHandle(item.locationInstagram),
          // The picture at the top of the show's page: a wide 3:2 crop of the original (around
          // its hotspot), as eventImageUrl is already cut to a small square for the cards
          heroUrl: item.EventImageUpload?.asset
            ? urlFor(item.EventImageUpload).width(1200).height(800).fit("crop").auto("format").url()
            : null,
        },
      ])
    ),
  ["v2-show-extras", DATA_VERSION],
  CACHE
);

// One current exhibition by slug, with its description, venue and events. Built from the
// cached data, and wrapped in cache() so generateMetadata and the page share one call.
export const getV2Show = cache(async (slug) => {
  const [listings, events, extras] = await Promise.all([getV2Listings(), getV2Events(), getV2ShowExtras()]);
  const item = listings.find((l) => l.slug === slug);
  if (!item) return null;
  const extra = extras[slug] ?? {};
  return {
    ...item,
    description: extra.description ?? "",
    heroUrl: extra.heroUrl ?? item.eventImageUrl,
    venue: item.locationName
      ? {
          name: item.locationName,
          slug: item.locationSlug,
          address: extra.locationAddress ?? null,
          url: extra.locationUrl ?? null,
          instagram: extra.locationInstagram ?? null,
          hours: item.locationHours,
        }
      : null,
    // Without the borrowed image: on the show's own page it would just repeat the hero
    events: events.filter((e) => e.relatedShow === item.Event).map(({ imageUrl, ...e }) => e),
  };
});

// One venue by slug, with its current exhibitions (and how many events each has) and events
export const getV2Location = cache(async (slug) => {
  const [locations, listings, events] = await Promise.all([
    getV2Locations(),
    getV2Listings(),
    getV2Events(),
  ]);
  const location = locations.find((l) => l.slug === slug);
  if (!location) return null;
  return {
    ...location,
    ...showFlags(listings, location.name),
    exhibitions: withEventCounts(listings.filter((l) => l.locationName === location.name), events),
    events: events.filter((e) => e.locationName === location.name),
  };
});
