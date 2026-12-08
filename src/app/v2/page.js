import Browse from "./components/Browse";
import { getV2Listings } from "./lib/data";

export const revalidate = 60;

export default async function V2ExhibitionsPage() {
  const listings = await getV2Listings();
  return (
    <>
      <h1 className="sr-only">Bay Area art exhibitions</h1>
      <Browse tab="exhibitions" items={listings} />
    </>
  );
}
