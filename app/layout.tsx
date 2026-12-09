import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "同频 · 团队交付工作台",
  description: "从想法到交付，让产品、设计、开发与测试始终同频。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
