import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://chop2door-market.vercel.app"),
  title: {
    default: "CHOP2DOOR Cape Coast | Fresh Market Foodstuffs & Custom Milling",
    template: "%s | CHOP2DOOR Cape Coast",
  },
  description:
    "Order clean Ghanaian grains, beans, gari, tubers, dried fish, oils & freshly milled corn/millet powders in Cups, Olunkas, and Rubbers—delivered across UCC, Abura, Kakumdo, Effutu & Cape Coast.",
  keywords: [
    "CHOP2DOOR",
    "Cape Coast market delivery",
    "UCC foodstuffs delivery",
    "Kotokuraba market",
    "Abura market",
    "Ghanaian grains olunka",
    "corn milling Cape Coast",
    "chop box UCC",
  ],
  openGraph: {
    title: "CHOP2DOOR Cape Coast — Fresh Market & Milling Delivered After Work",
    description:
      "Skip the market stress! Order grains, beans, gari, dried fish, chop boxes & freshly milled powders in Cups, Olunkas & Rubbers. Evening delivery (4 PM – 8 PM).",
    url: "https://chop2door-market.vercel.app",
    siteName: "CHOP2DOOR Cape Coast",
    locale: "en_GH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CHOP2DOOR Cape Coast — Fresh Market Foodstuffs & Milling",
    description:
      "Clean market foodstuffs & fresh milling delivered straight to your doorstep in Cape Coast (4 PM – 8 PM).",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
