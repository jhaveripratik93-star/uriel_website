import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AboutShop from "@/components/AboutShop";
import PublicOnly from "@/components/PublicOnly";
import { readDb } from "@/lib/db";

// Same fonts as engagengrow.com: Fraunces for headings, Inter for text.
// Bundled from npm packages so builds never depend on downloading them.
const serif = localFont({
  variable: "--font-serif",
  display: "swap",
  src: [
    { path: "../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
});
const sans = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [{ path: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" }],
});

export const metadata = {
  title: "Uriel Diamonds by Vinay Jewellers | Bespoke Diamond Jewellery",
  description:
    "Bespoke diamond rings, earrings, chains and bracelets designed for you by Vinay Jewellers. Share your idea and see it become a finished jewel.",
};

export const viewport = { themeColor: "#0b2622" };

export default async function RootLayout({ children }) {
  const { site, categories } = await readDb();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="absolute -left-[999px] top-2 z-[200] rounded bg-peacock-400 px-3.5 py-2 text-ink-950 focus:left-2">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <PublicOnly>
          <AboutShop about={site.about} shop={site.shop} />
        </PublicOnly>
        <Footer shop={site.shop} categories={categories} />
      </body>
    </html>
  );
}
