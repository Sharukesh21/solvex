import type { Metadata, Viewport } from "next";
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";

export const metadata: Metadata = {
  title: "EV | Learning Platform",
  description: "AI-powered learning platform for Tamil Nadu State Board Physics.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-64x64.png", sizes: "64x64", type: "image/png" },
      { url: "/favicon.ico" }
    ],
    apple: [
      { url: "/pwa-icon-192x192.png", sizes: "192x192", type: "image/png" }
    ]
  },
  openGraph: {
    title: "EV | Physics Intelligence Platform",
    description: "AI-powered learning platform for Tamil Nadu State Board Physics.",
    images: [
      {
        url: "/opengraph-social-share-1200x630.jpg",
        width: 1200,
        height: 630,
        alt: "EV Physics Intelligence Platform"
      }
    ]
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#E6D3A3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
        <style>{`
          @font-face {
            font-family: "Claymorphism Instrument";
            src: local("Instrument Sans");
          }
        `}</style>
      </head>
      <body
        style={{ fontFamily: 'var(--dp-typography-face)' }}
        className="antialiased"
      >
        <QueryProvider>
          {children}
        </QueryProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').catch(console.error);
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
