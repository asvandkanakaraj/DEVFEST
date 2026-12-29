/** The page's one text voice, for text drawn on a canvas. */
export const canvasFont = (px: number, family: string) => `800 ${px}px ${family}`;
export const monaFamily = () => getComputedStyle(document.documentElement).getPropertyValue("--font-mona").trim();
export const loadType = (family: string) => document.fonts.load(canvasFont(40, family));
