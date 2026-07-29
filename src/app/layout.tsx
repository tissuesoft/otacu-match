import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const noto = Noto_Sans_KR({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Match — 같이 덕질할 사람",
  description: "오타쿠 취향·목적 기반 만남 매칭. 소개팅이 아니라 덕질 동행.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${noto.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col pb-16">
        <div className="mx-auto w-full max-w-lg flex-1 md:max-w-3xl">
          {children}
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
