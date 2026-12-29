import { Shell } from "@/components/Shell";
import { Faq } from "@/components/sections/Faq";
import { Opening } from "@/components/sections/Opening";
import { Summit } from "@/components/sections/Summit";
import { Twelve } from "@/components/sections/Twelve";
import { EventDialog } from "@/components/ui/EventDialog";

export default function Page() {
  return (
    <>
      <main>
        <Opening />
        <Twelve />
        <Faq />
        <Summit />
      </main>
      <EventDialog />
      <Shell />
    </>
  );
}
