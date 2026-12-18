// The listings the phone line reads from: the site's current listings, trimmed to what a
// caller hears, plus each Bay Area zip's county for placing zips that have no venues.
import { unstable_cache } from "next/cache";
import getListings from "@/app/components/getListings";
import { cityFromAddress } from "@/utils/shared";
import { extractPortableTextContent } from "@/utils/helpers";
import zipcodeData from "@/data/bay-area-zipcodes.json";

const zipFromAddress = (address) => address?.match(/\b(9\d{4})\b(?!.*\b9\d{4}\b)/)?.[1] ?? null;

export const getPhoneShows = unstable_cache(
  async () =>
    ((await getListings()) ?? []).map((item) => ({
      title: item.Event,
      start: item.StartDate,
      end: item.EndDate,
      venue: item.locationName,
      address: item.locationAddress ?? null,
      city: item.locationCity || cityFromAddress(item.locationAddress) || null,
      county: item.locationCounty ?? null,
      zip: zipFromAddress(item.locationAddress),
      geo: item.locationGeolocation?.lat ? { lat: item.locationGeolocation.lat, lng: item.locationGeolocation.lng } : null,
      hours: item.locationHours ?? null,
      // Read for "hear more about this show". Kept with the rest: they're short, about
      // 450 characters on average.
      description: extractPortableTextContent(item.Notes),
    })).filter((show) => show.title && show.venue),
  // Bump the version when the shape changes, so old cached entries aren't served
  ["phone-shows", "2"],
  { revalidate: 60 }
);

export const ZIP_COUNTIES = Object.fromEntries(
  zipcodeData.flatMap(({ county, zipcodes }) => zipcodes.map((zip) => [zip, county]))
);
