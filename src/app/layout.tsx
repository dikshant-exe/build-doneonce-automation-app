import type { Metadata } from "next";
import type { ReactNode } from "react";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "DoneOnce — do it once, teach it once, run it again",
  description: "Local-first automation: demonstrate a browser task once, review the whole batch.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Nav />
        <div className="mx-auto max-w-[1400px] px-5 pb-16">{children}</div>
      </body>
    </html>
  );
}
