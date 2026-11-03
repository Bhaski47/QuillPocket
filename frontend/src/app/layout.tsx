import { Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/provider/ThemeProvider";
import SideBar from "@/components/SideBar/SideBar";
import { Metadata } from "next";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://notequick.vercel.app"),

  description: "Fast and simple note-taking app",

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
    ],
    shortcut: "/favicon.svg",
    apple: "/apple-icon.png",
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
        <SideBar />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
