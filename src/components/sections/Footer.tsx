import Image from "next/image";
import { site } from "@/content/devfest";

export function Footer() {
  return (
    <footer className="footer ink">
      <div className="grid12">
        <div><Image src="/devfest/brand/devs.webp" alt="DEVS" width={446} height={186} /></div>
        <address>
          <a href={`mailto:${site.email}`} aria-label={`Mail ${site.email}`}>
            <svg viewBox="0 0 32 32" aria-hidden><path d="M3 6.5h26v19H3zM3 7l13 10.5L29 7" /></svg>
          </a>
          <a href={site.instagram.href} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${site.instagram.label}`}>
            <svg viewBox="0 0 32 32" aria-hidden><rect x="4" y="4" width="24" height="24" rx="7" /><circle cx="16" cy="16" r="5.6" /><path d="M22.6 9.4h.01" /></svg>
          </a>
        </address>
      </div>
    </footer>
  );
}
