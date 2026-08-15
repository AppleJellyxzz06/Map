import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Indoor Navigator", description: "Hardware-free indoor navigation" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
