import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { events, type FestEvent } from "@/content/events";
import { api, ApiError } from "./api";
import { overlap, slotOf, whenOf } from "./slots";

/*
 * Who is signed in, and their registrations and teams, all from the backend (openapi.json). Signing in,
 * the profile, tickets, answering invitations and payment are the main website's job.
 */

export type User = { id: number; email: string; name: string; role: string; roll_no: string | null; department: string | null; year: number | null };
export type Remote = { id: number; name: string; event_date: string; event_start_time: string; event_end_time: string; venue_name: string; min_team_size: number; max_team_size: number; registration_fee: number };
export type Registration = { registered: boolean; status: "PENDING" | "CONFIRMED" | "CANCELLED" | null };
export type Member = { invitation_id: number | null; user_id: number; name: string; email: string; status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED" };
export type Team = { is_lead: boolean; lead: { id: number; name: string; email: string }; members: Member[]; can_register: boolean };
export type Found = { id: number; name: string; email: string; department: string; year: number };

type Session = { state: "loading" | "in" | "out" | "down"; user: User | null; unread: number; list: Remote[]; /** The numbers of the events they hold a ticket for. */ mine: number[] };
const LOADING: Session = { state: "loading", user: null, unread: 0, list: [], mine: [] };
let session = LOADING;
let asked = false;
const listeners = new Set<() => void>();

async function load() {
  asked = true;
  let next: Session;
  try {
    const me = await api<{ authenticated: boolean; user: User | null }>("/auth/me");
    if (!me.authenticated || !me.user) next = { ...LOADING, state: "out" };
    else {
      const [list, notes, held] = await Promise.all([
        api<{ items: Remote[] }>("/events/active?page_size=100"),
        // the count on the inbox is not worth failing the page for
        api<{ unread_count: number }>("/notifications?unread_only=true&page_size=1").catch(() => null),
        // without it the page still names the events at the same time
        api<{ tickets: { status: string; event: { id: number } }[] }>("/my-tickets").catch(() => null),
      ]);
      next = { state: "in", user: me.user, list: list.items, unread: notes?.unread_count ?? 0, mine: (held?.tickets ?? []).filter((t) => t.status !== "CANCELLED").map((t) => t.event.id) };
    }
  } catch (e) {
    next = { ...LOADING, state: e instanceof ApiError && e.status === 401 ? "out" : "down" };
  }
  session = next;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  // back from the main website by the Back button: ask again
  const back = (e: PageTransitionEvent) => e.persisted && load();
  listeners.add(l);
  window.addEventListener("pageshow", back);
  return () => {
    listeners.delete(l);
    window.removeEventListener("pageshow", back);
  };
}
export const retry = load;
export function useSession() {
  const s = useSyncExternalStore(subscribe, () => session, () => LOADING);
  useEffect(() => {
    if (!asked) void load();
  }, []);
  return s;
}

const plain = (name: string) => name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
/** The backend's entry for an event: by its number where one is written down, otherwise by its name. */
const remoteOf = (e: FestEvent, list: Remote[]) => list.find((r) => (e.id ? r.id === e.id : plain(r.name) === plain(e.name)));

function shown(e: FestEvent, list: Remote[]): FestEvent {
  const r = remoteOf(e, list);
  if (!r) return e;
  const [date, time] = e.when.split(", "), [from, to] = time.split(" to "), both = r.event_start_time && r.event_end_time;
  return {
    ...e,
    when: whenOf(r.event_date || date, both ? r.event_start_time : from, both ? r.event_end_time : to),
    where: r.venue_name || e.where,
    team: { min: r.min_team_size, max: r.max_team_size },
    // the unit of a fee above zero is the backend's, so only "free" is taken over
    fee: r.registration_fee ? e.fee : 0,
  };
}
/** An event as the pages show it: what the backend knows wins over the written text. */
export const useShown = (index: number) => shown(events[index], useSession().list);

/** The whole programme: each event with its time, the events that overlap with it, and whether the student is in it. */
export function usePlan() {
  const { list, mine } = useSession();
  return useMemo(() => {
    const all = events.map((e) => {
      const s = shown(e, list), r = remoteOf(e, list);
      // a time from the backend that cannot be read must not hide a clash
      return { event: s, slot: slotOf(s.when) ?? slotOf(e.when), booked: !!r && mine.includes(r.id) };
    });
    return all.map((a, i) => ({ ...a, clashes: all.flatMap((b, k) => (k !== i && overlap(a.slot, b.slot) ? [k] : [])) }));
  }, [list, mine]);
}

/** Where the student stands with one event. */
export type Entry =
  | { state: "loading" | "signin" | "down" | "closed" }
  | { state: "open"; remote: Remote; registration: Registration; team: Team | null };

async function look(remote: Remote): Promise<Entry> {
  try {
    const registration = await api<Registration>(`/events/${remote.id}/registration/me`);
    const registered = registration.registered && registration.status !== "CANCELLED";
    // payment is not built on this site
    if (!registered && remote.registration_fee > 0) return { state: "closed" };
    let team: Team | null = null;
    if (!registered && remote.max_team_size > 1) {
      team = await api<Team>(`/events/${remote.id}/team`).catch((e: ApiError) => {
        // no team yet is answered with an error
        if (e.status === 401 || e.status === 0 || e.status >= 500) throw e;
        return null;
      });
    }
    return { state: "open", remote, registration: { ...registration, registered }, team };
  } catch (e) {
    return { state: e instanceof ApiError && e.status === 401 ? "signin" : "down" };
  }
}

export function useEntry(index: number): { entry: Entry; user: User | null; reload: () => Promise<void> } {
  const { state, user, list } = useSession();
  const remote = remoteOf(events[index], list);
  const [got, setGot] = useState<{ id: number; entry: Entry } | null>(null);
  const reload = useCallback(async () => {
    if (!remote) return;
    setGot({ id: remote.id, entry: await look(remote) });
  }, [remote]);
  const unfilled = user?.role === "STUDENT" && (!user.roll_no || !user.department || !user.year);
  const ask = state === "in" && !unfilled && remote;
  useEffect(() => {
    if (!ask) return;
    let gone = false;
    look(ask).then((entry) => !gone && setGot({ id: ask.id, entry }));
    return () => {
      gone = true;
    };
  }, [ask]);
  const entry: Entry =
    state === "loading" || state === "down" ? { state }
    : state === "out" || unfilled ? { state: "signin" }
    : !remote ? { state: "closed" }
    : got?.id === remote.id ? got.entry : { state: "loading" };
  return { entry, user, reload };
}

/* ---- actions: each throws an ApiError with the message to show ---- */

/** Alone without `members`; a team with the numbers of those who accepted. */
export async function register(event: number, members?: number[]) {
  await api(`/events/${event}/registration`, { method: "POST", body: members && { member_ids: members } });
  session = { ...session, mine: [...session.mine, event] };
  listeners.forEach((l) => l());
}
export const invite = (event: number, user: number) => api(`/events/${event}/team/invitations`, { method: "POST", body: { user_id: user } });
export const withdraw = (invitation: number) => api(`/team-invitations/${invitation}`, { method: "DELETE" });
export const disband = (event: number) => api(`/events/${event}/team`, { method: "DELETE" });
export const search = (event: number, q: string) => api<Found[]>(`/events/${event}/participants?q=${encodeURIComponent(q)}&limit=5`);
