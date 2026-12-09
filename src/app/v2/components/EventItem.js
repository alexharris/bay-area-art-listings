import Link from "next/link";
import { card } from "./Card";
import { ViewInMapButton } from "./ItemActions";
import { arial, eventDate } from "../lib/format";

// Events that belong to an exhibition show its image, laid out like ExhibitionItem:
// a 150px thumbnail beside the text on desktop, full width above it on phones.
// Not on the exhibition's own page (showRelated false), where it would repeat.
export default function EventItem({ item, showRelated = true, onViewInMap }) {
  const image = showRelated && item.imageUrl && item.relatedShowSlug;
  const text = (
    <div className={`${arial} flex min-w-0 flex-col items-start gap-[7px] text-[16px] leading-[1.2] lg:flex-1`}>
      <p className="font-bold">
        {item.url ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {item.title}
          </a>
        ) : (
          item.title
        )}
      </p>
      {showRelated && item.relatedShow && (
        <Link href={`/v2/show/${item.relatedShowSlug}`} className="hover:underline">
          Part of: {item.relatedShow}
        </Link>
      )}
      <p>{eventDate(item)}</p>
      {item.locationName && (
        <Link href={`/v2/location/${item.locationSlug}`} className="hover:underline">
          {item.locationName}
        </Link>
      )}
      {onViewInMap && <ViewInMapButton onClick={onViewInMap} />}
    </div>
  );
  if (!image) return <div className={card}>{text}</div>;
  return (
    <div className={`${card} flex flex-col gap-[15px] lg:flex-row lg:gap-[12px]`}>
      <Link
        href={`/v2/show/${item.relatedShowSlug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="aspect-[11/8] w-full shrink-0 overflow-hidden rounded-[4px] bg-[#f2f2f2] lg:size-[150px]"
      >
        {/* Remote images from many hosts, so a plain img rather than next/image */}
        <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
      </Link>
      {text}
    </div>
  );
}
