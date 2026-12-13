import type { Metadata } from "next";
import localFont from "next/font/local";
import { HtmlLangUpdater } from "@/components/layout/HtmlLangUpdater";
import { siteUrl, siteName } from "@/lib/site";
import "./globals.css";

// Police hébergée dans le projet : le build ne dépend plus de Google Fonts
// (next/font/google cassait le build Vercel sur des URLs de polices inattendues).
const montserrat = localFont({
  src: "./fonts/montserrat-latin-variable.woff2",
  variable: "--font-montserrat",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: "Double-O Car - Location de voitures à Marrakech",
    template: "%s | Double-O Car",
  },
  description:
    "Louez votre voiture en toute simplicité à Marrakech avec Double-O Car. Service simple, sans stress et livraison jusqu'à 200km de Marrakech.",
  keywords: [
    "location de voiture",
    "location voiture Marrakech",
    "car rental Marrakech",
    "Double-O Car",
    "louer une voiture Maroc",
  ],
  icons: {
    icon: [
      { url: "/32.png", sizes: "32x32", type: "image/png" },
      { url: "/48.png", sizes: "48x48", type: "image/png" },
    ],
    shortcut: "/48.png",
    apple: [{ url: "/180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    siteName,
    title: "Double-O Car - Location de voitures à Marrakech",
    description: "Louez votre voiture en toute simplicité à Marrakech.",
    url: siteUrl,
    images: [
      {
        url: "/asset.png",
        width: 1200,
        height: 630,
        alt: "Double-O Car - Location de voiture de tourisme",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Double-O Car - Location de voitures à Marrakech",
    description: "Louez votre voiture en toute simplicité à Marrakech.",
    images: ["/asset.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${montserrat.variable} font-sans antialiased`}
      >
        <HtmlLangUpdater />
        {children}
      </body>
    </html>
  );
}

