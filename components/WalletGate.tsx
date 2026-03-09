// components/WalletGate.tsx
// components/WalletGate.tsx
"use client";

import { ReactNode } from "react";
import { useWallet } from "../context/WalletContext";
import WalletButton from "./WalletButton";

interface WalletGateProps {
  children: ReactNode;
  /** "read" = wallet connected (any), "write" = wallet verified via signature */
  require?: "read" | "write";
  /** Custom fallback UI */
  fallback?: ReactNode;
}

export default function WalletGate({
  children,
  require = "read",
  fallback,
}: WalletGateProps) {
  const { canRead, canWrite } = useWallet();

  const hasAccess = require === "write" ? canWrite : canRead;

  if (hasAccess) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  return (
    <div className="gate-fallback">
      <div className="gate-fallback__icon">
        {require === "write" ? (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        ) : (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M19 7H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="2" />
          </svg>
        )}
      </div>
      <h3 className="gate-fallback__title">
        {require === "write" ? "Verification Required" : "Wallet Required"}
      </h3>
      <p className="gate-fallback__desc">
        {require === "write"
          ? "You must verify your wallet ownership to access this feature."
          : "Connect your wallet to view this content."}
      </p>
      <WalletButton />
    </div>
  );
}

// ── HOC version ──────────────────────────────────────────────────────────────
export function withWalletGate<T extends object>(
  Component: React.ComponentType<T>,
  options?: Omit<WalletGateProps, "children">
) {
  return function GatedComponent(props: T) {
    return (
      <WalletGate {...options}>
        <Component {...props} />
      </WalletGate>
    );
  };
}