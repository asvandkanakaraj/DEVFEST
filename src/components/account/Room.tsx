"use client";

import { Shell } from "@/components/Shell";
import { Footer } from "@/components/sections/Footer";
import { preview, useStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";

/** The frame of the pages about the person signed in. */
export function Room({ title, children }: { title: string; children: React.ReactNode }) {
  const { me } = useStore();
  return (
    <>
      <main className="room ink">
        <SiteHeader />
        <div className="grid12 room__in">
          <h1 className="display">{title}</h1>
          {me && children}
          {me && preview && <p className="room__note">Preview. Tickets and invitations are samples kept in this browser, and no money is taken.</p>}
        </div>
      </main>
      <Footer />
      <Shell />
    </>
  );
}
