import { card } from "./Card";
import VenueDetails from "./VenueDetails";
import { CountBadge, StarButton, ViewInMapButton } from "./ItemActions";

export default function LocationItem({ item, onViewInMap }) {
  const href = `/v2/location/${item.slug}`;
  return (
    <div className={`${card} flex flex-col items-start gap-[7px]`}>
      <VenueDetails
        name={item.name}
        nameHref={href}
        address={item.address}
        url={item.url}
        instagram={item.instagram}
        hours={item.hours}
        gap="gap-[3px]"
        heading
      />
      <div className="flex flex-wrap items-center gap-[10px]">
        {/* Pulled in by the button's padding, so the star lines up with the text */}
        <div className="-mx-[5px]">
          <StarButton id={item._id} name={item.name} />
        </div>
        {/* How many exhibitions and events are listed here; none, no badge */}
        {item.exhibitionCount > 0 && <CountBadge count={item.exhibitionCount} noun="Exhibition" href={href} name={item.name} />}
        {item.eventCount > 0 && <CountBadge count={item.eventCount} noun="Event" href={href} name={item.name} />}
        {onViewInMap && <ViewInMapButton onClick={onViewInMap} name={item.name} />}
      </div>
    </div>
  );
}
