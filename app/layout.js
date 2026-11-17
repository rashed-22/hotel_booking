import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar, { NavbarFallback } from "@/components/Navbar";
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
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* The Navbar reads the login cookie, which is only known per request.
            With Cache Components enabled it must sit inside <Suspense>, so the
            rest of the page can still be prepared ahead of time. */}
        <Suspense fallback={<NavbarFallback />}>
          <Navbar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
