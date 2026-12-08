import { notFound } from "next/navigation";
import DetailShell, { SectionHeading } from "../../components/DetailShell";
import VenueDetails from "../../components/VenueDetails";
import ExhibitionItem from "../../components/ExhibitionItem";
import EventItem from "../../components/EventItem";
import { getV2Location, getV2VenuePoints } from "../../lib/data";
import { arial, isOpenToday } from "../../lib/format";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const location = await getV2Location(slug);
  return { title: location ? `v2 ${location.name}` : "v2" };
}

export default async function V2LocationPage({ params }) {
  const { slug } = await params;
  const location = await getV2Location(slug);
  if (!location) notFound();
  const points = await getV2VenuePoints();

  const point = location.geolocation && { name: location.name, open: location.hasCurrentShows && isOpenToday(location.hours), inactive: !location.hasShows, ...location.geolocation };

  return (
    <DetailShell backHref="/v2/locations" venuePoint={point} points={points}>
      <div className="flex flex-col gap-[22px]">
        <h1 className={`${arial} max-w-[470px] text-[32px] font-bold leading-[1.2]`}>{location.name}</h1>

        <VenueDetails address={location.address} url={location.url} hours={location.hours} />

        <section className="flex flex-col gap-[25px]">
          <SectionHeading>Exhibitions</SectionHeading>
          {location.exhibitions.length > 0 ? (
            <ul className="flex flex-col gap-[16px]">
              {location.exhibitions.map((l) => (
                <li key={l._id}>
                  <ExhibitionItem item={l} />
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${arial} text-[16px]`}>No current exhibitions.</p>
          )}
        </section>

        {location.events.length > 0 && (
          <section className="flex flex-col gap-[13px]">
            <SectionHeading>Events</SectionHeading>
            {location.events.map((e) => (
              <EventItem key={e._id} item={e} />
            ))}
          </section>
        )}
      </div>
    </DetailShell>
  );
}
