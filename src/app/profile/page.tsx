import type { Metadata } from "next";
import { Profile } from "@/components/account/Profile";
import { site } from "@/content/devfest";

export const metadata: Metadata = { title: `Profile | ${site.title}` };

export default function Page() {
  return <Profile />;
}
