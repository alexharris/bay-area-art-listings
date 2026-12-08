import Browse from "../components/Browse";
import { getV2Locations } from "../lib/data";

export const revalidate = 3600;
export const metadata = { title: "v2 Locations" };

export default async function V2LocationsPage() {
  const locations = await getV2Locations();
  return (
    <>
      <h1 className="sr-only">Bay Area art venues</h1>
      <Browse tab="locations" items={locations} />
    </>
  );
}
