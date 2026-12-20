import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { Providers } from "./providers";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK"],
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SafeSafar — سفر، حفاظت کے ساتھ",
    template: "%s · SafeSafar",
  },
  description:
    "SafeSafar is a synthetic-first safety and journey-awareness workspace for Punjab, Pakistan. Every record is fictional, clearly labelled, and simulated in your browser.",
  applicationName: "SafeSafar",
  keywords: ["SafeSafar", "Punjab", "synthetic data", "journey planner", "safety workspace", "demo"],
};

export const viewport: Viewport = {
  themeColor: "#0e4d3a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrument.variable} ${nastaliq.variable}`}>
      <body>
        <a
          href="#main-content"
          className="sr-only z-[999] rounded-lg bg-emerald px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
