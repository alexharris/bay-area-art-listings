// 1px dashed divider: 2px dash, 2px gap, matching the Figma lines.
// Color comes from the text color (e.g. text-[#b9b9b9] or text-black).
export default function DashedRule({ className = "" }) {
  return (
    <div
      role="presentation"
      className={`h-px w-full ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(to right, currentColor 0 2px, transparent 2px 4px)",
      }}
    />
  );
}
