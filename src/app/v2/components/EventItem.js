import Link from "next/link";
import { card, imageCardFromTablet, cardImageFromTablet, cardTextFromTablet } from "./Card";
import { ExternalLink, NewTab, StarButton, ViewInMapButton } from "./ItemActions";
import AddToCalendar from "./AddToCalendar";
import { eventOptions } from "../lib/calendar";
import { arial, eventDate } from "../lib/format";
import { linkifyText } from "@/utils/linkifyText";

// Events that belong to an exhibition show its image, laid out like ExhibitionItem:
// a 150px thumbnail beside the text from tablet width up, full bleed above it on phones.
// Not on the exhibition's own page (showRelated false), where it would repeat.
// The title is a heading: h3, under a day in the Events list or an exhibition page's "Events".
// first: "lcp" | "eager" for the cards at the top of a list (see Browse)
export default function EventItem({ item, showRelated = true, onViewInMap, headingLevel = 2, first }) {
  const Heading = `h${headingLevel}`;
  const image = showRelated && item.imageUrl && item.relatedShowSlug;
  const text = (
    <div className={`${arial} ${image ? cardTextFromTablet : ""} flex min-w-0 flex-col items-start gap-[7px] text-[16px] leading-[1.2] md:flex-1`}>
      <div className="flex w-full items-start justify-between gap-[12px]">
        <Heading className="font-bold">
          {item.url ? (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {item.title}
              <NewTab />
            </a>
          ) : (
            item.title
          )}
        </Heading>
        {/* The event's own page, or failing that its exhibition's (except on the exhibition's
            own page, which already has that arrow) */}
        <ExternalLink
          url={item.url ?? (showRelated ? item.showUrl : null)}
          label={item.url ? `Open the page for ${item.title}` : `Open the venue's page for ${item.relatedShow ?? item.title}`}
        />
      </div>
      {showRelated && item.relatedShow && (
        <p>
          Part of:{" "}
          <Link href={`/v2/show/${item.relatedShowSlug}`} className="underline">
            {item.relatedShow}
          </Link>
        </p>
      )}
      <AddToCalendar options={eventOptions(item)} name={item.title}>{eventDate(item)}</AddToCalendar>
      {item.locationName && (
        <Link href={`/v2/location/${item.locationSlug}`} className="flex items-start gap-[6px] hover:underline">
          <img src="/v2/icons/map.svg" alt="" width={14} height={14} className="mt-[3px] shrink-0" />
          <span>{item.locationName}</span>
        </Link>
      )}
      {item.note && <p className="max-w-full leading-[1.4] [overflow-wrap:anywhere]">{linkifyText(item.note)}</p>}
      {/* Pushed to the bottom, level with the thumbnail's bottom edge from tablet width up */}
      <div className="mt-auto flex items-center gap-[10px]">
        {/* Pulled in by the button's padding, so the star lines up with the text */}
        <div className="-mx-[5px]">
          <StarButton id={item._id} name={item.title} />
        </div>
        {onViewInMap && <ViewInMapButton onClick={onViewInMap} name={item.title} />}
      </div>
    </div>
  );
  if (!image) return <div className={card}>{text}</div>;
  return (
    <div className={imageCardFromTablet}>
      <Link
        href={`/v2/show/${item.relatedShowSlug}`}
        tabIndex={-1}
        aria-hidden="true"
        className={cardImageFromTablet}
      >
        {/* Remote images from many hosts, so a plain img rather than next/image */}
        <img src={item.imageUrl} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first === "lcp" ? "high" : undefined} className="size-full object-cover" />
      </Link>
      {text}
    </div>
  );
}
