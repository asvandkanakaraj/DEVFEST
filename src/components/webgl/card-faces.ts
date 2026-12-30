import { ARROW } from "@/components/ui/Btn";
import type { Box } from "@/lib/voronoi";

/**
 * The twelve cards as the page sets them, copied from the page onto one view-sized picture. The glass
 * wears it while it turns into cards, so nothing jumps when the real ones take over.
 */
export function drawFaces(cards: HTMLElement[], cells: Box[], W: number, H: number, dpr: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const x = c.getContext("2d")!;
  x.setTransform(dpr, 0, 0, dpr, c.width / 2, c.height / 2);
  cards.forEach((card, i) => {
    const o = card.getBoundingClientRect(), dx = cells[i].x - o.x, dy = cells[i].y - o.y;
    const art = card.querySelector("canvas");
    if (art) {
      const r = art.getBoundingClientRect(), k = Math.min(r.width / art.width, r.height / art.height), w = art.width * k, h = art.height * k;
      x.drawImage(art, r.x + dx + (r.width - w) / 2, r.y + dy + (r.height - h) / 2, w, h);
    }
    card.querySelectorAll<HTMLElement>(".ecard__name, .ecard__line").forEach((el) => {
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
      if (!text || !el.offsetWidth) return;
      const css = getComputedStyle(text.parentElement!);
      x.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      x.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
      x.fillStyle = css.color;
      const up = x.measureText("x").fontBoundingBoxAscent, range = document.createRange();
      for (const m of text.data.matchAll(/\S+/g)) {
        range.setStart(text, m.index);
        range.setEnd(text, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        x.fillText(m[0], r.x + dx, r.y + dy + up);
      }
    });
    const arrow = card.querySelector("svg"), r = arrow?.getBoundingClientRect();
    if (r?.width) {
      x.save();
      x.translate(r.x + dx, r.y + dy);
      x.scale(r.width / 24, r.height / 24);
      x.strokeStyle = "#fff";
      x.lineWidth = 2.6;
      x.lineCap = x.lineJoin = "round";
      x.stroke(new Path2D(ARROW));
      x.restore();
    }
  });
  return c;
}
