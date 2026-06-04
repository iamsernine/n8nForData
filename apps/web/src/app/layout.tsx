import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DataFlow Studio",
  description: "Visual Machine Learning workflows",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
