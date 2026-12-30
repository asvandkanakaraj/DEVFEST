import Magnet from "./Magnet";

export function Arrow() {
  return (
    <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden>
      <path d="M2 0h10v10h-2V4H8v2H6v2H4v2H2v2H0v-2h2V8h2V6h2V4h2V2H2z" />
    </svg>
  );
}

/** The one main action of a page: on the main page it leads to the events, on an event's page to its form. */
export function Cta({ href = "#events" }: { href?: string }) {
  const away = href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <Magnet padding={50} magnetStrength={4}>
      <a className="btn" href={href} {...away}>
        Register now
        <Arrow />
      </a>
    </Magnet>
  );
}
