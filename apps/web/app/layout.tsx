import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeliverKit — Email Deliverability Monitoring",
  description:
    "Monitor your email deliverability, blacklists, and inbox placement",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 antialiased">{children}</body>
    </html>
  );
}
