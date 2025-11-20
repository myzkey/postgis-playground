import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MySQL vs PostgreSQL/PostGIS Demo",
  description: "Comparison demo for MySQL and PostgreSQL with PostGIS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
