/** The page's two voices, cut from one variable font: light and wide, heavy and narrow. */
export type Voice = "wide" | "tight";

/** The same voices for canvas text. */
export const canvasFont = (v: Voice, px: number, family: string) => `${v === "wide" ? "300 expanded" : "900 condensed"} ${px}px ${family}`;
export const monaFamily = () => getComputedStyle(document.documentElement).getPropertyValue("--font-mona").trim();
export const loadVoices = (family: string) => Promise.all([document.fonts.load(canvasFont("wide", 40, family)), document.fonts.load(canvasFont("tight", 40, family))]);
/** Names open heavy; every second word is light. */
export const nameVoice = (i: number): Voice => (i % 2 ? "wide" : "tight");
