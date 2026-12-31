import { SECTION_COLORS } from "../lib/format";

// Each section's shape, in a 12x12 box: beside its tab and in the map's legend. The map
// draws its markers in the same shapes (see markerImage in VenueMapGL).
const SHAPES = {
  exhibitions: <rect x="0.5" y="0.5" width="11" height="11" />,
  events: <circle cx="6" cy="6" r="6" />,
  locations: <path d="M6 0.5L12 11.5H0Z" />,
};

export default function SectionShape({ section, color = SECTION_COLORS[section].open, size = 12, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 ${className}`} fill={color}>
      {SHAPES[section]}
    </svg>
  );
}
