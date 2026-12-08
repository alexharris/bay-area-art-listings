"use client";

import { arial, inter, DATE_PRESETS, inDateRange } from "../lib/format";

// Replaces the list while CALENDAR is open, like FiltersPanel. Same choices as the
// original app's "When" picker: preset ranges (left) and custom start/end dates (right).
export default function CalendarPanel({ tab, base, preset, range, setDate }) {
  const noun = tab === "events" ? "events" : "shows";

  const setFrom = (from) => {
    if (!from) return;
    const to = range?.to && range.to >= from ? range.to : from;
    setDate("custom", { from, to });
  };
  const setTo = (to) => {
    if (!to) return;
    const from = range?.from && range.from <= to ? range.from : to;
    setDate("custom", { from, to });
  };

  return (
    <div className="flex flex-col gap-[24px] pb-6">
      <p className={`${arial} text-[16px]`}>Find {noun} happening in a certain date range</p>

      <div className="grid grid-cols-2 gap-x-[22px]">
        <Column heading="DATE RANGE">
          {DATE_PRESETS.map((p) => {
            const r = p.range();
            const count = base.filter((i) => inDateRange(tab, i, r)).length;
            const selected = preset === p.key;
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={selected}
                disabled={count === 0 && !selected}
                onClick={() => setDate(p.key, r)}
                className={`${inter} text-left text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "underline" : "hover:underline"}`}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </Column>

        <Column heading="CUSTOM">
          <DateField label="Start date" value={range?.from ?? ""} onChange={setFrom} />
          <DateField label="End date" value={range?.to ?? ""} onChange={setTo} />
        </Column>
      </div>
    </div>
  );
}

function Column({ heading, children }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-[16px]">
      <p className={`${arial} text-[12px] font-bold`}>{heading}</p>
      {children}
    </div>
  );
}

function DateField({ label, value, onChange }) {
  return (
    <label className="flex w-full flex-col gap-[6px]">
      <span className={`${inter} text-[12px]`}>{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inter} h-[43px] w-full min-w-0 rounded-[13px] border border-black bg-transparent px-[9px] text-[16px] focus:outline-none`}
      />
    </label>
  );
}
