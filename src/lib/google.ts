/*
 * Google sign-in. With NEXT_PUBLIC_GOOGLE_CLIENT_ID set (Google Cloud, an OAuth client of type "Web
 * application" with this site among its JavaScript origins) the button opens Google's own window, and the
 * mail comes from the account chosen there. Without it, a sample student signs in.
 * The browser's word is not proof: the backend must check the token itself before trusting the mail.
 */
const ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export const googleReady = !!ID;
const SAMPLE = "student.k.2025.aids@rajalakshmi.edu.in";

type Client = { requestAccessToken: () => void };
type Google = { accounts: { oauth2: { initTokenClient: (o: {
  client_id: string; scope: string; hd?: string; prompt?: string;
  callback: (r: { access_token?: string; error?: string }) => void; error_callback: (e: { type: string }) => void;
}) => Client } } };
const google = () => (window as unknown as { google?: Google }).google;

let script: Promise<void> | null = null;
/** Fetches Google's script ahead of the click, so that the browser does not block the window. */
export function warmGoogle() {
  if (!ID || google()) return Promise.resolve();
  return (script ??= new Promise<void>((done, fail) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => done();
    s.onerror = () => {
      script = null;
      s.remove();
      fail(new Error("Google could not be reached. Please try again."));
    };
    document.head.append(s);
  }));
}

/** The mail of the account chosen at Google, or null if the window was closed. */
export async function googleMail(): Promise<string | null> {
  // preview only: /signin?as=nova.s.2025.aids@rajalakshmi.edu.in signs in as that sample classmate
  if (!ID) return new URLSearchParams(location.search).get("as") ?? SAMPLE;
  await warmGoogle();
  const token = await new Promise<string | null>((done, fail) => {
    google()!.accounts.oauth2.initTokenClient({
      client_id: ID, scope: "openid email", hd: "rajalakshmi.edu.in", prompt: "select_account",
      callback: (r) => done(r.access_token ?? null),
      error_callback: (e) => (e.type === "popup_failed_to_open" ? fail(new Error("Your browser blocked Google's window. Allow pop-ups and try again.")) : done(null)),
    }).requestAccessToken();
  });
  if (!token) return null;
  const r = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token}` } });
  const who = r.ok ? ((await r.json()) as { email?: string; email_verified?: boolean }) : null;
  if (!who?.email || !who.email_verified) throw new Error("Google did not share a verified mail. Please try again.");
  return who.email;
}
