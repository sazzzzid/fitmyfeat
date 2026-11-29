import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PLATFORM_ICON, PLATFORM_NAME } from "@/components/layout/tab-brand";
import { ThemeSync } from "@/components/layout/theme-sync";
import { Toaster } from "@/components/ui/toast";
import { themeScript } from "@/lib/theme";
import { QueryProvider } from "@/providers/query-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: PLATFORM_NAME,
  description: "Gym management for owners and platform admins.",
  icons: { icon: PLATFORM_ICON },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // "dark" is the server default. The head script corrects it before paint,
    // so the server and client class can differ.
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeSync />
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
