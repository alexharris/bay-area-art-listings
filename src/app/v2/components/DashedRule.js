// Every dashed line in v2 uses this one look: 1px, 2px dash, 2px gap (matching the Figma
// lines), in DASH grey. Browsers' own dashed borders and underlines draw longer dashes
// that vary by browser, so boxes and underlines are drawn here too rather than with
// border-dashed / decoration-dashed.
export const DASH = "#b9b9b9";

const dashes = (color) => `repeating-linear-gradient(to right, ${color} 0 2px, transparent 2px 4px)`;

// Divider
export default function DashedRule({ className = "" }) {
  return <div role="presentation" className={`h-px w-full ${className}`} style={{ backgroundImage: dashes(DASH) }} />;
}

// Outline for a box with 10px corners: spread as style={dashedBox} on an element with no
// border of its own. An SVG stroke, so the dashes follow the corners. Twice the width,
// as the rect's edge sits on the box's edge and only the inner half shows.
export const dashedBox = {
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="10" ry="10" fill="none" stroke="${DASH}" stroke-width="2" stroke-dasharray="2 2"/></svg>`
  )}")`,
};

// Underline for inline text: spread as style={dashedUnderline}. Follows wrapped lines.
// The color is the --dash variable (DASH unless set), so a hover can darken it, e.g.
// group-hover:[--dash:#000].
export const dashedUnderline = {
  backgroundImage: dashes(`var(--dash, ${DASH})`),
  backgroundSize: "100% 1px",
  backgroundPosition: "0 100%",
  backgroundRepeat: "no-repeat",
  paddingBottom: "2px",
  boxDecorationBreak: "clone",
  WebkitBoxDecorationBreak: "clone",
};
