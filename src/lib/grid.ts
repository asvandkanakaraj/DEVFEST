import type { Box } from "./voronoi";

/** The final board: twelve cards on one view, 4 x 3, or 3 x 4 when the view is upright. The glass and the cards both use it. */
export function board(W: number, H: number) {
  const upright = W < H;
  const cols = upright ? 3 : 4, rows = 12 / cols;
  const padX = Math.max(Math.min(64, Math.max(upright ? 12 : 20, W * 0.04)), (W - 1600) / 2), padY = Math.max(14, H * 0.05);
  const gap = Math.min(22, Math.max(8, W * 0.014));
  const w = (W - padX * 2 - gap * (cols - 1)) / cols, h = (H - padY * 2 - gap * (rows - 1)) / rows;
  // boxes in px from the centre of the view, like the shards
  const cells: Box[] = Array.from({ length: 12 }, (_, i) => ({ x: padX + (i % cols) * (w + gap) - W / 2, y: padY + Math.floor(i / cols) * (h + gap) - H / 2, w, h }));
  return { cols, rows, padX, padY, gap, w, h, cells };
}
