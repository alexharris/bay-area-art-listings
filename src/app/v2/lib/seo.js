// Search and link-preview details for v2 pages: titles, descriptions, canonical URLs,
// Open Graph tags and schema.org structured data.

// The launch switch. While false, v2 tells search engines not to index it (layout) and
// stays out of the sitemap. Set true when v2 replaces the current site.
export const V2_PUBLIC = false;

export const SITE_URL = "https://artboard.info"; // same as the root layout's metadataBase
const SITE_NAME = "Art Board";
const DEFAULT_IMAGE = { url: "/favicon/opengraph-image.png", width: 1200, height: 630 };

// The three list pages and About. `title` is the full browser-tab title (the root
// layout's "%s | Art Board" template isn't applied to an absolute title).
export const PAGES = {
  exhibitions: {
    path: "/v2",
    title: "Art Board | Bay Area Art Exhibitions & Gallery Openings",
    description: "Current and upcoming art exhibitions, gallery openings, and museum shows across the San Francisco Bay Area.",
  },
  events: {
    path: "/v2/events",
    title: "Bay Area Art Events | Art Board",
    description: "Openings, artist talks, screenings, and other art events at galleries and museums across the San Francisco Bay Area.",
  },
  locations: {
    path: "/v2/locations",
    title: "Bay Area Galleries and Museums | Art Board",
    description: "Galleries, museums, and art spaces across the San Francisco Bay Area, with hours, addresses, and what's on view.",
  },
  about: {
    path: "/v2/about",
    title: "About | Art Board",
    description: "About Art Board, a directory of visual arts exhibitions and events in the San Francisco Bay Area.",
  },
};

// Metadata for one page. The canonical URL is the page's plain path, so the same list
// with a search or filters in its address (?q=…&county=…) counts as one page, not many.
// Open Graph and Twitter tags are given in full: a page's openGraph replaces the root
// layout's rather than adding to it, so leaving out the image or site name would drop them.
export function pageMetadata({ title, description, path, image }) {
  const images = image ? [{ url: image }] : [DEFAULT_IMAGE];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      type: "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((i) => i.url),
    },
  };
}

// Shortened at a word break, for meta descriptions (search results show ~155 characters)
export function clip(text, max = 155) {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length)}…`;
}

// ---- schema.org structured data (JSON-LD) ----

const absUrl = (url) => (/^https?:\/\//.test(url) ? url : `https://${url}`);

function place({ name, address, geolocation, url }) {
  return {
    "@type": "Place",
    name,
    address: {
      "@type": "PostalAddress",
      ...(address && { streetAddress: address }),
      addressRegion: "CA",
      addressCountry: "US",
    },
    ...(geolocation?.lat != null && {
      geo: { "@type": "GeoCoordinates", latitude: geolocation.lat, longitude: geolocation.lng },
    }),
    ...(url && { url: absUrl(url) }),
  };
}

const offline = {
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
};

// A show page (getV2Show)
export function exhibitionLd(show) {
  return {
    "@context": "https://schema.org",
    "@type": "ExhibitionEvent",
    name: show.Event,
    url: `${SITE_URL}/v2/show/${show.slug}`,
    startDate: show.StartDate,
    ...(show.EndDate && { endDate: show.EndDate }),
    ...offline,
    ...(show.eventImageUrl && { image: [show.eventImageUrl] }),
    ...(show.description && { description: clip(show.description, 300) }),
    ...(show.locationName && {
      location: place({
        name: show.locationName,
        address: show.venue?.address,
        geolocation: show.locationGeolocation,
        url: show.venue?.url,
      }),
      organizer: {
        "@type": "Organization",
        name: show.locationName,
        ...(show.venue?.url && { url: absUrl(show.venue.url) }),
      },
    }),
  };
}

// A venue page (getV2Location), with its current exhibitions as events held there
export function venueLd(location) {
  return {
    "@context": "https://schema.org",
    ...place({ name: location.name, address: location.address, geolocation: location.geolocation, url: location.url }),
    "@id": `${SITE_URL}/v2/location/${location.slug}`,
    ...(location.exhibitions.length > 0 && {
      event: location.exhibitions.map((l) => ({
        "@type": "ExhibitionEvent",
        name: l.Event,
        url: `${SITE_URL}/v2/show/${l.slug}`,
        startDate: l.StartDate,
        ...(l.EndDate && { endDate: l.EndDate }),
      })),
    }),
  };
}

// The Events list. Events have no page of their own here, so the list carries their markup.
export function eventsLd(events) {
  return {
    "@context": "https://schema.org",
    "@graph": events
      .filter((e) => e.title && e.date && e.locationName)
      .map((e) => ({
        "@type": "Event",
        name: e.title,
        startDate: e.date,
        ...offline,
        ...(e.url && { url: e.url }),
        ...(e.imageUrl && { image: [e.imageUrl] }),
        ...(e.relatedShow && { superEvent: { "@type": "ExhibitionEvent", name: e.relatedShow } }),
        location: place({ name: e.locationName, geolocation: e.locationGeolocation }),
      })),
  };
}
