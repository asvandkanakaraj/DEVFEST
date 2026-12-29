import type Lenis from "lenis";

/** The page's smooth scroller, if it is running (it is not with reduced motion). */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export function scrollToY(y: number) {
  if (scroller.lenis) scroller.lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y });
}
