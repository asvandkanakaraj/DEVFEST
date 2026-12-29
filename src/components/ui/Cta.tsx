import Magnet from "./Magnet";
import { cta } from "@/content/devfest";

export function Arrow() {
  return (
    <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden>
      <path d="M2 0h10v10h-2V4H8v2H6v2H4v2H2v2H0v-2h2V8h2V6h2V4h2V2H2z" />
    </svg>
  );
}

/** The one main action of the page. `href`: an event's own registration page. */
export function Cta({ href }: { href?: string }) {
  return (
    <Magnet padding={50} magnetStrength={4}>
      <a className="btn" href={href ?? cta.href} target="_blank" rel="noopener noreferrer">
        {href ? "Register now" : cta.label}
        <Arrow />
      </a>
    </Magnet>
  );
}
