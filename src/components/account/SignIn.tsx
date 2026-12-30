"use client";

import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Footer } from "@/components/sections/Footer";
import { Btn } from "@/components/ui/Btn";
import { studentOf } from "@/lib/college";
import { useStore } from "@/lib/store";
import { Details } from "./Details";
import { GoogleButton } from "./GoogleButton";
import { IdCard } from "./IdCard";
import { SiteHeader } from "./SiteHeader";

/** Google first; then name and roll number, the first time only. */
export function SignIn() {
  const { ready, me, arriving } = useStore();
  const router = useRouter();
  const on = () => {
    const to = new URLSearchParams(location.search).get("next") ?? "/";
    // only ever on to a page of this site
    router.push(/^\/(?![/\\])/.test(to) ? to : "/");
  };
  const s = arriving ? studentOf(arriving) : null;
  return (
    <>
      <main className="room ink">
        <SiteHeader />
        {ready && !me && s ? (
          <div className="grid12 room__in">
            <h1 className="display">Nice to meet you</h1>
            <Details s={s} act="Create account" onDone={on} />
          </div>
        ) : (
          <div className="grid12 gate">
            <div className="gate__say">
              <h1 className="display">{me ? `Hello, ${me.name}` : "Make it yours"}</h1>
              {ready && (me ? <div><Btn onClick={on}>Continue</Btn></div> : <GoogleButton onIn={on} />)}
            </div>
            <IdCard s={me && studentOf(me.mail)} name={me?.name ?? ""} roll={me?.roll ?? ""} />
          </div>
        )}
      </main>
      <Footer />
      <Shell />
    </>
  );
}
