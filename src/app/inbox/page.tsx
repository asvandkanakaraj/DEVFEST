import type { Metadata } from "next";
import { Inbox } from "@/components/account/Inbox";
import { site } from "@/content/devfest";

export const metadata: Metadata = { title: `Inbox | ${site.title}` };

export default function Page() {
  return <Inbox />;
}
