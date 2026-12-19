import Browse from "./components/Browse";
import { getV2BrowseData } from "./lib/data";
import { PAGES, pageMetadata } from "./lib/seo";

// Rebuilt on publish and nightly with the data it's made from (V2_DATA_TAG in lib/data);
// the day is only a backstop
export const revalidate = 86400;
export const metadata = pageMetadata(PAGES.exhibitions);

// All three tabs get the same data; Browse switches between them in the browser
export default async function V2ExhibitionsPage() {
  const data = await getV2BrowseData();
  return <Browse initialTab="exhibitions" data={data} />;
}
