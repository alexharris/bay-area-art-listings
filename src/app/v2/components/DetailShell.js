import BackButton from "./BackButton";
import VenueMap from "./VenueMap";
import { arial } from "../lib/format";

// Scrolling content column on the left (starting with the back button), map centred
// on the venue on the right. Both sit directly under the header, like the list pages.
// `points` is every venue; the one in `venuePoint` is highlighted and centred.
// `actions` (optional) sit at the right end of the back button's row.
export default function DetailShell({ backHref, venuePoint, points, actions, children }) {
  return (
    <div className="flex flex-col gap-[24px] lg:h-[calc(100dvh-97px)] lg:min-h-[600px] lg:flex-row">
      <div className="flex min-w-0 flex-col gap-[15px] pb-6 lg:w-[528px] lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <BackButton fallbackHref={backHref} />
          {actions}
        </div>
        <div>{children}</div>
      </div>
      {venuePoint && (
        <div className="h-[300px] min-w-0 lg:h-auto lg:flex-1">
          <VenueMap points={withVenue(points, venuePoint)} focus={venuePoint} highlight={venuePoint.name} />
        </div>
      )}
    </div>
  );
}

// Make sure the page's own venue is on the map even if the venue list missed it
function withVenue(points, venuePoint) {
  if (!points) return [venuePoint];
  return points.some((p) => p.name === venuePoint.name) ? points : [...points, venuePoint];
}

export function SectionHeading({ children }) {
  return <h2 className={`${arial} text-[24px] leading-[40px]`}>{children}</h2>;
}
