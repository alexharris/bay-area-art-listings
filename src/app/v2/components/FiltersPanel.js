"use client";

import { arial, TAB_FILTERS, FEATURED_FILTERS } from "../lib/format";

// Replaces the list while FILTERS is open: the featured-program chips (Further Triennial,
// SF Art Week), then County and Filters columns (Locations has no Filters column). Selected options are underlined.
export default function FiltersPanel({ tab, base, counties, county, setCounty, active, toggle, ctx }) {
  const isExhibitions = tab === "exhibitions";
  return (
    <div className="flex flex-col gap-[43px] pb-6">
      {isExhibitions && (
        <div className="flex flex-wrap gap-[16px]">
          {FEATURED_FILTERS.map((f) => {
            const count = base.filter(f.test).length;
            const on = active.includes(f.key);
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(f.key)}
                disabled={count === 0 && !on}
                className={`${arial} h-[27px] rounded-[10px] bg-[#edcf25] px-[15px] text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${on ? "underline" : ""}`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-[22px]">
        <Column heading="COUNTY">
          {counties.map((c) => (
            <Option key={c} selected={county === c} onClick={() => setCounty(county === c ? "" : c)}>
              {c}
            </Option>
          ))}
        </Column>

        {TAB_FILTERS[tab].length > 0 && (
          <Column heading="FILTERS">
            {TAB_FILTERS[tab].map((f) => {
              const count = base.filter((i) => f.test(i, ctx)).length;
              const selected = active.includes(f.key);
              return (
                <Option
                  key={f.key}
                  selected={selected}
                  disabled={count === 0 && !selected}
                  onClick={() => toggle(f.key)}
                >
                  {f.label} ({count})
                </Option>
              );
            })}
          </Column>
        )}
      </div>
    </div>
  );
}

function Column({ heading, children }) {
  return (
    <div className="flex flex-col items-start gap-[16px]">
      <p className={`${arial} text-[12px] font-bold`}>{heading}</p>
      {children}
    </div>
  );
}

function Option({ selected, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`${arial} text-left text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "underline" : "hover:underline"}`}
    >
      {children}
    </button>
  );
}
