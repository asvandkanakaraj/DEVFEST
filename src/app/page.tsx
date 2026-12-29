import { Shell } from "@/components/Shell";
import { Faq } from "@/components/sections/Faq";
import { Hero } from "@/components/sections/Hero";
import { Numbers } from "@/components/sections/Numbers";
import { Summit } from "@/components/sections/Summit";
import { Twelve } from "@/components/sections/Twelve";
import { EventDialog } from "@/components/ui/EventDialog";

export default function Page() {
  return (
    <>
      <main>
        <Hero />
        <Numbers />
        <Twelve />
        <Faq />
        <Summit />
      </main>
      <EventDialog />
      <Shell />
    </>
  );
}
