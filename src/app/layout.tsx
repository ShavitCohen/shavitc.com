import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shavit Cohen",
  description:
    "I design the architecture that lets engineers and AI agents build software together.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
