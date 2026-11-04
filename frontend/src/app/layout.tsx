import { Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/provider/ThemeProvider";
import SideBar from "@/components/SideBar/SideBar";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Metadata, Viewport } from "next";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const viewport: Viewport = {
  themeColor: "#6457F9",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://notequick.vercel.app"),

  title: {
    default: "NoteQuick",
    template: "%s | NoteQuick",
  },

  description: "Fast and simple note-taking app",

  manifest: "/manifest.json",

  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NoteQuick",
  },

  openGraph: {
    title: "NoteQuick",
    description: "Fast and simple note-taking app",
    url: "https://notequick.vercel.app",
    siteName: "NoteQuick",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "NoteQuick",
    description: "Fast and simple note-taking app",
  },

  icons: {
    icon: [
      {
        url: "/favicon.svg",
        type: "image/svg+xml",
      },
      {
        url: "/logo-light.svg",
        media: "(prefers-color-scheme: light)",
        type: "image/svg+xml",
      },
      {
        url: "/logo-dark.svg",
        media: "(prefers-color-scheme: dark)",
        type: "image/svg+xml",
      },
      {
        url: "/favicon.ico",
        sizes: "any",
      },
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcut: "/favicon.svg",
    apple: [
      {
        url: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6457F9" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="NoteQuick" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link
          rel="icon"
          href="/logo-light.svg"
          media="(prefers-color-scheme: light)"
          type="image/svg+xml"
        />
        <link
          rel="icon"
          href="/logo-dark.svg"
          media="(prefers-color-scheme: dark)"
          type="image/svg+xml"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-icon.png" />
      </head>
      <body
        className={`${manrope.variable} bg-light-backgroundColor dark:bg-dark-backgroundColor text-light-textPrimary dark:text-dark-textPrimary min-h-dvh`}
      >
        <ServiceWorkerRegister />
        <PWAInstallBanner />
        <SideBar />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
