import { useSyncExternalStore } from "react";

/* The events a visitor is trying out in the timetable. Kept in this browser only; nothing is registered by it. */

const KEY = "devfest:draft";
const NONE: string[] = [];
let tried: string[] | null = null;
const listeners = new Set<() => void>();

function read() {
  if (tried) return tried;
  try {
    const got: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    tried = Array.isArray(got) ? got.filter((s) => typeof s === "string") : NONE;
  } catch {
    tried = NONE;
  }
  return tried;
}
/** `next`: the slugs of the events. */
export function setDraft(next: string[]) {
  tried = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private windows: it lasts as long as the page
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useDraft = () => useSyncExternalStore(subscribe, read, () => NONE);
