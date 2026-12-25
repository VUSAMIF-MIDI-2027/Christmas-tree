import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "../globals.css";

const title = "Merry Christmas! VU SA MIF 2026";
const description = "A Christmas greeting from VU SA MIF. See what the cat found under the ASCII tree and download the Python code.";
const image = {
  url: "https://eglute.mifsa.lt/eglute-katinas-2026.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "A white cat reaches for a red present under the ASCII Christmas tree",
};

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    url: "https://eglute.mifsa.lt/en/",
    locale: "en_GB",
    siteName: "VU SA MIF",
    images: [image],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function EnglishLayout({ children }: LayoutProps<"/en">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
