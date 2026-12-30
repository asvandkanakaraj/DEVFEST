import { Btn } from "./Btn";
import Magnet from "./Magnet";

/** The one main action of a page: on the main page it leads to the events, on an event's page to its form. */
export function Cta({ href = "#events" }: { href?: string }) {
  return <Magnet padding={50} magnetStrength={4}><Btn href={href}>Register now</Btn></Magnet>;
}
