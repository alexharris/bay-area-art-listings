import { card } from "./Card";
import VenueDetails from "./VenueDetails";
import { ViewInMapButton } from "./ItemActions";
import { arial } from "../lib/format";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function LocationItem({ item, onViewInMap }) {
  return (
    <div className={`${card} flex flex-col items-start gap-[7px]`}>
      <VenueDetails
        name={item.name}
        nameHref={`/v2/location/${item.slug}`}
        address={item.address}
        url={item.url}
        hours={item.hours}
        gap="gap-[3px]"
      />
      <p className={`${arial} text-[12px] text-[#6b6b6b]`}>
        {plural(item.exhibitionCount ?? 0, "exhibition")} · {plural(item.eventCount ?? 0, "event")}
      </p>
      {onViewInMap && <ViewInMapButton onClick={onViewInMap} />}
    </div>
  );
}
