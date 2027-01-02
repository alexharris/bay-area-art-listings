"use client";

import { arial, TAB_FILTERS, featuredFor } from "../lib/format";

// Replaces the list while FILTERS is open: County and Filters columns, with the featured
// programs (Further Triennial, SF Art Week) in yellow at the top of the Filters one.
// Locations' only filter is Starred, which desktop has a button for, so there it has no
// Filters column. Selected options are underlined.
export default function FiltersPanel({ tab, base, counties, county, setCounty, near, active, toggle, ctx }) {
  return (
    // Phones: the filters column is the wider one, so the yellow labels fit on one line
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-[22px] pb-6 lg:grid-cols-2">
      <Column heading="COUNTY">
        <NearMe near={near} />
        {counties.map((c) => (
          <Option key={c} selected={county === c} onClick={() => setCounty(county === c ? "" : c)}>
            {c}
          </Option>
        ))}
      </Column>

      <Column heading="FILTERS" className={tab === "locations" ? "lg:hidden" : ""}>
        {/* Featured programs, in yellow. The box reaches 8px to the left so its text
            lines up with the other filters, and is a row high so the rows do too. */}
        {featuredFor(tab).map((f) => {
          const count = base.filter(f.test).length;
          const on = active.includes(f.key);
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(f.key)}
              disabled={count === 0 && !on}
              className={`${arial} -ml-[8px] h-[24px] whitespace-nowrap rounded-[8px] bg-[#edcf25] px-[8px] text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${on ? "underline" : "hover:underline"}`}
            >
              {f.label} ({count})
            </button>
          );
        })}
        {TAB_FILTERS[tab].map((f) => {
          const count = base.filter((i) => f.test(i, ctx)).length;
          const selected = active.includes(f.key);
          return (
            <Option
              key={f.key}
              selected={selected}
              disabled={count === 0 && !selected}
              onClick={() => toggle(f.key)}
              // Desktop has a Starred button beside FILTERS and CALENDAR instead
              className={f.key === "starred" ? "lg:hidden" : ""}
            >
              {f.label} ({count})
            </Option>
          );
        })}
      </Column>
    </div>
  );
}

// First in the county list: venues within a few miles of this device. Turning it on asks
// the browser for the position; the distance slider shows once there is one.
function NearMe({ near }) {
  const { at, radius, setRadius, status, locate, clear } = near;
  const locating = status === "locating";
  return (
    <>
      <Option selected={Boolean(at)} onClick={at || locating ? clear : locate}>
        {locating ? "Locating…" : "Near Me"}
      </Option>
      {at && (
        <label className={`${arial} flex w-full max-w-[200px] flex-col gap-[4px] pb-[4px] text-[12px]`}>
          Within {radius} mi
          <input
            type="range"
            min={1}
            max={10}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            aria-label="Distance in miles"
            className="w-full cursor-pointer accent-black"
          />
        </label>
      )}
      <p role="status" className={`${arial} max-w-[200px] text-[12px] ${status && !locating ? "" : "sr-only"}`}>
        {locating ? "" : status}
      </p>
    </>
  );
}

function Column({ heading, className = "", children }) {
  return (
    <div className={`flex flex-col items-start gap-[8px] ${className}`}>
      <p className={`${arial} text-[12px] font-bold`}>{heading}</p>
      {children}
    </div>
  );
}

function Option({ selected, disabled, onClick, className = "", children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`${arial} text-left text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "underline" : "hover:underline"} ${className}`}
    >
      {children}
    </button>
  );
}
