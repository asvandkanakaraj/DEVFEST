import { useSyncExternalStore } from "react";
import { events } from "@/content/events";
import { studentOf } from "./college";

/*
 * Accounts, tickets and invitations. PREVIEW: everything lives in this browser, no mail is sent and no
 * money moves. The backend replaces the bodies of the functions below; each already returns a promise
 * with an error in words, or nothing when it worked. The pages use only this file.
 * Signing in and creating an account happen on the main DEVS REC website, so this site has no page for
 * either: everyone here counts as signed in. Until that website hands over the real person, it is a sample
 * student. Any address with ?as=<mail of a sample classmate> shows the site as that person instead.
 */
export const preview = true;
/** Closed until the backend is connected: the tickets made here are samples, and somebody could take one for real. */
export const registrationOpen: boolean = false;

export type Person = { mail: string; name: string; /** The seven digits after 2116 and the year. */ roll: string };
export type Mate = { mail: string; state: "sent" | "joined" };
export type Ticket = { id: string; event: string; team: string; /** People, leader included. */ size: number; lead: string; mates: Mate[]; paid: boolean };
export type Note = {
  id: string; to: string; from: string; kind: "invite" | "accepted" | "declined" | "left" | "cancelled";
  ticket: string; event: string; team: string; at: number; seen: boolean; answer?: "accepted" | "declined" | "closed";
};
type Data = { session: string; people: Person[]; tickets: Ticket[]; notes: Note[] };
type Result = Promise<string | void>;

/** The invented student who is signed in, then invented classmates, so the search has someone to find. */
const SAMPLE: Person[] = [
  ["student.k.2025.aids", "STUDENT"],
  ["nova.s.2025.aids", "NOVA"], ["pixel.r.2025.aids", "PIXEL"], ["orbit.m.2025.cse", "ORBIT"], ["comet.a.2024.cse", "COMET"],
  ["ember.v.2024.aiml", "EMBER"], ["atlas.p.2023.ece", "ATLAS"], ["indigo.t.2025.eee", "INDIGO"], ["juno.b.2026.it", "JUNO"],
  ["cobalt.n.2024.csbs", "COBALT"], ["marble.g.2026.aids", "MARBLE"], ["quartz.d.2023.mech", "QUARTZ"], ["saffron.l.2025.aiml", "SAFFRON"],
  ["willow.c.2024.csd", "WILLOW"], ["zephyr.h.2025.ece", "ZEPHYR"], ["onyx.j.2026.cse", "ONYX"], ["lumen.f.2023.bme", "LUMEN"],
].map(([m, name], i) => ({ mail: `${m}@rajalakshmi.edu.in`, name, roll: String(9990000 + i) }));

const KEY = "devfest:preview:1";
const EMPTY: Data = { session: SAMPLE[0].mail, people: SAMPLE, tickets: [], notes: [] };
let data: Data | null = null;
const listeners = new Set<() => void>();

function load(): Data {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "null") as Data | null;
    if (d && [d.people, d.tickets, d.notes].every(Array.isArray)) {
      const people = [...SAMPLE.filter((s) => !d.people.some((p) => p.mail === s.mail)), ...d.people];
      return { ...d, people, session: people.some((p) => p.mail === d.session) ? d.session : EMPTY.session };
    }
  } catch {}
  return EMPTY;
}
/** The first look at the data on this page, as the person in ?as= if there is one. */
function open(): Data {
  const d = load(), as = new URLSearchParams(location.search).get("as");
  if (!as || as === d.session || !d.people.some((p) => p.mail === as)) return d;
  const next = { ...d, session: as };
  store(next);
  return next;
}
const now = () => (data ??= open());
function store(d: Data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}
function save(next: Partial<Data>) {
  data = { ...now(), ...next };
  store(data);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    data = null;
    l();
  };
  listeners.add(l);
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", other);
  };
}
/** Another tab may have written since this one last read. */
const fresh = () => (data = load());
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Everything a page shows about the person signed in. `ready` is false until the browser has been asked. */
export function useStore() {
  const d = useSyncExternalStore(subscribe, now, () => null);
  const me = d?.people.find((p) => p.mail === d.session) ?? null;
  const notes = me ? d!.notes.filter((n) => n.to === me.mail).sort((a, b) => b.at - a.at) : [];
  return {
    ready: !!d, me, notes,
    people: d?.people ?? [],
    tickets: me ? d!.tickets.filter((t) => holds(t, me.mail)) : [],
    all: d?.tickets ?? [],
    waiting: notes.filter((n) => (n.kind === "invite" ? !n.answer : !n.seen)).length,
  };
}
const holds = (t: Ticket, mail: string) => t.lead === mail || t.mates.some((m) => m.mail === mail && m.state === "joined");
export const ticketFor = (tickets: Ticket[], event: string, mail: string) => tickets.find((t) => t.event === event && holds(t, mail));
export const nameOf = (people: Person[], mail: string) => people.find((p) => p.mail === mail)?.name ?? mail.split("@")[0];
export const eventOf = (slug: string) => events.findIndex((e) => e.slug === slug);

/* ---- account ---- */

/** Changes the name and the roll number. */
export async function saveProfile(p: Person): Result {
  const d = fresh(), joined = studentOf(p.mail)?.joined;
  if (!joined) return "Use your Rajalakshmi student mail.";
  if (d.people.some((x) => x.mail !== p.mail && x.roll === p.roll && studentOf(x.mail)?.joined === joined)) return "This roll number is already registered.";
  save({ people: [...d.people.filter((x) => x.mail !== p.mail), p] });
}

/* ---- tickets ---- */

const note = (t: Ticket, kind: Note["kind"], from: string, to: string): Note => ({ id: newId(), to, from, kind, ticket: t.id, event: t.event, team: t.team, at: Date.now(), seen: false });
const swap = (d: Data, t: Ticket) => d.tickets.map((x) => (x.id === t.id ? t : x));
const close = (notes: Note[], id: string, mail?: string) => notes.map((n) => (n.kind === "invite" && n.ticket === id && !n.answer && (!mail || n.to === mail) ? { ...n, answer: "closed" as const } : n));

/** The leader's ticket, with a request to everyone in `mails`. Someone on their own pays right here; a team pays once it is complete. */
export async function createTicket(event: string, team: string, size: number, mails: string[]): Result {
  const d = fresh(), lead = d.session;
  if (ticketFor(d.tickets, event, lead)) return "You already have a ticket for this event.";
  const t: Ticket = { id: newId(), event, team, size, lead, mates: [], paid: size === 1 };
  save({ tickets: [...d.tickets, t] });
  if (mails.length) return invite(t.id, mails);
}
export async function invite(id: string, mails: string[]): Result {
  const d = fresh(), t = d.tickets.find((x) => x.id === id);
  if (!t || t.lead !== d.session || t.paid) return "This team can no longer be changed.";
  const add = mails.filter((m) => m !== t.lead && !t.mates.some((x) => x.mail === m) && d.people.some((p) => p.mail === m));
  if (t.mates.length + 1 + add.length > t.size) return "That is more people than the team has room for.";
  const next = { ...t, mates: [...t.mates, ...add.map((mail): Mate => ({ mail, state: "sent" }))] };
  save({ tickets: swap(d, next), notes: [...d.notes, ...add.map((m) => note(t, "invite", t.lead, m))] });
}
/** The leader takes back a request that was not answered yet. */
export async function withdraw(id: string, mail: string): Result {
  const d = fresh(), t = d.tickets.find((x) => x.id === id);
  if (!t || t.lead !== d.session || t.mates.find((m) => m.mail === mail)?.state !== "sent") return "They have already answered.";
  save({ tickets: swap(d, { ...t, mates: t.mates.filter((m) => m.mail !== mail) }), notes: close(d.notes, id, mail) });
}
export async function answer(noteId: string, yes: boolean): Result {
  const d = fresh(), n = d.notes.find((x) => x.id === noteId), t = d.tickets.find((x) => x.id === n?.ticket), me = d.session;
  if (!n || n.answer || n.to !== me || !t) return "This invitation is no longer open.";
  if (yes && ticketFor(d.tickets, t.event, me)) return "You already have a ticket for this event.";
  const mates = yes ? t.mates.map((m) => (m.mail === me ? { ...m, state: "joined" as const } : m)) : t.mates.filter((m) => m.mail !== me);
  const said = yes ? "accepted" : "declined";
  save({ tickets: swap(d, { ...t, mates }), notes: [...d.notes.map((x) => (x.id === noteId ? { ...x, answer: said, seen: true } as Note : x)), note(t, said, me, t.lead)] });
}
/** The leader cancels the whole ticket; anyone else leaves the team. */
export async function leave(id: string): Result {
  const d = fresh(), t = d.tickets.find((x) => x.id === id), me = d.session;
  if (!t || !me || t.paid) return "A paid ticket cannot be changed here.";
  if (t.lead !== me) return save({ tickets: swap(d, { ...t, mates: t.mates.filter((m) => m.mail !== me) }), notes: [...d.notes, note(t, "left", me, t.lead)] });
  const told = t.mates.filter((m) => m.state === "joined").map((m) => note(t, "cancelled", me, m.mail));
  save({ tickets: d.tickets.filter((x) => x.id !== id), notes: [...close(d.notes, id), ...told] });
}
/** What still stands between a ticket and its payment. */
export function holdUp(t: Ticket) {
  const { min } = events[eventOf(t.event)].team, open = t.mates.filter((m) => m.state === "sent").length, short = min - 1 - t.mates.length;
  if (open) return `Waiting for ${open} ${open === 1 ? "teammate" : "teammates"} to accept.`;
  if (short > 0) return `Invite ${short} more ${short === 1 ? "teammate" : "teammates"} first.`;
  return "";
}
export async function pay(id: string): Result {
  const d = fresh(), t = d.tickets.find((x) => x.id === id);
  if (!t || t.lead !== d.session) return "Only the team leader can pay.";
  const wait = holdUp(t);
  if (wait) return wait;
  save({ tickets: swap(d, { ...t, paid: true }) });
}
export async function readNotes() {
  const d = fresh();
  if (d.notes.some((n) => n.to === d.session && !n.seen)) save({ notes: d.notes.map((n) => (n.to === d.session ? { ...n, seen: true } : n)) });
}
