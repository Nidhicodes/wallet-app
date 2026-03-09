"use client";

import WalletButton from "../components/WalletButton";
import WalletGate from "../components/WalletGate";
import { useWallet } from "../context/WalletContext";

// Example game doors — adjust sizes responsively via CSS
const GAMES = [
  { id: 1, name: "Quest Realm", emoji: "⚔️", desc: "An epic RPG adventure", requires: "read" as const },
  { id: 2, name: "Crypto Clash", emoji: "🃏", desc: "Strategic card battles", requires: "write" as const },
  { id: 3, name: "Neon Racer", emoji: "🏎️", desc: "High-speed NFT racing", requires: "write" as const },
  { id: 4, name: "Pixel Farm", emoji: "🌾", desc: "Build and trade on-chain", requires: "write" as const },
];

function GameDoor({ game }: { game: typeof GAMES[0] }) {
  const { canWrite, canRead } = useWallet();
  const hasAccess = game.requires === "write" ? canWrite : canRead;

  return (
    <div className={`game-door ${hasAccess ? "game-door--open" : "game-door--locked"}`}>
      <div className="game-door__frame">
        <div className="game-door__panel">
          <span className="game-door__emoji">{game.emoji}</span>
          {!hasAccess && (
            <div className="game-door__lock">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
          )}
        </div>
      </div>
      <div className="game-door__info">
        <h3 className="game-door__name">{game.name}</h3>
        <p className="game-door__desc">{game.desc}</p>
        <span className="game-door__req">
          {game.requires === "write" ? "🔐 Verified wallet" : "🔗 Wallet connected"}
        </span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { address, isVerified, userId } = useWallet();

  return (
    <main className="app">
      {/* ── Navigation ── */}
      <nav className="nav">
        <div className="nav__logo">
          <span className="nav__logo-mark">◈</span>
          <span className="nav__logo-text">GameVault</span>
        </div>
        <div className="nav__actions">
          <WalletButton />
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero__bg" aria-hidden />
        <div className="hero__content">
          <div className="hero__eyebrow">Web3 Gaming Platform</div>
          <h1 className="hero__title">
            Enter the<br />
            <span className="hero__title-accent">Metaverse</span>
          </h1>
          <p className="hero__body">
            Connect your wallet to unlock exclusive games, earn on-chain rewards,
            and trade assets across a fully decentralized gaming ecosystem.
            Your wallet is your passport to a new digital frontier.
          </p>
          <div className="hero__cta">
            <WalletButton />
          </div>
        </div>
        <div className="hero__visual" aria-hidden>
          <div className="hero__orb hero__orb--1" />
          <div className="hero__orb hero__orb--2" />
          <div className="hero__orb hero__orb--3" />
        </div>
      </section>

      {/* ── Status Banner (when connected) ── */}
      {address && (
        <div className="status-banner">
          <div className="status-banner__inner">
            <div className="status-banner__item">
              <span className="status-banner__label">Wallet</span>
              <code className="status-banner__value">
                {address.slice(0, 8)}…{address.slice(-6)}
              </code>
            </div>
            <div className="status-banner__divider" />
            <div className="status-banner__item">
              <span className="status-banner__label">Status</span>
              <span className={`status-banner__value ${isVerified ? "text-verified" : "text-pending"}`}>
                {isVerified ? "✓ Verified" : "⚠ Unverified"}
              </span>
            </div>
            {userId && (
              <>
                <div className="status-banner__divider" />
                <div className="status-banner__item">
                  <span className="status-banner__label">User ID</span>
                  <code className="status-banner__value">{userId}</code>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Games Section ── */}
      <section className="games-section">
        <div className="games-section__header">
          <h2 className="games-section__title">Game Portals</h2>
          <p className="games-section__desc">
            Each door leads to a unique experience. Connect and verify your wallet to unlock all games.
          </p>
        </div>
        <div className="games-grid">
          {GAMES.map((game) => (
            <GameDoor key={game.id} game={game} />
          ))}
        </div>
      </section>

      {/* ── Gated Dashboard (read access) ── */}
      <section className="dashboard-section">
        <h2 className="section-title">Your Dashboard</h2>
        <WalletGate require="read">
          <div className="dashboard">
            <div className="dashboard__card">
              <div className="dashboard__card-label">Portfolio Value</div>
              <div className="dashboard__card-value">$—</div>
            </div>
            <div className="dashboard__card">
              <div className="dashboard__card-label">NFTs Owned</div>
              <div className="dashboard__card-value">0</div>
            </div>
            <div className="dashboard__card">
              <div className="dashboard__card-label">Games Played</div>
              <div className="dashboard__card-value">0</div>
            </div>
          </div>
        </WalletGate>
      </section>

      {/* ── Gated Write Action (verified required) ── */}
      <section className="dashboard-section">
        <h2 className="section-title">Mint & Trade</h2>
        <WalletGate require="write">
          <div className="write-panel">
            <p>You have full write access. Mint, trade, and interact with smart contracts.</p>
            <button className="btn btn--primary" disabled>
              Mint NFT (demo)
            </button>
          </div>
        </WalletGate>
      </section>
    </main>
  );
}