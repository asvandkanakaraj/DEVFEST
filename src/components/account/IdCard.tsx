import { prefixOf, type Student } from "@/lib/college";
import { Avatar } from "./Avatar";

/** A value on the card: unknown until it is given, then each new character lands on its own. */
const Slot = ({ text }: { text: string }) =>
  text ? <><span className="sr-only">{text}</span><span aria-hidden>{[...text].map((c, i) => <i key={`${i}${c}`}>{c}</i>)}</span></> : <span className="idc__un">Unknown</span>;

/** The student as a card. It fills in while the details are written. */
export function IdCard({ s, name, roll }: { s: Student | null; name: string; roll: string }) {
  return (
    <aside className="idc" aria-label="Your card">
      <div className="idc__top"><Avatar mail={s?.mail ?? ""} /><span>DevFest 2027</span></div>
      <p className="idc__name"><Slot text={name.trim()} /></p>
      <dl>
        <div><dt>Roll number</dt><dd><Slot text={s && roll ? `${prefixOf(s)}${roll}` : ""} /></dd></div>
        <div><dt>Year</dt><dd><Slot text={s?.year ?? ""} /></dd></div>
        <div><dt>Department</dt><dd>{s ? s.department : <Slot text="" />}</dd></div>
      </dl>
    </aside>
  );
}
