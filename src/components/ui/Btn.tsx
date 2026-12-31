"use client";

import Link from "next/link";
import { onMainSite } from "@/lib/api";

export const ARROW = "M7 17 17 7M8.5 7H17v8.5";
export function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ARROW} /></svg>;
}

type Props = { children: string; href?: string; tone?: "pink" | "line"; disabled?: boolean; onClick?: () => void; className?: string };

/**
 * The button of the site: a plain pill whose letters roll over one after another and whose arrow flies
 * on. In a form it submits, unless it is given `onClick`.
 */
export function Btn({ children, href, tone = "pink", disabled, onClick, className = "" }: Props) {
  const inner = (
    <>
      <span className="btn__t">
        <span className="sr-only">{children}</span>
        <span aria-hidden>{[...children].map((c, i) => <i key={i} data-l={c} style={{ "--k": i } as React.CSSProperties}>{c}</i>)}</span>
      </span>
      <span className="btn__go"><Arrow /><Arrow /></span>
    </>
  );
  const look = `btn btn--${tone} ${className}`;
  if (!href) return <button className={look} type={onClick ? "button" : "submit"} disabled={disabled} onClick={onClick}>{inner}</button>;
  // the shell turns "#" links into cuts or smooth scrolls; the main website is another project
  if (href.startsWith("#") || onMainSite(href)) return <a className={look} href={href}>{inner}</a>;
  return <Link className={look} href={href}>{inner}</Link>;
}
