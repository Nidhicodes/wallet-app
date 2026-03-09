// app/auth/signin/page.tsx
// app/auth/signin/page.tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import WalletButton from "../../../components/WalletButton";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Invalid email or password.");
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
          <h1 className="auth-card__title">Welcome back</h1>
          <p className="auth-card__subtitle">Sign in to your account or connect your wallet</p>
        </div>

        {/* Web2 Sign In */}
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-form__error">{error}</div>}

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
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        {/* Web3 Sign In */}
        <div className="auth-wallet">
          <p className="auth-wallet__label">Connect with wallet</p>
          <WalletButton />
          <p className="auth-wallet__hint">
            After connecting, verify ownership to link your wallet to your account
          </p>
        </div>

        <p className="auth-card__footer">
          Don&apos;t have an account?{" "}
          <Link href="/auth/register" className="auth-card__link">Create one</Link>
        </p>
      </div>
    </div>
  );
}