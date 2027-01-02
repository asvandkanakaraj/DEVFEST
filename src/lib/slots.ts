/* When an event runs, read from its written time, and which events run at the same time. */

/** The day of the month, and the start and end in minutes after midnight. */
export type Slot = { day: number; from: number; to: number };

/** "9:00 AM", "1 PM", "13:00" or "13:00:00". */
function clock(t: string) {
  const m = t.trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2}(?:\.\d+)?)?\s*(?:([ap])\.?m\.?)?$/i);
  if (!m) return NaN;
  const h = m[3] ? (+m[1] % 12) + (m[3].toLowerCase() === "p" ? 12 : 0) : +m[1];
  return h * 60 + +(m[2] ?? 0);
}

/** From "20 January 2027, 9:00 AM to 1:00 PM"; the date may also be "2027-01-20". Null if it cannot be read. */
export function slotOf(when: string): Slot | null {
  const cut = when.lastIndexOf(", ");
  const date = when.slice(0, cut), [from, to] = when.slice(cut + 2).split(" to ").map(clock);
  const day = +(date.match(/\d{4}-\d{2}-(\d{2})/) ?? date.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/) ?? [])[1]!;
  return cut > 0 && day && to > from ? { day, from, to } : null;
}

/** One may start the minute the other ends. */
export const overlap = (a: Slot | null, b: Slot | null) => !!a && !!b && a.day === b.day && a.from < b.to && b.from < a.to;

const time = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;
/** The backend's date and times, whichever way it writes them, in the form of `when`. */
export function whenOf(date: string, from: string, to: string) {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(date);
  const day = iso ? new Date(date.slice(0, 10)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : date;
  const slot = slotOf(`${date}, ${from} to ${to}`);
  return `${day}, ${slot ? `${time(slot.from)} to ${time(slot.to)}` : `${from} to ${to}`}`;
}
