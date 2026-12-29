"use client";

import Image from "next/image";
import { Logo3D } from "@/components/webgl/Logo3D";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { CityField } from "@/components/webgl/CityField";
import { Cta } from "@/components/ui/Cta";
import Shuffle from "@/components/ui/Shuffle";
import { site } from "@/content/devfest";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWebgl } from "@/lib/webgl";

gsap.registerPlugin(useGSAP);

/** `p`: 0 the city stands, 1 it is gone. Returns where the blast is in the view. */
export type HeroHandle = { seek: (p: number) => { x: number; y: number } | undefined };

export function Hero({ ref }: { ref: Ref<HeroHandle> }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<CityField | null>(null);
  const out = useRef(0);
  const reduced = useReducedMotion();
  const webgl = useWebgl();
  const [solid, setSolid] = useState(false);

  useImperativeHandle(ref, () => ({
    seek: (p) => {
      const el = root.current, f = field.current;
      out.current = p;
      if (!el) return;
      const copy = el.querySelector<HTMLElement>(".hero__copy")!, head = el.querySelector<HTMLElement>(".header")!;
      const gone = Math.min(1, p / 0.16);
      [copy, head].forEach((n) => {
        n.style.opacity = String(1 - gone);
        n.style.visibility = gone < 1 ? "" : "hidden";
      });
      copy.style.transform = `translateY(${-gone * 60}px)`;
      // without the city there is nothing to blow up: the picture just fades
      el.style.opacity = f ? "" : String(1 - p);
      el.style.visibility = p < 0.86 ? "" : "hidden";
      if (!f) return;
      f.outro = p * f.length;
      if (p < 0.86) f.start();
      else f.stop();
      return f.centre();
    },
  }));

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
    import("@/components/webgl/CityField").then(async (m) => {
      if (gone) return;
      const f = new m.CityField(cv);
      await f.warm();
      if (gone) return f.dispose();
      field.current = f;
      ro = new ResizeObserver(() => {
        f.resize(el.clientWidth, el.clientHeight);
        if (reduced) f.still();
      });
      ro.observe(el);
      if (reduced) return;
      f.outro = out.current * f.length;
      io = new IntersectionObserver(([e]) => (e.isIntersecting && out.current < 0.86 ? f.start() : f.stop()));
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
      gsap.from(".hero__tag [data-word]", { autoAlpha: 0, y: 22, duration: 0.8, ease: "expo.out", stagger: 0.07, delay: 0.55 });
      gsap.from("[data-in]", { autoAlpha: 0, y: 24, duration: 0.9, ease: "expo.out", stagger: 0.1, delay: 0.9 });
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
        <p className="heading hero__tag">
          {site.tagline.split(" ").map((w, i) => <span key={i} data-word>{w} </span>)}
        </p>
        <div className="hero__act" data-in><Cta /></div>
      </div>
    </section>
  );
}
