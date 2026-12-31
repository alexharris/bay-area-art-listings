"use client";

// Starred exhibitions, events and venues (one list of Sanity ids), kept in localStorage under the same key as the current site's
// FavoritesContext, so exhibition stars carry over between the two (it ignores the other ids).
//
// A tiny store rather than a React context: with a context, starring one item re-rendered
// every card and star on the page. Here each StarButton re-renders only when its own item
// changes, and the list only listens while the Starred filter can use it.
import { useSyncExternalStore } from "react";

const KEY = "artboard_favorites";
const EMPTY = new Set();
const listeners = new Set();
let ids = null; // Set of starred ids, read from storage on first use

function read() {
  if (ids) return ids;
  try {
    ids = new Set(JSON.parse(localStorage.getItem(KEY)) ?? []);
  } catch {
    ids = new Set();
  }
  return ids;
}

const emit = () => listeners.forEach((l) => l());

// Stars changed in another tab
function onStorage(e) {
  if (e.key !== KEY) return;
  ids = null;
  emit();
}

function subscribe(listener) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}
const noSubscribe = () => () => {};

export function toggleStar(id) {
  const next = new Set(read());
  if (next.has(id)) next.delete(id);
  else next.add(id);
  ids = next; // a new Set, so useStarredIds sees the change
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {}
  emit();
}

// false on the server and while hydrating, then the stored value
export function useIsStarred(id) {
  return useSyncExternalStore(subscribe, () => read().has(id), () => false);
}

// The starred ids, kept current only while `enabled` (otherwise an empty set, and no
// re-render when stars change)
export function useStarredIds(enabled) {
  return useSyncExternalStore(enabled ? subscribe : noSubscribe, enabled ? read : () => EMPTY, () => EMPTY);
}
