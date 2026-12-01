import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const thaiFont = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kanta (คันตะ) · วงล้อช่วยเลือก",
  description: "รวมตัวเลือกที่ชอบ แล้วให้คันตะช่วยหมุนตัดสินใจ เรื่องกิน เรื่องเที่ยว และเรื่องเล็ก ๆ ในทุกวัน",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={`${thaiFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
