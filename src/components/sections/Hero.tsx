"use client";

import Image from "next/image";
import { Logo3D } from "@/components/webgl/Logo3D";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { CityField } from "@/components/webgl/CityField";
import { Cta } from "@/components/ui/Cta";
import Shuffle from "@/components/ui/Shuffle";
import SplitText from "@/components/ui/SplitText";
import { site } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWebgl } from "@/lib/webgl";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<CityField | null>(null);
  const reduced = useReducedMotion();
  const webgl = useWebgl();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!webgl || !el || !cv) return;
    let gone = false;
    let ro: ResizeObserver | undefined, io: IntersectionObserver | undefined;
    const at = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
    };
    const move = (e: PointerEvent) => {
      const f = field.current;
      if (!f || e.pointerType !== "mouse") return;
      f.pointer = at(e);
      el.style.cursor = !reduced && f.over(f.pointer.x, f.pointer.y) ? "crosshair" : "";
    };
    // a click anywhere on a tower sends the cursor into that exact spot
    const click = (e: MouseEvent) => {
      if (reduced || (e.target as Element).closest("a")) return;
      const p = at(e);
      field.current?.strike(p.x, p.y);
    };
    const leave = () => {
      if (field.current) field.current.pointer = null;
    };
    import("@/components/webgl/CityField").then((m) => {
      if (gone) return;
      const f = new m.CityField(cv);
      field.current = f;
      ro = new ResizeObserver(() => {
        f.resize(el.clientWidth, el.clientHeight);
        if (reduced) f.still();
      });
      ro.observe(el);
      if (reduced) return;
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? f.start() : f.stop()));
      io.observe(el);
    }).catch(() => {});
    el.addEventListener("click", click);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      gone = true;
      ro?.disconnect();
      io?.disconnect();
      el.removeEventListener("click", click);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      field.current?.dispose();
      field.current = null;
    };
  }, [webgl, reduced]);

  useGSAP(
    () => {
      if (reduced) return;
      gsap.from("[data-in]", { autoAlpha: 0, y: 24, duration: 0.9, ease: "expo.out", stagger: 0.1, delay: 0.9 });
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom top",
        onUpdate: (s) => {
          if (field.current) field.current.scroll = s.progress;
        },
      });
      gsap.to(".hero__copy", { yPercent: -14, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "45% top", scrub: true } });
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} className="hero ink">
      <canvas ref={canvas} aria-hidden />
      <header className="header">
        <nav aria-label="Main">
          {site.nav.map((n) => (
            <a key={n.href} className="link" href={n.href} aria-label={n.label}>
              <Shuffle text={n.label} tag="span" className="nav__t" shuffleDirection="up" duration={0.28} stagger={0.02} shuffleTimes={1} animationMode="evenodd" triggerOnHover respectReducedMotion />
            </a>
          ))}
        </nav>
        <Image className="header__logo" src="/brand/devs.webp" alt="DEVS. Code. Coffee. Repeat." width={446} height={186} loading="eager" />
      </header>
      <div className="grid12 hero__copy">
        <h1 className="hero__logo" data-solid={solid}>
          <Image src="/brand/devfest.webp" alt="DevFest 2027" width={1248} height={535} preload sizes="(min-width: 64rem) 58vw, 92vw" />
          {webgl && <Logo3D onReady={() => setSolid(true)} />}
        </h1>
        <div className="hero__tag">
          <SplitText text={site.tagline} tag="p" className="m-0" splitType="words, chars" delay={18} duration={0.6} from={{ opacity: 0, y: 18 }} to={{ opacity: 1, y: 0 }} trigger="load" textAlign="left" />
        </div>
        <div className="hero__act" data-in><Cta /></div>
      </div>
    </section>
  );
}
