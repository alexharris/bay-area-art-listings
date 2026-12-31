import Link from "next/link";
import { notFound } from "next/navigation";
import DetailShell, { SectionHeading } from "../../components/DetailShell";
import VenueDetails, { WeeklyHours } from "../../components/VenueDetails";
import ExhibitionItem from "../../components/ExhibitionItem";
import AddToCalendar from "../../components/AddToCalendar";
import { NewTab, StarButton } from "../../components/ItemActions";
import { eventOptions } from "../../lib/calendar";
import { getV2Location, getV2VenuePoints } from "../../lib/data";
import { arial, eventDate, isOpenToday, weeklyHours } from "../../lib/format";
import { clip, pageMetadata, venueLd } from "../../lib/seo";
import JsonLd from "../../components/JsonLd";

// Rebuilt on publish and nightly with the data it's made from (V2_DATA_TAG in lib/data);
// the day is only a backstop
export const revalidate = 86400;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const location = await getV2Location(slug);
  if (!location) return {};
  const n = location.exhibitions.length;
  const onView = n ? `${n} exhibition${n === 1 ? "" : "s"} listed` : "Exhibitions and events";
  return pageMetadata({
    title: `${location.name} | Art Board`,
    description: clip(`${onView} at ${location.name}${location.address ? `, ${location.address}` : ""}, with opening hours and upcoming events.`),
    path: `/v2/location/${slug}`,
  });
}

export default async function V2LocationPage({ params }) {
  const { slug } = await params;
  const location = await getV2Location(slug);
  if (!location) notFound();
  const points = await getV2VenuePoints();

  const point = location.geolocation && { name: location.name, open: location.hasCurrentShows && isOpenToday(location.hours), inactive: !location.hasShows, ...location.geolocation };

  return (
    <>
    <JsonLd data={venueLd(location)} />
    <DetailShell
      backHref="/v2/locations"
      venuePoint={point}
      points={points}
      mapLabel="Location"
      actions={
        <div className="-mr-[5px] flex shrink-0">
          <StarButton id={location._id} name={location.name} />
        </div>
      }
    >
      <div className="flex flex-col gap-[22px]">
        <h1 className={`${arial} max-w-[470px] text-[24px] font-bold leading-[1.2]`}>{location.name}</h1>

        <VenueDetails address={location.address} url={location.url} instagram={location.instagram} />

        <section className="flex flex-col gap-[13px]">
          <SectionHeading>Exhibitions</SectionHeading>
          {location.exhibitions.length > 0 ? (
            <ul className="flex flex-col gap-[16px] md:grid md:grid-cols-2 lg:flex">
              {location.exhibitions.map((l) => (
                <li key={l._id}>
                  <ExhibitionItem item={l} headingLevel={3} />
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
            {/* Just each event's title, exhibition and date: the image and venue would only
                repeat the page's own */}
            <ul className={`${arial} flex flex-col rounded-[10px] border border-[#e3e3e3] bg-white px-[12px] text-[16px]`}>
              {location.events.map((e) => (
                <li key={e._id} className="flex items-start justify-between gap-[12px] border-t border-[#e3e3e3] py-[12px] leading-[1.2] first:border-t-0">
                  <div className="flex min-w-0 flex-col items-start gap-[4px]">
                  <h3>
                    {e.url ? (
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {e.title}
                        <NewTab />
                      </a>
                    ) : (
                      e.title
                    )}
                  </h3>
                  {e.relatedShow &&
                    (e.relatedShowSlug ? (
                      <Link href={`/v2/show/${e.relatedShowSlug}`} className="text-[#6b6b6b] hover:text-black hover:underline">
                        Part of: {e.relatedShow}
                      </Link>
                    ) : (
                      <p className="text-[#6b6b6b]">Part of: {e.relatedShow}</p>
                    ))}
                  <AddToCalendar options={eventOptions(e)} name={e.title}>{eventDate(e)}</AddToCalendar>
                  </div>
                  {/* Pulled in by the button's padding, level with the title */}
                  <div className="-mr-[5px] -mt-[7px] shrink-0">
                    <StarButton id={e._id} name={e.title} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {weeklyHours(location.hours) && (
          <section className="flex flex-col gap-[13px]">
            <SectionHeading>Hours</SectionHeading>
            <WeeklyHours hours={location.hours} />
          </section>
        )}
      </div>
    </DetailShell>
    </>
  );
}
