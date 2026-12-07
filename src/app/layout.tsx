import type { Metadata } from "next";
import { hero } from "@/content";
import { HydrateFlag } from "@/components/HydrateFlag";
import { anybody, interTight, silkscreen } from "@/app/fonts";
import { MOTION_SCRIPT } from "@/lib/motion-script";
import { WINNER_SCRIPT } from "@/lib/winner-script";
import "./theme.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.shavitc.com"),
  title: "Shavit Cohen, Agentic Platform Tech Lead",
  description: hero.headline,
  alternates: { canonical: "https://www.shavitc.com" },
  openGraph: {
    title: "Shavit Cohen, Agentic Platform Tech Lead",
    description: hero.headline,
    url: "https://www.shavitc.com",
    siteName: "Shavit Cohen",
    locale: "en",
    type: "profile",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Shavit Cohen, Agentic Platform Tech Lead",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shavit Cohen, Agentic Platform Tech Lead",
    description: hero.headline,
    images: ["/og.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

const PERSON_JSON_LD =
  '{"@context":"https://schema.org","@type":"Person","name":"Shavit Cohen","jobTitle":"Agentic Platform Tech Lead","url":"https://shavitc.com","email":"hello@shavitc.com","sameAs":["https://github.com/ShavitCohen","https://tikalk.com/employee/shavit_cohen/"]}';

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anybody.variable} ${interTight.variable} ${silkscreen.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: WINNER_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: PERSON_JSON_LD }}
        />
        <HydrateFlag />
        {children}
      </body>
    </html>
  );
}
