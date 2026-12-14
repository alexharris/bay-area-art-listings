import Browse from "../components/Browse";
import { getV2BrowseData } from "../lib/data";
import { PAGES, pageMetadata } from "../lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata(PAGES.locations);

// All three tabs get the same data; Browse switches between them in the browser
export default async function V2LocationsPage() {
  const data = await getV2BrowseData();
  return <Browse initialTab="locations" data={data} />;
}
