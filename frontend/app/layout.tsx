import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppFrame } from "@/components/app-frame";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rove Supply | Carry goods for the everyday outside",
    template: "%s | Rove Supply",
  },
  description: "Weather-ready bags and useful carry goods, made for the miles between here and there.",
  applicationName: "Rove Supply",
};

export const viewport: Viewport = {
  themeColor: "#f3f5ef",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
