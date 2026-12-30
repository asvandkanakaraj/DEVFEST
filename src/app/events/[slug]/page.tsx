import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { EventDetails } from "@/components/event/EventDetails";
import { EventHero } from "@/components/event/EventHero";
import { Motion } from "@/components/event/Motion";
import { Register } from "@/components/event/Register";
import { Footer } from "@/components/sections/Footer";
import { site } from "@/content/devfest";
import { events } from "@/content/events";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => events.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, e = events.find((x) => x.slug === slug);
  if (!e) return {};
  const title = `${e.name} | ${site.title}`, description = `${e.tagline}. ${e.about[0]}`;
  return { title, description, openGraph: { title, description } };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params, index = events.findIndex((x) => x.slug === slug);
  if (index < 0) notFound();
  return (
    <>
      <main>
        <EventHero index={index} />
        <Motion>
          <EventDetails e={events[index]} />
          <Register index={index} />
        </Motion>
      </main>
      <Footer />
      <Shell />
    </>
  );
}
