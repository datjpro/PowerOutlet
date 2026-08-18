import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VidTranslate Desktop",
  description: "Desktop app for video transcription, translation and dubbing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body suppressHydrationWarning className="bg-slate-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
