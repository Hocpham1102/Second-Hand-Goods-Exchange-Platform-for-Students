import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CampusExchange — Đổi đồ & giao dịch sinh viên",
  description:
    "Trao đổi đồ cũ, hẹn gặp tại KTX và đánh giá tín nhiệm sau giao dịch.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-800">
        <AuthProvider>
          <SiteHeader />
          {children}
          <footer className="mt-auto border-t border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            © 2026 CampusExchange · Trao đổi đồ cũ dành cho sinh viên
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
