// app/auth/register/page.tsx
// app/auth/register/page.tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import WalletButton from "../../../components/WalletButton";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // 1. Create account via register API
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Registration failed.");
      setLoading(false);
      return;
    }

    // 2. Auto sign-in after successful registration
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Account created but sign-in failed. Please sign in manually.");
      router.push("/auth/signin");
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <Link href="/" className="auth-card__logo">
            <span style={{ color: "var(--accent)" }}>◈</span> GameVault
          </Link>
          <h1 className="auth-card__title">Create account</h1>
          <p className="auth-card__subtitle">Register with email or just connect your wallet</p>
        </div>

        {/* Web2 Register */}
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-form__error">{error}</div>}

          <div className="auth-form__field">
            <label className="auth-form__label">Name <span className="auth-form__optional">(optional)</span></label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="auth-form__input"
              placeholder="Your name"
            />
          </div>

          <div className="auth-form__field">
            <label className="auth-form__label">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-form__input"
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="auth-form__field">
            <label className="auth-form__label">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="auth-form__input"
              placeholder="Min. 8 characters"
              minLength={8}
              required
            />
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <div className="auth-divider">
          <span>or skip to wallet</span>
        </div>

        {/* Web3 only — no email needed */}
        <div className="auth-wallet">
          <p className="auth-wallet__label">Connect wallet directly</p>
          <WalletButton />
          <p className="auth-wallet__hint">
            No email required — your wallet address is your identity
          </p>
        </div>

        <p className="auth-card__footer">
          Already have an account?{" "}
          <Link href="/auth/signin" className="auth-card__link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}