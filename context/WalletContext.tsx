// context/WalletContext.tsx
// context/WalletContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from "react";

export type WalletStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "verifying"
  | "verified"
  | "error";

export interface WalletState {
  address: string | null;
  chainId: number | null;
  chainName: string | null;
  status: WalletStatus;
  error: string | null;
  isVerified: boolean;
  userId: string | null; // linked Web2 user ID
}

interface WalletContextValue extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  signAndVerify: () => Promise<void>;
  clearError: () => void;
  canWrite: boolean;
  canRead: boolean;
}

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  5: "Goerli Testnet",
  11155111: "Sepolia Testnet",
  137: "Polygon",
  80001: "Mumbai Testnet",
  56: "BNB Smart Chain",
  43114: "Avalanche",
  42161: "Arbitrum One",
  10: "Optimism",
  8453: "Base",
};

const WalletContext = createContext<WalletContextValue | null>(null);

const STORAGE_KEY = "wallet_session";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    address: null,
    chainId: null,
    chainName: null,
    status: "disconnected",
    error: null,
    isVerified: false,
    userId: null,
  });

  // Restore session on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const session = JSON.parse(saved);
        // Re-check if wallet is still connected
        if (window.ethereum && session.address) {
          window.ethereum
            .request({ method: "eth_accounts" })
            .then((accounts: string[]) => {
              if (
                accounts.length > 0 &&
                accounts[0].toLowerCase() === session.address.toLowerCase()
              ) {
                setState((prev) => ({ ...prev, ...session, status: "verified" }));
              } else {
                localStorage.removeItem(STORAGE_KEY);
              }
            });
        }
      }
    } catch {}
  }, []);

  // Listen for account/chain changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (state.address && accounts[0].toLowerCase() !== state.address.toLowerCase()) {
        // Different account selected — force re-verification
        setState((prev) => ({
          ...prev,
          address: accounts[0],
          isVerified: false,
          status: "connected",
          userId: null,
        }));
        localStorage.removeItem(STORAGE_KEY);
      }
    };

    const handleChainChanged = (chainIdHex: string) => {
      const chainId = parseInt(chainIdHex, 16);
      setState((prev) => ({
        ...prev,
        chainId,
        chainName: CHAIN_NAMES[chainId] ?? `Chain ${chainId}`,
      }));
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [state.address]);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: "No wallet detected. Please install MetaMask or a compatible wallet.",
      }));
      return;
    }

    setState((prev) => ({ ...prev, status: "connecting", error: null }));

    try {
      const accounts: string[] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (!accounts || accounts.length === 0) {
        throw new Error("No accounts returned.");
      }

      const chainIdHex: string = await window.ethereum.request({
        method: "eth_chainId",
      });
      const chainId = parseInt(chainIdHex, 16);
      const chainName = CHAIN_NAMES[chainId] ?? `Chain ${chainId}`;
      const address = accounts[0];

      setState((prev) => ({
        ...prev,
        address,
        chainId,
        chainName,
        status: "connected",
        error: null,
      }));
    } catch (err: any) {
      const msg =
        err.code === 4001
          ? "Connection rejected by user."
          : err.message ?? "Failed to connect wallet.";
      setState((prev) => ({ ...prev, status: "error", error: msg }));
    }
  }, []);

  const signAndVerify = useCallback(async () => {
    if (!state.address || !window.ethereum) return;

    setState((prev) => ({ ...prev, status: "verifying", error: null }));

    try {
      // 1. Request a nonce from backend
      const nonceRes = await fetch("/api/wallet/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: state.address }),
      });

      if (!nonceRes.ok) throw new Error("Failed to get nonce from server.");
      const { nonce } = await nonceRes.json();

      // 2. Ask user to sign the message
      const message = `Welcome to the App!\n\nSign this message to verify wallet ownership.\n\nNonce: ${nonce}\nAddress: ${state.address}`;
      const signature: string = await window.ethereum.request({
        method: "personal_sign",
        params: [message, state.address],
      });

      // 3. Verify signature on backend & register wallet
      const verifyRes = await fetch("/api/wallet/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: state.address,
          signature,
          message,
          chainId: state.chainId,
        }),
      });

      if (!verifyRes.ok) {
        const { error } = await verifyRes.json();
        throw new Error(error ?? "Verification failed.");
      }

      const { userId } = await verifyRes.json();

      const newState = {
        ...state,
        isVerified: true,
        status: "verified" as WalletStatus,
        userId,
        error: null,
      };

      setState(newState);

      // Persist verified session
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          address: state.address,
          chainId: state.chainId,
          chainName: state.chainName,
          isVerified: true,
          userId,
        })
      );
    } catch (err: any) {
      const msg =
        err.code === 4001
          ? "Signature rejected by user."
          : err.message ?? "Verification failed.";
      setState((prev) => ({ ...prev, status: "error", error: msg }));
    }
  }, [state]);

  const disconnect = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      address: null,
      chainId: null,
      chainName: null,
      status: "disconnected",
      error: null,
      isVerified: false,
      userId: null,
    });
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null, status: prev.address ? "connected" : "disconnected" }));
  }, []);

  const canRead = state.status === "connected" || state.status === "verified" || state.isVerified;
  const canWrite = state.isVerified;

  return (
    <WalletContext.Provider value={{ ...state, connect, disconnect, signAndVerify, clearError, canRead, canWrite }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}