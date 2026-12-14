import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "PrepAI — Your AI interview copilot", description: "Land the role you deserve with an AI powered career copilot." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
