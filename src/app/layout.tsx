import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Power Outlet",
  description: "Next.js + Tauri Desktop App",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
