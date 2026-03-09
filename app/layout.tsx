// app/layout.tsx
// app/layout.tsx
import type { Metadata } from "next";
import Providers from "./providers";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "GameVault — Web3 Gaming Platform",
  description: "Connect your wallet to access exclusive blockchain games.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}