import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "../globals.css";

export const metadata: Metadata = {
  title: "Merry Christmas! • VU SA MIF 2026",
  description: "A Christmas greeting from VU SA MIF. See what the cat found under the ASCII tree and download the Python code.",
};

export default function EnglishLayout({ children }: LayoutProps<"/en">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
