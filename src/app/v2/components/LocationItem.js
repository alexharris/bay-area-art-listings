import { card } from "./Card";
import VenueDetails from "./VenueDetails";
import { ViewInMapButton } from "./ItemActions";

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
      {onViewInMap && <ViewInMapButton onClick={onViewInMap} />}
    </div>
  );
}
