import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Devanagari, Schibsted_Grotesk } from "next/font/google";
import { langScript } from "@/lib/lang-script";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-schibsted",
});
const plexDeva = IBM_Plex_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-deva",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "Basera, a free shelter bed on Delhi winter nights",
  description:
    "Basera plans the night for Delhi's winter rescue vans. A passerby shares a pin, code finds the nearest shelter with room, and nobody counts as sheltered until a caretaker confirms the bed.",
};

// Applies a saved theme and language before paint so the page never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${schibsted.variable} ${plexDeva.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + langScript }} />
      </head>
      <body className="min-h-screen bg-bg text-text">{children}</body>
    </html>
  );
}
