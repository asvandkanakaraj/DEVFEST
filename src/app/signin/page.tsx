import type { Metadata } from "next";
import { SignIn } from "@/components/account/SignIn";
import { site } from "@/content/devfest";

export const metadata: Metadata = { title: `Sign in | ${site.title}` };

export default function Page() {
  return <SignIn />;
}
