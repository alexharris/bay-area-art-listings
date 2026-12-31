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
import { clip, exhibitionLd, pageMetadata } from "../../lib/seo";
import JsonLd from "../../components/JsonLd";

// Rebuilt on publish and nightly with the data it's made from (V2_DATA_TAG in lib/data);
// the day is only a backstop
export const revalidate = 86400;

// The title's last word and the off-site arrow are kept together, so the arrow
// always follows the end of the title, wrapping with it rather than alone.
function TitleWithLink({ title, url }) {
  if (!url) return title;
  const split = title.lastIndexOf(" ");
  return (
    <>
      {title.slice(0, split + 1)}
      <span className="whitespace-nowrap">
        {title.slice(split + 1)}
        <span className="ml-[10px] inline-flex align-middle">
          <ExternalLink url={url} />
        </span>
      </span>
    </>
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const show = await getV2Show(slug);
  if (!show) return {};

  // Search results and link previews (the share button, iMessage, Slack, social): dates
  // and venue first, then the start of the show's description, plus its image
  const when = [dateRange(show.StartDate, show.EndDate), show.locationName && `at ${show.locationName}`]
    .filter(Boolean)
    .join(" ");
  return pageMetadata({
    title: `${show.Event} | Art Board`,
    description: clip([`${when}.`, show.description].filter(Boolean).join(" ")),
    path: `/v2/show/${slug}`,
    image: show.eventImageUrl,
  });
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
    <>
    <JsonLd data={exhibitionLd(show)} />
    <DetailShell
      mapLabel="Exhibition"
      backHref="/v2"
      venuePoint={point}
      points={points}
      actions={
        <div className="-mr-[7px] flex shrink-0 items-center gap-[2px]">
          <StarButton id={show._id} />
          <ShareButton title={show.Event} path={`/v2/show/${show.slug}`} noteBeside />
        </div>
      }
    >
      {/* Tablet: image and info side by side. Phones and desktop (narrow column beside
          the map): image above the info. */}
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-[24px] lg:block">
        {show.heroUrl ? (
          <img src={show.heroUrl} alt={show.Event} fetchPriority="high" className="aspect-[3/2] w-full rounded-[10px] object-cover" />
        ) : (
          <div className="aspect-[3/2] w-full rounded-[10px] bg-[#f2f2f2]" />
        )}

        <div className="mt-[12px] md:mt-0 lg:mt-[12px]">
          <div className={`${arial} flex max-w-[470px] flex-col gap-[7px] text-[16px]`}>
            <h1 className="mb-[6px] text-[24px] font-bold leading-[1.2]">
              <TitleWithLink title={show.Event} url={show.url} />
            </h1>
            <AddToCalendar options={exhibitionOptions(show)} name={show.Event} className="self-start leading-[1.2]">
              {dateRange(show.StartDate, show.EndDate)}
            </AddToCalendar>
            {show.locationName && (
              <Link href={`/v2/location/${show.locationSlug}`} className="flex items-start gap-[6px] self-start leading-[1.2] hover:underline">
                <img src="/v2/icons/map.svg" alt="" width={14} height={14} className="mt-[2px] shrink-0" />
                <span>{show.locationName}</span>
              </Link>
            )}
            {show.description && <p className="mt-[10px] whitespace-pre-line leading-[1.4]">{show.description}</p>}
            {(show.sfawUrl || show.furtherUrl) && (
              <div className="mt-[10px] flex flex-col items-start gap-[7px] leading-[1.2]">
                {show.sfawUrl && (
                  <a href={show.sfawUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    View on SF Art Week<svg xmlns="http://www.w3.org/2000/svg" className="inline-block ml-1 w-[0.9em] h-[0.9em] align-[-0.05em]" viewBox="5 5 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                  </a>
                )}
                {show.furtherUrl && (
                  <a href={show.furtherUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    View on Further Triennial<svg xmlns="http://www.w3.org/2000/svg" className="inline-block ml-1 w-[0.9em] h-[0.9em] align-[-0.05em]" viewBox="5 5 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {show.venue && (
        <div className="mt-[32px] rounded-[10px] border border-[#e3e3e3] bg-white p-[12px]">
          <VenueDetails
            name={show.venue.name}
            nameHref={`/v2/location/${show.venue.slug}`}
            address={show.venue.address}
            url={show.venue.url}
            instagram={show.venue.instagram}
            hours={show.venue.hours}
          />
        </div>
      )}

      {show.events.length > 0 && (
        <section className="mt-[32px] flex flex-col gap-[13px]">
          <SectionHeading>Events</SectionHeading>
          {show.events.map((e) => (
            <EventItem key={e._id} item={e} headingLevel={3} />
          ))}
        </section>
      )}
    </DetailShell>
    </>
  );
}
