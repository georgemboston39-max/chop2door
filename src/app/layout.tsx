import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CHOP2DOOR | Your Market. Your Time. Your Doorstep.",
  description:
    "Order fresh vegetables, grains, local Ghanaian foodstuffs, meat, and fish in Cape Coast with convenient evening delivery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-stone-900 antialiased">{children}</body>
    </html>
  );
}