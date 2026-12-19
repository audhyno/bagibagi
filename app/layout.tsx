import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Patungan - Split Bill & Hutang Teman",
  description:
    "Catat pengeloran bareng teman, siapa bayar apa, dan lihat cara paling sedikit transfer untuk lunasin semua. Semua di browser.",
};

export const viewport: Viewport = {
  themeColor: "#0a0d12",
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){try{if(localStorage.getItem('patungan-theme')==='light')document.documentElement.classList.add('light');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={inter.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        <div className="backdrop" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
