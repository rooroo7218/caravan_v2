import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DevNav } from "@/components/DevNav";

export const metadata: Metadata = {
  title: "Caravan — Stay on the same road",
  description: "Share daily stops with your closest friends. A shared pixel-art journey, a permanent archive.",
  openGraph: {
    title: "Caravan",
    description: "Stay on the same road, even when you're not.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#faf3e8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#faf3e8] antialiased">
        <div className="mx-auto max-w-lg min-h-screen relative">
          <DevNav />
          {children}
        </div>
      </body>
    </html>
  );
}
