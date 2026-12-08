// Server-side data for the v2 pages. Reuses the existing Sanity fetchers and
// trims each record down to the fields the v2 UI reads.
import { client } from "@/sanity/lib/client";
import getListings from "../../components/getListings";
import getEvents from "../../components/getEvents";
import { generateSlug } from "@/utils/shared";
import { extractPortableTextContent } from "@/utils/helpers";

const geo = (g) => (g?.lat ? { lat: g.lat, lng: g.lng } : null);

function toListing(item) {
  return {
    _id: item._id,
    slug: generateSlug(item.Event),
    Event: item.Event,
    StartDate: item.StartDate,
    EndDate: item.EndDate,
    eventImageUrl: item.eventImageUrl ?? null,
    tags: item.tags ?? [],
    isOnViewToday: item.isOnViewToday === true,
    openingDates: (item.openings ?? []).map((o) => o.date),
    locationName: item.locationName ?? null,
    locationSlug: item.locationName ? generateSlug(item.locationName) : null,
    locationCounty: item.locationCounty ?? null,
    locationGeolocation: geo(item.locationGeolocation),
  };
}

function toEvent(e) {
  return {
    _id: e._id,
    title: e.title,
    date: e.date,
    time: e.time ?? null,
    url: e.url ?? null,
    relatedShow: e.relatedShow ?? null,
    relatedShowSlug: e.relatedShow ? generateSlug(e.relatedShow) : null,
    locationName: e.locationName ?? null,
    locationSlug: e.locationName ? generateSlug(e.locationName) : null,
    locationCounty: e.locationCounty ?? null,
    locationGeolocation: geo(e.locationGeolocation),
  };
}

function toLocation(l) {
  return {
    _id: l._id,
    slug: generateSlug(l.Name),
    name: l.Name,
    address: l.Address ?? null,
    url: l.Url ?? null,
    hours: l.Hours ?? null,
    county: l.county ?? null,
    geolocation: geo(l.Geolocation),
  };
}

export async function getV2Listings() {
  return ((await getListings()) ?? []).map(toListing);
}

export async function getV2Events() {
  return ((await getEvents()) ?? []).map(toEvent);
}

export async function getV2Locations() {
  const rows = await client.fetch(
    `*[_type == "location" && defined(Name) && hideFromSite != true] | order(Name asc) {
      _id, Name, Address, Url, Hours, county, Geolocation
    }`
  );
  return rows.map(toLocation);
}

// One current exhibition by slug, with its description, venue and events
export async function getV2Show(slug) {
  const [raw, events] = await Promise.all([getListings(), getEvents()]);
  const item = (raw ?? []).find((l) => generateSlug(l.Event) === slug);
  if (!item) return null;
  const description = extractPortableTextContent(item.Notes)
    .replace(/\+\+\+/g, "\n")
    .trim();
  return {
    ...toListing(item),
    description,
    venue: item.locationName
      ? {
          name: item.locationName,
          slug: generateSlug(item.locationName),
          address: item.locationAddress ?? null,
          url: item.locationUrl ?? null,
          hours: item.locationHours ?? null,
        }
      : null,
    events: (events ?? []).filter((e) => e.relatedShow === item.Event).map(toEvent),
  };
}

// One venue by slug, with its current exhibitions and upcoming events
export async function getV2Location(slug) {
  const [locations, listings, events] = await Promise.all([
    getV2Locations(),
    getV2Listings(),
    getV2Events(),
  ]);
  const location = locations.find((l) => l.slug === slug);
  if (!location) return null;
  return {
    ...location,
    exhibitions: listings.filter((l) => l.locationName === location.name),
    events: events.filter((e) => e.locationName === location.name),
  };
}
