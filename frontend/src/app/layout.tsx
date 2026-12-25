import { siteUrl, siteDescription } from "@/constants/site";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Providers } from "@/provider/ThemeProvider";
import SideBar from "@/components/SideBar/SideBar";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F5F7" },
    { media: "(prefers-color-scheme: dark)", color: "#202127" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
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
      <body
        className={`bg-light-backgroundColor dark:bg-dark-backgroundColor text-light-textPrimary dark:text-dark-textPrimary min-h-dvh`}
      >
        <ServiceWorkerRegister />
        <Providers>
          <PWAInstallBanner />
          <SideBar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
