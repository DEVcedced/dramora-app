import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DRAMORA — Where Every Story Comes Alive",
  description:
    "Discover your next obsession. Explore a world of drama, romance, mystery, and stories picked for you.",
  applicationName: "DRAMORA",
  keywords: ["DRAMORA", "drama", "streaming", "series", "entertainment"],
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#09090f",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
