import Browse from "../components/Browse";
import JsonLd from "../components/JsonLd";
import { getV2BrowseData } from "../lib/data";
import { PAGES, pageMetadata, eventsLd } from "../lib/seo";

// Rebuilt on publish and nightly with the data it's made from (V2_DATA_TAG in lib/data);
// the day is only a backstop
export const revalidate = 86400;
export const metadata = pageMetadata(PAGES.events);

// All three tabs get the same data; Browse switches between them in the browser
export default async function V2EventsPage() {
  const data = await getV2BrowseData();
  return (
    <>
      <JsonLd data={eventsLd(data.events)} />
      <Browse initialTab="events" data={data} />
    </>
  );
}
