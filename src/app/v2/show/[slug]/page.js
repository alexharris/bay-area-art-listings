import Link from "next/link";
import { notFound } from "next/navigation";
import DetailShell, { SectionHeading } from "../../components/DetailShell";
import VenueDetails from "../../components/VenueDetails";
import EventItem from "../../components/EventItem";
import AddToCalendar from "../../components/AddToCalendar";
import { exhibitionOptions } from "../../lib/calendar";
import { ExternalLink, ShareButton, StarButton } from "../../components/ItemActions";
import { getV2Show, getV2VenuePoints } from "../../lib/data";
import { arial, dateRange, isOpenToday, todayLA } from "../../lib/format";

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
  const points = await getV2VenuePoints();

  const point = show.locationGeolocation && {
    name: show.locationName,
    slug: show.locationSlug,
    open: show.StartDate <= todayLA() && isOpenToday(show.venue?.hours),
    ...show.locationGeolocation,
  };

  return (
    <DetailShell
      backHref="/v2"
      venuePoint={point}
      points={points}
      actions={
        <div className="flex shrink-0 items-center gap-[10px]">
          <StarButton />
          <ShareButton title={show.Event} path={`/show/${show.slug}`} />
        </div>
      }
    >
      {show.eventImageUrl ? (
        <img src={show.eventImageUrl} alt="" className="h-auto w-full" />
      ) : (
        <div className="aspect-video w-full bg-[#f2f2f2]" />
      )}

      <div className="mt-[12px]">
        <div className={`${arial} flex max-w-[470px] flex-col gap-[7px] text-[16px]`}>
          <div className="flex items-start justify-between gap-[12px]">
            <h1 className="text-[32px] font-bold leading-[1.2]">{show.Event}</h1>
            <div className="mt-[12px]">
              <ExternalLink url={show.url} />
            </div>
          </div>
          <AddToCalendar options={exhibitionOptions(show)} className="self-start leading-[1.2]">
            {dateRange(show.StartDate, show.EndDate)}
          </AddToCalendar>
          {show.locationName && (
            <Link href={`/v2/location/${show.locationSlug}`} className="leading-[1.2] hover:underline">
              {show.locationName}
            </Link>
          )}
          {show.description && <p className="whitespace-pre-line leading-[1.4]">{show.description}</p>}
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
