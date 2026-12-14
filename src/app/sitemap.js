import { client } from '@/sanity/lib/client';
import { V2_PUBLIC, SITE_URL, PAGES } from './v2/lib/seo';
import { getV2Listings, getV2Locations } from './v2/lib/data';

// Regenerate hourly so lastmod tracks real content changes, not deploys
export const revalidate = 3600;

export default async function sitemap() {
  let lastModified = new Date();
  try {
    // Most recent change to anything shown on the homepage
    const latest = await client.fetch(
      `*[_type in ["listing", "location"]] | order(_updatedAt desc)[0]._updatedAt`
    );
    if (latest) lastModified = new Date(latest);
  } catch (error) {
    console.error('Sitemap lastModified lookup failed:', error);
  }

  const home = {
    url: 'https://artboard.info',
    lastModified,
    changeFrequency: 'daily',
    priority: 1,
  };
  if (!V2_PUBLIC) return [home];
  return [home, ...(await v2Entries(lastModified))];
}

// v2's list pages, About, and every show and venue page. Only once v2 is public: listing
// pages that tell search engines not to index them would be flagged as errors.
async function v2Entries(lastModified) {
  const [listings, locations] = await Promise.all([getV2Listings(), getV2Locations()]);
  const page = (path, changeFrequency, priority) => ({ url: `${SITE_URL}${path}`, lastModified, changeFrequency, priority });
  return [
    page(PAGES.events.path, 'daily', 0.8),
    page(PAGES.locations.path, 'weekly', 0.7),
    page(PAGES.about.path, 'monthly', 0.3),
    ...listings.map((l) => page(`/v2/show/${l.slug}`, 'weekly', 0.6)),
    ...locations.map((l) => page(`/v2/location/${l.slug}`, 'weekly', 0.5)),
  ];
}
