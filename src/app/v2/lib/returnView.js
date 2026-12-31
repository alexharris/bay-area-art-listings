// Where the list pages were when you left them for a show or venue page (map or list on
// phones, the map's position, the "View in Map" venue), so Back can put it all back.
// Kept in module scope: it lasts as long as you move around inside the site, and starts
// afresh on a full page load. Filters aren't here, since they live in the URL.
let saved = {}; // { url, mobileMap, target, camera: { center, zoom } }
let popped = null; // the address the browser's (or our) Back or Forward last went to

const here = () => window.location.pathname + window.location.search;

if (typeof window !== "undefined") {
  // Capture, so it's noted before Next's own listener starts showing the page
  window.addEventListener("popstate", () => (popped = here()), true);
}

// The saved view, if the page now opening was reached with Back and is the one it was
// saved on; otherwise null (links to it, like the logo, start fresh)
export function peekReturnView() {
  return popped !== null && popped === saved.url && popped === here() ? saved : null;
}

// Called once a list page is showing: from here on, a Back is a new one
export function startView(restored) {
  popped = null;
  saved = { ...restored, url: here() };
}

// A new object each time, so a view already handed out by peekReturnView doesn't change
export function rememberView(changes) {
  saved = { ...saved, ...changes };
}
export const rememberUrl = () => rememberView({ url: here() });
