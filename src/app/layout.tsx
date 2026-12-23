import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR, Nunito } from "next/font/google";
import PwaRegistrar from "@/components/PwaRegistrar";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  display: "swap",
});

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F9572B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "NUMAL TV — 넘버블럭스 · 알파블럭스 전용 플레이어",
  description:
    "아이들과 함께 보는 넘버블럭스(한/영) · 알파블럭스 전용 에피소드 플레이어. 4세·6세 권장 가이드, 에피소드 가림 관리, 학습자료 업로드를 지원합니다.",
  manifest: "/manifest.json?v=2",
  icons: {
    icon: "/icons/icon-192.png?v=2",
    apple: "/icons/apple-touch-icon.png?v=2",
  },
  appleWebApp: {
    capable: true,
    title: "넘알티비",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${nunito.variable} ${notoSansKr.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF7F2] text-[#1F1915] font-sans selection:bg-orange-200 selection:text-orange-950">
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
