import type { Metadata } from "next";
import type { ReactNode } from "react";
import Agree from "@/components/Agree";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "DoneOnce",
  description: "Show a browser task once, then repeat it for a whole list. Runs on your computer.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased md:flex">
        <Nav />
        <Agree />
        <div className="min-w-0 max-w-[1200px] flex-1 px-4 pb-16 md:px-8">{children}</div>
      </body>
    </html>
  );
}
