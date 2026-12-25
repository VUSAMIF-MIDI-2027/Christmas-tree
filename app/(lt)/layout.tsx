import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "../globals.css";

export const metadata: Metadata = {
  title: "Linksmų Kalėdų! • VU SA MIF 2026",
  description: "VU SA MIF kalėdinis sveikinimas. Pažiūrėk, ką katinas rado po ASCII eglute, ir atsisiųsk animacijos Python kodą.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="lt">
      <body>{children}</body>
    </html>
  );
}
