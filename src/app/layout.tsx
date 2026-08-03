import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

/**
 * Noto Sans KR - 한국어에 최적화된 Google Font
 * 다양한 weight를 포함하여 폼, 제목, 본문에 활용합니다.
 */
const notoSansKR = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "사주심리 | 심층 사주 심리 분석 서비스",
  description:
    "생년월일시를 입력하면 사주 팔자를 정확히 계산하고, 심층 심리 분석 리포트를 제공합니다. 나의 성격, 관계, 운세를 알아보세요.",
  keywords: ["사주", "사주팔자", "만세력", "심리분석", "운세", "사주분석"],
  openGraph: {
    title: "사주심리 | 심층 사주 심리 분석 서비스",
    description: "생년월일시 기반 사주 팔자 계산 & 심층 심리 분석",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${notoSansKR.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-mystical">{children}</body>
    </html>
  );
}
