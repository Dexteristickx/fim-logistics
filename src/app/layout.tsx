import type { Metadata, Viewport } from "next";
import { FimSplashScreen } from "@/components/FimSplashScreen";
import "./globals.css";

export const metadata: Metadata = {
  title: "FIM Logistics — Fast, Safe & Reliable Dispatch in Ibadan",
  description:
    "Request a dispatch rider for pickups, deliveries, and drop-offs across Ibadan and track movements in real time. We're here to move what matters.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#10513D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=new URLSearchParams(window.location.search).get('splash')==='1';var r=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;var isHome=window.location.pathname==='/'||window.location.pathname==='';document.documentElement.dataset.fimSplash=(p||(isHome&&!r))?'active':'done';}catch(e){document.documentElement.dataset.fimSplash='done';}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-fim-cream font-sans text-fim-ink antialiased">
        <FimSplashScreen />
        <div id="fim-app-shell">{children}</div>
      </body>
    </html>
  );
}
