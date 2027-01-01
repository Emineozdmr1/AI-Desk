
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AI Desk | Akıllı Doküman ve Bilgi Yönetimi",
    template: "%s | AI Desk",
  },
  description:
    "Belgelerinizi tek bir çalışma alanında yönetin, yapay zekâ ile analiz edin ve sorularınıza kaynaklı yanıtlar alın.",
  applicationName: "AI Desk",
  keywords: [
    "AI Desk",
    "yapay zekâ",
    "doküman yönetimi",
    "PDF analizi",
    "AI workspace",
    "bilgi yönetimi",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
