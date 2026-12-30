import { CODE, type Student } from "@/lib/college";
import { Avatar } from "./Avatar";

/** The student as a card. It fills in while the details are written. */
export function IdCard({ s, name, roll }: { s: Student | null; name: string; roll: string }) {
  const yy = s ? String(s.joined).slice(2) : "";
  return (
    <aside className="idc" aria-label="Your card">
      <div className="idc__top"><Avatar mail={s?.mail ?? "devfest"} /><span>DevFest 2027</span></div>
      <p className="idc__name" data-empty={!name.trim()}>{name.trim() || "ASVAND"}</p>
      <p className="idc__roll">{CODE} {yy}<span data-empty={!roll}>{roll || "1801035"}</span></p>
      <dl>
        <div><dt>Year</dt><dd>{s?.year ?? "From your mail"}</dd></div>
        <div><dt>Department</dt><dd>{s?.department ?? "From your mail"}</dd></div>
      </dl>
    </aside>
  );
}
