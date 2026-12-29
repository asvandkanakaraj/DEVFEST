import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans, Mona_Sans } from "next/font/google";
import { site } from "@/content/devfest";
import "./globals.css";

const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });
// titles only: one variable font from light and wide to heavy and narrow
const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });
const dm = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });

export const metadata: Metadata = { title: site.title, description: site.description, openGraph: { title: site.title, description: site.description } };
export const viewport: Viewport = { themeColor: "#060507" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${dm.variable} ${mona.variable}`}>
      <body>{children}</body>
    </html>
  );
}
