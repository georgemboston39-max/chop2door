import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CHOP2DOOR | Your Market. Your Time. Your Doorstep.",
  description:
    "Online market foodstuff shopping in Cape Coast for busy office workers. Order fresh vegetables, local Ghanaian foodstuffs, grains, meat, poultry, and fish via WhatsApp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-stone-50 text-stone-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}