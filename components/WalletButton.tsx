// components/WalletButton.tsx
// components/WalletButton.tsx
"use client";

import { useState, useEffect } from "react";
import { useWallet } from "../context/WalletContext";

function truncateAddress(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ShieldIcon({ verified }: { verified: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={verified ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      {verified && (
        <polyline points="9 12 11 14 15 10" stroke="white" strokeWidth="2" fill="none" />
      )}
    </svg>
  );
}

export default function WalletButton() {
  const {
    address, chainName, status, error, isVerified, userId,
    connect, disconnect, signAndVerify, clearError, canWrite,
  } = useWallet();

  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConnect = async () => {
    await connect();
  };

  // Auto-open modal if there's an error
  useEffect(() => {
    if (error) setShowModal(true);
  }, [error]);

  // ── Disconnected state ───────────────────────────────────────────────────
  if (status === "disconnected" || status === "error") {
    return (
      <>
        <button
          onClick={() => { clearError(); setShowModal(true); }}
          className="wallet-btn wallet-btn--connect"
        >
          <span className="wallet-btn__dot wallet-btn__dot--idle" />
          Connect Wallet
        </button>

        {showModal && (
          <WalletModal
            status={status}
            error={error}
            onConnect={handleConnect}
            onClose={() => { clearError(); setShowModal(false); }}
          />
        )}
      </>
    );
  }

  // ── Connecting / Verifying state ─────────────────────────────────────────
  if (status === "connecting" || status === "verifying") {
    return (
      <button className="wallet-btn wallet-btn--loading" disabled>
        <span className="wallet-btn__spinner" />
        {status === "connecting" ? "Connecting…" : "Verifying…"}
      </button>
    );
  }

  // ── Connected / Verified state ───────────────────────────────────────────
  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`wallet-btn wallet-btn--connected ${isVerified ? "wallet-btn--verified" : ""}`}
      >
        <span className={`wallet-btn__dot ${isVerified ? "wallet-btn__dot--verified" : "wallet-btn__dot--connected"}`} />
        {truncateAddress(address!)}
        {isVerified && (
          <span className="wallet-btn__badge" title="Verified">
            <ShieldIcon verified />
          </span>
        )}
      </button>

      {showModal && (
        <WalletDetailsModal
          address={address!}
          chainName={chainName}
          isVerified={isVerified}
          userId={userId}
          canWrite={canWrite}
          copied={copied}
          onCopy={handleCopy}
          onVerify={signAndVerify}
          onDisconnect={() => { disconnect(); setShowModal(false); }}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}

// ── Connect Modal ────────────────────────────────────────────────────────────
function WalletModal({
  status, error, onConnect, onClose,
}: {
  status: string;
  error: string | null;
  onConnect: () => void;
  onClose: () => void;
}) {
  const hasMetaMask = typeof window !== "undefined" && !!window.ethereum;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose}>✕</button>

        <div className="modal__header">
          <div className="modal__icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M19 7H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="2" />
              <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
            </svg>
          </div>
          <h2 className="modal__title">Connect Wallet</h2>
          <p className="modal__subtitle">Connect your wallet to access the full experience</p>
        </div>

        {error && (
          <div className="modal__error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </div>
        )}

        <div className="modal__options">
          {hasMetaMask ? (
            <button className="wallet-option" onClick={onConnect}>
              <span className="wallet-option__icon">🦊</span>
              <div className="wallet-option__info">
                <span className="wallet-option__name">MetaMask</span>
                <span className="wallet-option__desc">Connect using browser extension</span>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          ) : (
            <a
              href="https://metamask.io/download/"
              target="_blank"
              rel="noopener noreferrer"
              className="wallet-option wallet-option--install"
            >
              <span className="wallet-option__icon">🦊</span>
              <div className="wallet-option__info">
                <span className="wallet-option__name">Install MetaMask</span>
                <span className="wallet-option__desc">Get the browser extension first</span>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          )}

          {/* WalletConnect placeholder */}
          <button className="wallet-option wallet-option--disabled" disabled>
            <span className="wallet-option__icon">🔗</span>
            <div className="wallet-option__info">
              <span className="wallet-option__name">WalletConnect</span>
              <span className="wallet-option__desc">Coming soon</span>
            </div>
            <span className="wallet-option__tag">Soon</span>
          </button>

          {/* Coinbase Wallet placeholder */}
          <button className="wallet-option wallet-option--disabled" disabled>
            <span className="wallet-option__icon">🔵</span>
            <div className="wallet-option__info">
              <span className="wallet-option__name">Coinbase Wallet</span>
              <span className="wallet-option__desc">Coming soon</span>
            </div>
            <span className="wallet-option__tag">Soon</span>
          </button>
        </div>

        <p className="modal__footer">
          By connecting, you agree to our{" "}
          <a href="/terms" className="modal__link">Terms of Service</a> and{" "}
          <a href="/privacy" className="modal__link">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
}

// ── Wallet Details Modal ─────────────────────────────────────────────────────
function WalletDetailsModal({
  address, chainName, isVerified, userId, canWrite,
  copied, onCopy, onVerify, onDisconnect, onClose,
}: {
  address: string;
  chainName: string | null;
  isVerified: boolean;
  userId: string | null;
  canWrite: boolean;
  copied: boolean;
  onCopy: () => void;
  onVerify: () => void;
  onDisconnect: () => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal--details" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose}>✕</button>

        <div className="modal__header">
          <div className="modal__avatar">
            {address.slice(2, 4).toUpperCase()}
          </div>
          <h2 className="modal__title">{isVerified ? "Verified Wallet" : "Connected Wallet"}</h2>
        </div>

        <div className="wallet-detail">
          <label className="wallet-detail__label">Address</label>
          <div className="wallet-detail__value wallet-detail__value--address">
            <code>{address}</code>
            <button className="icon-btn" onClick={onCopy} title="Copy address">
              {copied ? <CheckIcon /> : <CopyIcon />}
            </button>
          </div>
        </div>

        {chainName && (
          <div className="wallet-detail">
            <label className="wallet-detail__label">Network</label>
            <div className="wallet-detail__value">
              <span className="chain-badge">{chainName}</span>
            </div>
          </div>
        )}

        <div className="wallet-detail">
          <label className="wallet-detail__label">Status</label>
          <div className="wallet-detail__value">
            <span className={`status-badge ${isVerified ? "status-badge--verified" : "status-badge--pending"}`}>
              {isVerified ? "✓ Verified" : "⚠ Unverified"}
            </span>
          </div>
        </div>

        {userId && (
          <div className="wallet-detail">
            <label className="wallet-detail__label">User ID</label>
            <div className="wallet-detail__value">
              <code className="user-id">{userId}</code>
            </div>
          </div>
        )}

        <div className="wallet-permissions">
          <div className={`perm ${canWrite ? "perm--active" : "perm--inactive"}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Read Access
          </div>
          <div className={`perm ${canWrite ? "perm--active" : "perm--inactive"}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Write Access
          </div>
        </div>

        <div className="modal__actions">
          {!isVerified && (
            <button className="btn btn--primary" onClick={onVerify}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              Verify Ownership
            </button>
          )}
          <button className="btn btn--danger" onClick={onDisconnect}>
            Disconnect
          </button>
        </div>
      </div>
    </div>
  );
}