"use client";

import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Footer } from "@/components/sections/Footer";
import { Arrow } from "@/components/ui/Cta";
import { preview, useStore } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";

/** The frame of the pages behind the sign-in. `ask`: what to say to someone who is not signed in. */
export function Room({ title, path, ask, children }: { title: string; path: string; ask: string; children: React.ReactNode }) {
  const { ready, me } = useStore();
  return (
    <>
      <main className="room ink">
        <SiteHeader />
        <div className="grid12 room__in">
          <h1 className="display">{title}</h1>
          {ready && (me ? children : (
            <div className="room__ask">
              <p className="heading">{ask}</p>
              <Link className="btn" href={`/signin?next=${path}`}>Sign in<Arrow /></Link>
            </div>
          ))}
          {ready && preview && <p className="room__note">Preview. Accounts, tickets and invitations are samples kept in this browser.</p>}
        </div>
      </main>
      <Footer />
      <Shell />
    </>
  );
}
