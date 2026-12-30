"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Footer } from "@/components/sections/Footer";
import { Arrow } from "@/components/ui/Cta";
import { studentOf, type Student } from "@/lib/college";
import { preview, signIn, useStore } from "@/lib/store";
import { Avatar } from "./Avatar";
import { Details } from "./Details";
import { IdCard } from "./IdCard";
import { SiteHeader } from "./SiteHeader";

const Google = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** Google first; then name and roll number, the first time only. */
export function SignIn() {
  const { ready, me, people, all, notes } = useStore();
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [mail, setMail] = useState("");
  const [bad, setBad] = useState("");
  const [fresh, setFresh] = useState<Student | null>(null);

  const on = () => {
    const to = new URLSearchParams(location.search).get("next") ?? "/";
    // only ever on to a page of this site
    router.push(/^\/(?![/\\])/.test(to) ? to : "/");
  };
  const choose = async (m: string) => {
    const s = studentOf(m);
    if (!s) return setBad("Use your Rajalakshmi student mail, like name.k.2025.aids@rajalakshmi.edu.in.");
    if ((await signIn(s.mail)) === "in") on();
    else setFresh(s);
  };
  // stand-in for Google's own list of accounts: those made here, and classmates who were invited from here
  const known = people.filter((p) => p.roll < "9990000" || all.some((t) => t.mates.some((m) => m.mail === p.mail))).slice(-6).reverse();

  return (
    <>
      <main className="room ink">
        <SiteHeader />
        <div className="grid12 room__in">
          <h1 className="display">{fresh ? "Nice to meet you" : "Sign in"}</h1>
          {fresh ? <Details s={fresh} act="Create account" onDone={on} /> : (
            <>
              <div className="room__form">
                {ready && me ? (
                  <>
                    <p className="heading">You are signed in as {me.name}{notes.length ? "." : ". Ready when you are."}</p>
                    <div><button className="btn" onClick={on}>Continue<Arrow /></button></div>
                  </>
                ) : !picking ? (
                  <>
                    <p className="heading">Use your Rajalakshmi mail. New here? The same button creates your account.</p>
                    <div><button className="google" onClick={() => setPicking(true)}><Google />Continue with Google</button></div>
                  </>
                ) : (
                  <>
                    <p className="heading">Choose your mail</p>
                    {preview && <p className="room__note">Preview. Google opens here once the site is connected. No password is needed.</p>}
                    {known.length > 0 && (
                      <ul className="people">
                        {known.map((p) => <li key={p.mail}><button onClick={() => choose(p.mail)}><Avatar mail={p.mail} /><span><b>{p.name}</b>{p.mail}</span><Arrow /></button></li>)}
                      </ul>
                    )}
                    <form className="line" noValidate onSubmit={(e) => {
                      e.preventDefault();
                      void choose(mail);
                    }}>
                      <label htmlFor="s-mail">{known.length ? "Another mail" : "College mail"}</label>
                      <input id="s-mail" type="email" autoFocus autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="name.k.2025.aids@rajalakshmi.edu.in" value={mail} aria-invalid={!!bad} aria-describedby={bad ? "s-bad" : undefined}
                        onChange={(e) => {
                          setMail(e.target.value);
                          setBad("");
                        }} />
                      {bad && <p id="s-bad" className="line__bad">{bad}</p>}
                      <div className="room__act"><button className="btn">Continue<Arrow /></button></div>
                    </form>
                  </>
                )}
              </div>
              <IdCard s={me ? studentOf(me.mail) : studentOf(mail)} name={me?.name ?? ""} roll={me?.roll ?? ""} />
            </>
          )}
        </div>
      </main>
      <Footer />
      <Shell />
    </>
  );
}
