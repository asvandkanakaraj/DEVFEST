import { Shell } from "@/components/Shell";
import { Faq } from "@/components/sections/Faq";
import { Opening } from "@/components/sections/Opening";
import { Schedule } from "@/components/sections/Schedule";
import { Summit } from "@/components/sections/Summit";
import { Twelve } from "@/components/sections/Twelve";

export default function Page() {
  return (
    <>
      <main>
        <Opening />
        <Twelve />
        <Schedule />
        <Faq />
        <Summit />
      </main>
      <Shell />
    </>
  );
}
