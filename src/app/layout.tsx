import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "最佳编程语言投票",
  description: "一个使用 Next.js + Tailwind CSS 的极简投票页面（无后端）"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

