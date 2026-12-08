import Link from "next/link";
import { card } from "./Card";
import { ViewInMapButton } from "./ItemActions";
import { arial, eventDate } from "../lib/format";

export default function EventItem({ item, showRelated = true, onViewInMap }) {
  return (
    <div className={`${card} ${arial} flex flex-col items-start gap-[7px] text-[16px] leading-[1.2]`}>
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
}
