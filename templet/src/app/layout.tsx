import type { Metadata } from "next";
import { Lexend, Inter, Cairo } from "next/font/google";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  variable: "--font-lexend",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "المكتب الفني لأعمال اللآندسكيب — المنصة التعليمية",
  description:
    "المنصة الرسمية للمكتب الفني لأعمال اللآندسكيب — دورات وبرامج هندسية احترافية في اللآندسكيب وشبكات الري.",
  icons: {
    icon: [
      { url: "/images/fav-icon.png", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/images/fav-icon.png",
    apple: "/images/fav-icon.png",
  },
};

import { AuthProvider } from "@/lib/auth-context";
import { NotificationsProvider } from "@/lib/notifications-context";
import { ToolsNavProvider } from "@/lib/tools-nav-context";
import { FeedbackProvider } from "@/components/ui/FeedbackProvider";
import WhatsAppFloat from "@/components/WhatsAppFloat";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${lexend.variable} ${inter.variable}`}>
      <head>
        <link rel="stylesheet" href="/css/bootstrap.rtl.min.css" />
        <link rel="stylesheet" href="/css/all.min.css" />
        <link rel="stylesheet" href="/css/themify-icons.css" />
        <link rel="stylesheet" href="/css/style.css" />
        <link rel="stylesheet" href="/css/responsive.css" />
      </head>
      <body className={cairo.className}>
        <AuthProvider>
          <ToolsNavProvider>
            <NotificationsProvider>
              <FeedbackProvider>
                {children}
                <WhatsAppFloat />
              </FeedbackProvider>
            </NotificationsProvider>
          </ToolsNavProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
