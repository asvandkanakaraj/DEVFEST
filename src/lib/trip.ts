/** The way between the cards and an event's page. Trip, in the root layout, plays it. */
export const trip = {
  /** The event last opened from its card: coming home leads back to that card. */
  event: null as number | null,
  /** The page is dark: its opening waits. */
  covered: false,
  /** Set by Trip: the home page calls it once its cards stand. */
  home: null as (() => void) | null,
};
const OPEN = "devfest:open", BROWSE = "devfest:browse", SHOWN = "devfest:shown";
export type OpenDetail = { i: number; from: HTMLElement };

/** On to the page of event `i`, carrying the drawing of the tile `from`. */
export const openEvent = (i: number, from: HTMLElement) => window.dispatchEvent(new CustomEvent<OpenDetail>(OPEN, { detail: { i, from } }));
/** Back from the page of event `i` into its card. */
export const browseEvents = (i: number) => window.dispatchEvent(new CustomEvent<number>(BROWSE, { detail: i }));

/** Runs `play` when the page can be seen: at once, or when the light comes back. */
export function whenShown(play: () => void) {
  if (!trip.covered) {
    play();
    return () => {};
  }
  window.addEventListener(SHOWN, play, { once: true });
  return () => window.removeEventListener(SHOWN, play);
}
export const shown = () => {
  trip.covered = false;
  window.dispatchEvent(new Event(SHOWN));
};
export { OPEN, BROWSE };
