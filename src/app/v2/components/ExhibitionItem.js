"use client";

import Link from "next/link";
import { imageCard, cardImage, cardText } from "./Card";
import { CountBadge, ExternalLink, ShareButton, StarButton, ViewInMapButton } from "./ItemActions";
import AddToCalendar from "./AddToCalendar";
import { exhibitionOptions } from "../lib/calendar";
import { arial, dateRange } from "../lib/format";

// Desktop: 150px thumbnail beside the text. Mobile: full-bleed image above it.
// The title is a heading (h2 in the lists, h3 under a venue page's "Exhibitions"), so
// screen reader users can jump card to card.
// first: "lcp" | "eager" for the cards at the top of a list (see Browse)
export default function ExhibitionItem({ item, onViewInMap, headingLevel = 2, first }) {
  const href = `/v2/show/${item.slug}`;
  const Heading = `h${headingLevel}`;
  return (
    <div className={imageCard}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={cardImage}
      >
        {item.eventImageUrl && (
          // Remote images from many hosts, so a plain img rather than next/image
          <img src={item.eventImageUrl} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first === "lcp" ? "high" : undefined} className="size-full object-cover" />
        )}
      </Link>
      <div className={`${arial} ${cardText} flex min-w-0 flex-col items-start gap-[7px] text-[16px] leading-[1.2] lg:flex-1`}>
        <div className="flex w-full items-start justify-between gap-[12px]">
          <Heading className="font-bold">
            <Link href={href} className="hover:underline">
              {item.Event}
            </Link>
          </Heading>
          <ExternalLink url={item.url} label={`Open the venue's page for ${item.Event}`} />
        </div>
        <AddToCalendar options={exhibitionOptions(item)} name={item.Event}>{dateRange(item.StartDate, item.EndDate)}</AddToCalendar>
        {item.locationName && (
          <Link href={`/v2/location/${item.locationSlug}`} className="flex items-start gap-[6px] hover:underline">
            <img src="/v2/icons/map.svg" alt="" width={14} height={14} className="mt-[3px] shrink-0" />
            <span>{item.locationName}</span>
          </Link>
        )}
        {/* Pushed to the bottom, level with the thumbnail's bottom edge on desktop */}
        <div className="mt-auto flex items-center gap-[10px]">
          {/* Pulled in by the icon buttons' padding, so the icons line up with the text */}
          <div className="-ml-[5px] -mr-[7px] flex items-center gap-[2px]">
            <StarButton id={item._id} name={item.Event} />
            <ShareButton title={item.Event} path={`/v2/show/${item.slug}`} />
          </div>
          {item.eventCount > 0 && <CountBadge count={item.eventCount} noun="Event" href={href} name={item.Event} />}
          {onViewInMap && <ViewInMapButton onClick={onViewInMap} name={item.Event} />}
        </div>
      </div>
    </div>
  );
}
