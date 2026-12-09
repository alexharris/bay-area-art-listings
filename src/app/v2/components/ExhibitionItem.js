"use client";

import Link from "next/link";
import { card } from "./Card";
import { ShareButton, StarButton, ViewInMapButton } from "./ItemActions";
import { arial, dateRange } from "../lib/format";

// Desktop: 150px thumbnail beside the text. Mobile: full-width image above it.
export default function ExhibitionItem({ item, onViewInMap }) {
  const href = `/v2/show/${item.slug}`;
  return (
    <div className={`${card} flex flex-col gap-[15px] lg:flex-row lg:gap-[12px]`}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="aspect-[11/8] w-full shrink-0 overflow-hidden rounded-[4px] bg-[#f2f2f2] lg:size-[150px]"
      >
        {item.eventImageUrl && (
          // Remote images from many hosts, so a plain img rather than next/image
          <img src={item.eventImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </Link>
      <div className={`${arial} flex min-w-0 flex-col items-start gap-[2px] text-[16px] leading-[1.2] lg:flex-1 lg:gap-[7px]`}>
        <Link href={href} className="font-bold hover:underline">
          {item.Event}
        </Link>
        <p>{dateRange(item.StartDate, item.EndDate)}</p>
        {item.locationName && (
          <Link href={`/v2/location/${item.locationSlug}`} className="hover:underline">
            {item.locationName}
          </Link>
        )}
        <div className="flex items-center gap-[10px]">
          <StarButton />
          <ShareButton title={item.Event} path={`/show/${item.slug}`} />
          {onViewInMap && <ViewInMapButton onClick={onViewInMap} />}
        </div>
      </div>
    </div>
  );
}
