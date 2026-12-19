import type { Metadata } from "next";
import { Lexend, Inter, Cairo } from "next/font/google";
import JsonLd from "@/components/seo/JsonLd";
import { buildGlobalStructuredData } from "@/lib/structured-data";
import {
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_LOGO_HEIGHT,
  SITE_LOGO_PATH,
  SITE_LOGO_WIDTH,
  SITE_NAME_AR,
  SITE_NAME_EN,
  SITE_URL,
  absoluteUrl,
} from "@/lib/site";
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
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: `%s | ${SITE_NAME_AR}`,
  },
  description: SITE_DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME_AR,
  keywords: [
    SITE_NAME_AR,
    SITE_NAME_EN,
    "LTO",
    "تصميم اللآندسكيب",
    "شبكات الري",
    "المكتب الفني",
    "دورات هندسية",
    "م. إسلام الشاعر",
    "Eng. Eslam Elshaer",
    "AutoCAD",
    "SketchUp",
    "3ds Max",
  ],
  authors: [
    { name: SITE_NAME_AR, url: SITE_URL },
    { name: "م. إسلام الشاعر", url: absoluteUrl("/instructors/eslam-elshaer") },
  ],
  creator: "م. إسلام الشاعر",
  publisher: SITE_NAME_AR,
  category: "education",
  icons: {
    icon: [
      { url: "/images/fav-icon.png", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/images/fav-icon.png",
    apple: "/images/fav-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: SITE_NAME_AR,
    url: SITE_URL,
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    images: [
      {
        url: absoluteUrl(SITE_LOGO_PATH),
        width: SITE_LOGO_WIDTH,
        height: SITE_LOGO_HEIGHT,
        alt: SITE_NAME_AR,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    images: [absoluteUrl(SITE_LOGO_PATH)],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const globalStructuredData = buildGlobalStructuredData();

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
        <JsonLd data={globalStructuredData} />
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
