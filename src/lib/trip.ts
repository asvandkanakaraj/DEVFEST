/** The way between the cards and an event's page. GlassTrip, in the root layout, plays it. */
export const trip = {
  /** The event last opened from its card: coming home leads back to that card. */
  event: null as number | null,
  /** The glass covers the page: its opening waits. */
  covered: false,
  /** Set by the glass: the home page calls it once its cards stand. */
  home: null as (() => void) | null,
};
const OPEN = "devfest:open", BROWSE = "devfest:browse", SHOWN = "devfest:shown";
export type OpenDetail = { i: number; from: HTMLElement };

/** Zooms into the tile `from` and on to the page of event `i`. */
export const openEvent = (i: number, from: HTMLElement) => window.dispatchEvent(new CustomEvent<OpenDetail>(OPEN, { detail: { i, from } }));
/** Back from the page of event `i` into its card. */
export const browseEvents = (i: number) => window.dispatchEvent(new CustomEvent<number>(BROWSE, { detail: i }));

/** Runs `play` when the page can be seen: at once, or when the glass has cleared. */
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
