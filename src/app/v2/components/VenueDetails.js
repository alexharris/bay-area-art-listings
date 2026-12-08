import Link from "next/link";
import { arial, inter, todaysHours, displayUrl, href } from "../lib/format";

// Venue name (optional), address, website and today's hours
export default function VenueDetails({ name, nameHref, address, url, hours, gap = "" }) {
  const today = todaysHours(hours);
  return (
    <div className={`flex flex-col items-start ${gap} text-[16px]`}>
      {name && (
        <p className={`${arial} font-bold leading-[1.2]`}>
          {nameHref ? (
            <Link href={nameHref} className="hover:underline">{name}</Link>
          ) : (
            name
          )}
        </p>
      )}
      {address && <p className={`${inter} leading-[1.4]`}>{address}</p>}
      {url && (
        <a href={href(url)} target="_blank" rel="noopener noreferrer" className={`${inter} leading-[1.4] hover:underline`}>
          {displayUrl(url)}
        </a>
      )}
      {today && <p className={`${arial} leading-[1.4]`}>{today}</p>}
    </div>
  );
}
