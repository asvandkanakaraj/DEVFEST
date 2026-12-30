import { noise1 } from "@/lib/voronoi";

const ASK = "M2 0h3v1h-3zM1 1h1v1h-1zM5 1h1v2h-1zM4 3h1v1h-1zM3 4h1v1h-1zM3 6h1v1h-1z";

/** A small pixel face for a mail: always the same one, mirrored left to right. Without a mail, a question mark. */
export function Avatar({ mail }: { mail: string }) {
  let seed = 11, d = mail ? "" : ASK;
  for (const c of mail) seed = (seed * 33 + c.charCodeAt(0)) % 9973;
  if (mail) for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) if (noise1(y * 4 + x, seed) > 0.48) d += `M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`;
  return <svg className="avatar" viewBox="-1 -1 9 9" shapeRendering="crispEdges" aria-hidden><path d="M-1-1h9v9h-9z" fill={mail ? "var(--pink)" : "#d9d9d3"} /><path d={d} fill="var(--ink)" /></svg>;
}
