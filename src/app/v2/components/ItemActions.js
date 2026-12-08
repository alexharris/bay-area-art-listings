"use client";

// Favorites aren't wired up in v2 yet
export function StarButton({ label = "Star exhibition" }) {
  return (
    <button type="button" aria-label={label}>
      <img src="/v2/icons/star.svg" alt="" width={20} height={20} />
    </button>
  );
}

export function ShareButton({ title, path }) {
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to do
    }
  }
  return (
    <button type="button" aria-label="Share" onClick={share} className="pt-[2px]">
      <img src="/v2/icons/share.svg" alt="" width={16} height={16} />
    </button>
  );
}

// Flies the map to this item's venue (on phones, switches to the map first)
export function ViewInMapButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[22px] items-center rounded-[16px] bg-[#f5f5f5] px-[10px] font-[family-name:var(--font-inter)] text-[11px] hover:bg-[#ebebeb]"
    >
      View in Map
    </button>
  );
}
