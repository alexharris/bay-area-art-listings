import BackButton from "./BackButton";
import VenueMap from "./VenueMap";
import { arial } from "../lib/format";

// Scrolling content column on the left (starting with the back button), map centred
// on the venue on the right. Both sit directly under the header, like the list pages.
export default function DetailShell({ backHref, venuePoint, children }) {
  return (
    <div className="flex flex-col gap-[24px] lg:h-[calc(100dvh-128px)] lg:min-h-[600px] lg:flex-row">
      <div className="flex min-w-0 flex-col gap-[15px] pb-6 lg:w-[528px] lg:shrink-0 lg:overflow-y-auto">
        <BackButton fallbackHref={backHref} />
        <div>{children}</div>
      </div>
      {venuePoint && (
        <div className="h-[300px] min-w-0 lg:h-auto lg:flex-1">
          <VenueMap points={[venuePoint]} focus={venuePoint} />
        </div>
      )}
    </div>
  );
}

export function SectionHeading({ children }) {
  return <h2 className={`${arial} text-[24px] leading-[40px]`}>{children}</h2>;
}
