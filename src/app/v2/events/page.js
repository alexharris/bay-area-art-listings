import Browse from "../components/Browse";
import { getV2Events } from "../lib/data";

export const revalidate = 60;
export const metadata = { title: "v2 Events" };

export default async function V2EventsPage() {
  const events = await getV2Events();
  return (
    <>
      <h1 className="sr-only">Bay Area art events</h1>
      <Browse tab="events" items={events} />
    </>
  );
}
