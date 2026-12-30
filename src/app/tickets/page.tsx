import type { Metadata } from "next";
import { Tickets } from "@/components/account/Tickets";
import { site } from "@/content/devfest";

export const metadata: Metadata = { title: `My tickets | ${site.title}` };

export default function Page() {
  return <Tickets />;
}
