/* The DEVS REC backend and the main website. Every request carries the login cookie. */

const API = "https://api.devsrec.com/api/v1";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** `detail` comes as a text, an object with `error`, or a list of field errors. */
function words(detail: unknown) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(" ");
  return (detail as { error?: string } | null)?.error ?? "";
}

export async function api<T>(path: string, { method = "GET", body }: { method?: string; body?: unknown } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}${path}`, { method, credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, "The server could not be reached. Please try again.");
  }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, words(data?.detail) || "That did not work. Please try again.");
  return data as T;
}

/* The main website is another project on the same address: its pages need a plain link, without /devfest. */
export const onMainSite = (href: string) => /^\/(profile|signin)\//.test(href);
/** Signs in (and fills in a missing profile) on the main website, which then returns to this event's registration. */
export const signInHref = (slug: string) => `/signin/?next=${encodeURIComponent(`/devfest/events/${slug}#register`)}`;
