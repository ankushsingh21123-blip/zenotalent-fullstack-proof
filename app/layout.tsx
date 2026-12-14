import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SprintBoard — full-stack task tracker",
  description:
    "A full-stack task tracker built with Next.js, TypeScript, Tailwind CSS and PostgreSQL/SQLite.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
