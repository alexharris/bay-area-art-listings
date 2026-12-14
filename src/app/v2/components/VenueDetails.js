import Link from "next/link";
import { NewTab } from "./ItemActions";
import { arial, todaysHours, weeklyHours, displayUrl, href } from "../lib/format";

// Venue name (optional), address, website and today's hours (if given). `heading`: the
// name is an h2 (the Locations list), so screen reader users can jump card to card.
export default function VenueDetails({ name, nameHref, address, url, hours, gap = "", heading = false }) {
  const today = todaysHours(hours);
  const Name = heading ? "h2" : "p";
  return (
    <div className={`flex flex-col items-start ${gap} text-[16px]`}>
      {name && (
        <Name className={`${arial} font-bold leading-[1.2]`}>
          {nameHref ? (
            <Link href={nameHref} className="hover:underline">{name}</Link>
          ) : (
            name
          )}
        </Name>
      )}
      {address && (
        // Directions in Google Maps, searched by name and address like the main site's link
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, address].filter(Boolean).join(" "))}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${arial} flex items-start gap-[6px] leading-[1.4] hover:underline`}
        >
          <img src="/v2/icons/map-pin.svg" alt="" width={14} height={14} className="mt-[4px] shrink-0" />
          <span className="min-w-0">{address}</span>
          <span className="sr-only"> (directions, opens in new tab)</span>
        </a>
      )}
      {url && (
        <a href={href(url)} target="_blank" rel="noopener noreferrer" className={`${arial} flex items-start gap-[6px] leading-[1.4] hover:underline`}>
          <img src="/v2/icons/globe.svg" alt="" width={14} height={14} className="mt-[4px] shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{displayUrl(url)}</span>
          <NewTab />
        </a>
      )}
      {today && (
        <p className={`${arial} flex items-start gap-[6px] leading-[1.4]`}>
          <img src="/v2/icons/clock.svg" alt="" width={14} height={14} className="mt-[4px] shrink-0" />
          <span className="min-w-0">{today}</span>
        </p>
      )}
    </div>
  );
}

// The whole week's hours, Monday first, with today in bold (venue pages)
export function WeeklyHours({ hours }) {
  const week = weeklyHours(hours);
  if (!week) return null;
  return (
    <table className={`${arial} text-[16px] leading-[1.4]`}>
      <tbody>
        {week.map(([day, time, isToday]) => (
          <tr key={day} className={isToday ? "font-bold" : ""}>
            <th scope="row" className="pr-[12px] text-left align-top [font-weight:inherit]">{day}</th>
            <td>{time}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
