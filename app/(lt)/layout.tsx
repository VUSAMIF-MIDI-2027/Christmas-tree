import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "../globals.css";

const title = "Linksmų Kalėdų! VU SA MIF 2026";
const description = "VU SA MIF kalėdinis sveikinimas. Pažiūrėk, ką katinas rado po ASCII eglute, ir atsisiųsk animacijos Python kodą.";
const image = {
  url: "https://eglute.mifsa.lt/eglute-katinas-2026.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Baltas katinas tiesia leteną prie raudonos dovanos po ASCII eglute",
};

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    url: "https://eglute.mifsa.lt/",
    locale: "lt_LT",
    siteName: "VU SA MIF",
    images: [image],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="lt">
      <body>{children}</body>
    </html>
  );
}
