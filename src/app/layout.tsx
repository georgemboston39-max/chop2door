import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CHOP2DOOR | Cape Coast Fresh Market Foodstuffs & Milling",
  description:
    "Order authentic Ghanaian grains, beans, gari, tubers, dried fish, oils, and freshly milled powders delivered to your doorstep in Cape Coast.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CHOP2DOOR",
  },
};

export const viewport: Viewport = {
  themeColor: "#064e3b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-stone-50 text-stone-900">{children}</body>
    </html>
  );
}
