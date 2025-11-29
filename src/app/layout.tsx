import type { Metadata } from "next";
import "./global.css";

export const metadata: Metadata = {
  title: "Football Auction Game",
  description: "Human vs AI – Football Auction Lab",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
