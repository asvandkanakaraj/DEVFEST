import type { Metadata, Viewport } from "next";
import { Anton, Mona_Sans } from "next/font/google";
import { Trip } from "@/components/Trip";
import { site } from "@/content/devfest";
import "./globals.css";

// the big numerals only
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });
// everything else: one variable font from light and wide to heavy and narrow
const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });

export const metadata: Metadata = { metadataBase: new URL("https://devsrec.com"), title: site.title, description: site.description, openGraph: { title: site.title, description: site.description } };
export const viewport: Viewport = { themeColor: "#060507" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${mona.variable}`}>
      <body>
        {children}
        <Trip />
      </body>
    </html>
  );
}
