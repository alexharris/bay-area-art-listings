import Browse from "../components/Browse";
import JsonLd from "../components/JsonLd";
import { getV2BrowseData } from "../lib/data";
import { PAGES, pageMetadata, eventsLd } from "../lib/seo";

export const revalidate = 60;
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
