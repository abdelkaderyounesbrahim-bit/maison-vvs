import type { Metadata } from "next";
import "./globals.css";
import { ApplicationChrome } from "@/components/application-chrome";

export const metadata: Metadata = {
  title: "Maison VVS | أزياء رجالية",
  description: "اكتشف تشكيلة Maison VVS من الألبسة الرجالية.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <ApplicationChrome>{children}</ApplicationChrome>
      </body>
    </html>
  );
}
