import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PowerOutlet — Video Localization Studio",
  description: "Professional desktop studio for video transcription, translation and AI dubbing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body suppressHydrationWarning className="bg-[#09090b] text-zinc-100 min-h-screen antialiased selection:bg-blue-600/30 selection:text-blue-200">
        {children}
      </body>
    </html>
  );
}
