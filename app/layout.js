import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Footer from "@/components/Footer";
import Navbar, { NavbarFallback } from "@/components/Navbar";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "BookNSnooze",
  description: "Compare hotel room prices for the same city and dates.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before hydration. */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <ToastProvider>
          {/* The Navbar reads the login cookie, which is only known per request.
              With Cache Components enabled it must sit inside <Suspense>, so the
              rest of the page can still be prepared ahead of time. */}
          <Suspense fallback={<NavbarFallback />}>
            <Navbar />
          </Suspense>
          {children}
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
