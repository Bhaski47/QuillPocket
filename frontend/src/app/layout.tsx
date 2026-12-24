import { siteUrl, siteDescription } from "@/constants/site";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Providers } from "@/provider/ThemeProvider";
import SideBar from "@/components/SideBar/SideBar";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#6457F9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "QuillPocket",
    template: "%s | QuillPocket",
  },

  description: siteDescription,
  robots: { index: false, follow: false },

  manifest: "/manifest.json",

  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuillPocket",
  },

  icons: {
    icon: [
      {
        url: "/favicon.ico?v=amber-quill",
        sizes: "16x16 32x32 48x48 64x64",
      },
      {
        url: "/favicon.svg?v=amber-quill",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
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
        <meta name="apple-mobile-web-app-title" content="QuillPocket" />
      </head>
      <body
        className={`bg-light-backgroundColor dark:bg-dark-backgroundColor text-light-textPrimary dark:text-dark-textPrimary min-h-dvh`}
      >
        <ServiceWorkerRegister />
        <PWAInstallBanner />
        <SideBar />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
