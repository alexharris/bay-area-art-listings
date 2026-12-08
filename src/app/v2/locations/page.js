import Browse from "../components/Browse";
import { getV2BrowseData } from "../lib/data";

export const revalidate = 60;
export const metadata = { title: "v2 Locations" };

// All three tabs get the same data; Browse switches between them in the browser
export default async function V2LocationsPage() {
  const data = await getV2BrowseData();
  return (
    <>
      <h1 className="sr-only">Bay Area art venues</h1>
      <Browse initialTab="locations" data={data} />
    </>
  );
}
