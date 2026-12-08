import Link from "next/link";
import { notFound } from "next/navigation";
import DetailShell, { SectionHeading } from "../../components/DetailShell";
import VenueDetails from "../../components/VenueDetails";
import EventItem from "../../components/EventItem";
import { ShareButton, StarButton } from "../../components/ItemActions";
import { getV2Show } from "../../lib/data";
import { arial, dateRange } from "../../lib/format";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const show = await getV2Show(slug);
  return { title: show ? `v2 ${show.Event}` : "v2" };
}

export default async function V2ShowPage({ params }) {
  const { slug } = await params;
  const show = await getV2Show(slug);
  if (!show) notFound();

  const point = show.locationGeolocation && {
    name: show.locationName,
    slug: show.locationSlug,
    ...show.locationGeolocation,
  };

  return (
    <DetailShell backHref="/v2" venuePoint={point}>
      {show.eventImageUrl ? (
        <img src={show.eventImageUrl} alt="" className="h-[294px] w-full object-cover" />
      ) : (
        <div className="h-[294px] w-full bg-[#f2f2f2]" />
      )}

      <div className="mt-[12px] flex items-start justify-between gap-4">
        <div className={`${arial} flex max-w-[470px] flex-col gap-[7px] text-[16px]`}>
          <h1 className="text-[32px] font-bold leading-[1.2]">{show.Event}</h1>
          <p className="leading-[1.2]">{dateRange(show.StartDate, show.EndDate)}</p>
          {show.locationName && (
            <Link href={`/v2/location/${show.locationSlug}`} className="leading-[1.2] hover:underline">
              {show.locationName}
            </Link>
          )}
          {show.description && <p className="whitespace-pre-line leading-[1.4]">{show.description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-[10px]">
          <StarButton />
          <ShareButton title={show.Event} path={`/show/${show.slug}`} />
        </div>
      </div>

      {show.venue && (
        <div className="mt-[32px]">
          <VenueDetails
            name={show.venue.name}
            nameHref={`/v2/location/${show.venue.slug}`}
            address={show.venue.address}
            url={show.venue.url}
            hours={show.venue.hours}
          />
        </div>
      )}

      {show.events.length > 0 && (
        <section className="mt-[32px] flex flex-col gap-[13px]">
          <SectionHeading>Events</SectionHeading>
          {show.events.map((e) => (
            <EventItem key={e._id} item={e} />
          ))}
        </section>
      )}
    </DetailShell>
  );
}
