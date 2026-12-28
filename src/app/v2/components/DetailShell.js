import BackButton from "./BackButton";
import { MapView } from "./MapFrame";
import { arial } from "../lib/format";

// Scrolling content column (starting with the back button). The map centred on the
// venue is the layout's (see MapFrame) on desktop, and sits below the content on phones.
// `points` is every venue; the one in `venuePoint` is highlighted and centred.
// `actions` (optional) sit at the right end of the back button's row. `mapLabel` names the
// map legend's yellow dots.
export default function DetailShell({ backHref, venuePoint, points, actions, mapLabel, children }) {
  return (
    <div className="flex flex-col gap-[24px] lg:h-full">
      {/* Desktop: 7px wider than the content, so the actions' round buttons, which reach
          past its right edge to line their icons up with it, don't make it scroll sideways.
          relative: hidden screen-reader labels (sr-only) are absolutely positioned, and
          without it those below the fold stretch the whole page, so the page scrolls too */}
      <div className="relative flex min-w-0 flex-col gap-[15px] pb-6 lg:-mr-[7px] lg:h-full lg:overflow-y-auto lg:pr-[7px]">
        {/* Stays at the top while the page scrolls (the column itself on desktop, the
            page on phones), on white so the content passes cleanly underneath. On phones
            it keeps a little white above it once it reaches the screen's top edge. */}
        <div className="sticky top-0 z-10 -my-[8px] flex items-center justify-between gap-4 bg-white py-[8px] lg:mt-0 lg:pt-0">
          <BackButton fallbackHref={backHref} />
          {actions}
        </div>
        <div>{children}</div>
      </div>
      {/* Without a venue location there's nothing to centre on: all venues on desktop, no map on phones */}
      <MapView
        points={venuePoint ? withVenue(points, venuePoint) : (points ?? [])}
        focus={venuePoint ?? null}
        highlight={venuePoint?.name ?? null}
        defaultLabel={mapLabel}
        mobile={!!venuePoint}
        className="h-[300px] min-w-0"
      />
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
