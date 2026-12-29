import type { Voice } from "@/lib/voices";

/** Words that take turns between the two voices. */
export function Voices({ text, first = "tight", className = "" }: { text: string; first?: Voice; className?: string }) {
  const second = first === "tight" ? "wide" : "tight";
  return (
    <span className={`voices ${className}`}>
      {text.split(" ").map((w, i) => <span key={i} data-word className={`v-${i % 2 ? second : first}`}>{w}{" "}</span>)}
    </span>
  );
}
