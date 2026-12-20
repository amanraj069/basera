import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Devanagari } from "next/font/google";
import { langScript } from "@/lib/lang-script";
import { homeScript } from "@/lib/home-script";
import { AnchorCenter } from "@/components/AnchorCenter";
import { NavProgress } from "@/components/NavProgress";
import "./globals.css";
import "./phone.css";
import "./nav.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const plexDeva = IBM_Plex_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-plex-deva",
});
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Basera, a free shelter bed on Delhi winter nights",
  description:
    "Basera plans the night for Delhi's winter rescue vans. A passerby shares a pin, code finds the nearest shelter with room, and nobody counts as sheltered until the crew drops them at the shelter.",
};

// Light is the default theme. A saved choice and the language apply before paint so the page never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geist.variable} ${plexDeva.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: homeScript + themeScript + langScript }} />
      </head>
      <body className="min-h-screen bg-bg text-text">
        <AnchorCenter />
        <NavProgress />
        {children}
      </body>
    </html>
  );
}
