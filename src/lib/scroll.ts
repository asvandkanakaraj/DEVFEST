import type Lenis from "lenis";

/** The page's smooth scroller, if it is running (it is not with reduced motion). */
export const scroller: { lenis: Lenis | null } = { lenis: null };
