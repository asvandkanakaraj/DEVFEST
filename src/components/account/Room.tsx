"use client";

import { Shell } from "@/components/Shell";
import { Footer } from "@/components/sections/Footer";
import { preview, useStore } from "@/lib/store";
import { Deck } from "./Deck";
import { GoogleButton } from "./GoogleButton";
import { IdCard } from "./IdCard";
import { SiteHeader } from "./SiteHeader";

/** The frame of the pages behind the sign-in. `ask`: the one line for someone who is not signed in. */
export function Room({ title, ask, deck, children }: { title: string; ask: string; deck?: boolean; children: React.ReactNode }) {
  const { ready, me } = useStore();
  return (
    <>
      <main className="room ink">
        <SiteHeader />
        {ready && !me ? (
          <div className="grid12 gate">
            <div className="gate__say">
              <h1 className="display">{ask}</h1>
              <GoogleButton />
            </div>
            {deck ? <Deck /> : <IdCard s={null} name="" roll="" />}
          </div>
        ) : (
          <div className="grid12 room__in">
            <h1 className="display">{title}</h1>
            {me && children}
            {me && preview && <p className="room__note">Preview. Tickets and invitations are samples kept in this browser, and no money is taken.</p>}
          </div>
        )}
      </main>
      <Footer />
      <Shell />
    </>
  );
}
