"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  LogOut,
  Pencil,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  ConnectButton,
  useActiveAccount,
  useActiveWallet,
  useActiveWalletChain,
  useActiveWalletConnectionStatus,
  useDisconnect,
  useIsAutoConnecting,
} from "thirdweb/react";
import { useAuth } from "@/lib/auth-context";
import {
  isThirdwebConfigured,
  supportedWallets,
  thirdwebClient,
} from "@/lib/thirdweb";

function formatShortAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletAuthButton() {
  const {
    user,
    isAuthenticated,
    isNewUser,
    authError,
    authConfig,
    updateDisplayName,
    logout,
  } = useAuth();
  const activeAccount = useActiveAccount();
  const activeWallet = useActiveWallet();
  const activeChain = useActiveWalletChain();
  const connectionStatus = useActiveWalletConnectionStatus();
  const isAutoConnecting = useIsAutoConnecting();
  const { disconnect } = useDisconnect();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [showConfigHelp, setShowConfigHelp] = useState(false);

  if (!isThirdwebConfigured || !thirdwebClient) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowConfigHelp((prev) => !prev)}
          title="Set NEXT_PUBLIC_THIRDWEB_CLIENT_ID in .env to enable MetaMask connection"
          className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-zinc-900/80 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-amber-500/50"
        >
          <Wallet className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Thirdweb Client ID required</span>
        </button>
        {showConfigHelp && (
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-xs text-zinc-300 shadow-xl">
            <p className="font-semibold text-amber-300">
              Thirdweb Client ID not configured
            </p>
            <p className="mt-1 leading-relaxed text-zinc-400">
              Set{" "}
              <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-200">
                NEXT_PUBLIC_THIRDWEB_CLIENT_ID
              </code>{" "}
              in your <code className="text-zinc-200">.env</code> file and
              restart the web server to connect MetaMask.
            </p>
          </div>
        )}
      </div>
    );
  }

  const startEdit = () => {
    setNameInput(user?.name ?? "");
    setEditingName(true);
  };

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const ok = await updateDisplayName(nameInput);
    setSaving(false);
    if (ok) {
      setEditingName(false);
    }
  };

  const handleDisconnect = async () => {
    if (!activeWallet || disconnecting) return;
    setWalletError(null);
    setDisconnecting(true);
    try {
      disconnect(activeWallet);
      await logout();
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : "Failed to disconnect wallet.",
      );
    } finally {
      setDisconnecting(false);
    }
  };

  const isConnecting = connectionStatus === "connecting" || isAutoConnecting;
  const isConnected = connectionStatus === "connected" && Boolean(activeAccount?.address);
  const displayError = walletError ?? authError;

  return (
    <div className="relative flex items-center gap-2">
      {isConnecting && (
        <div className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-xs text-zinc-300 sm:flex">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          <span>Connecting...</span>
        </div>
      )}

      {isConnected && activeAccount && (
        <div
          title={
            activeChain
              ? `Connected to ${activeChain.name ?? "Network"} (Chain ID ${activeChain.id})`
              : "Connected network"
          }
          className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-xs text-zinc-300 lg:flex"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-mono text-[11px] text-zinc-300">
            {activeChain
              ? `${activeChain.name ?? "Chain"} (${activeChain.id})`
              : "Connected"}
          </span>
        </div>
      )}

      {isAuthenticated && user && (
        <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300 xl:flex">
          <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
          {editingName ? (
            <form onSubmit={saveName} className="flex items-center gap-1">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Display name"
                maxLength={120}
                className="w-28 rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 text-xs text-zinc-100 outline-none focus:border-emerald-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={saving}
                aria-label="Save name"
                className="rounded p-0.5 text-emerald-400 hover:bg-emerald-500/20"
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                aria-label="Cancel"
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800"
              >
                <X className="h-3 w-3" />
              </button>
            </form>
          ) : (
            <>
              <span
                title={user.walletAddress}
                className="max-w-[130px] truncate font-medium"
              >
                {user.name || formatShortAddress(user.walletAddress)}
              </span>
              {isNewUser && (
                <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                  New
                </span>
              )}
              <button
                type="button"
                onClick={startEdit}
                title="Edit display name"
                className="rounded p-0.5 text-emerald-300/80 transition hover:bg-emerald-500/20 hover:text-emerald-200"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
      )}

      <ConnectButton
        client={thirdwebClient}
        wallets={supportedWallets}
        autoConnect={true}
        theme="dark"
        connectButton={{
          label: "Connect MetaMask",
          style: {
            height: "34px",
            minWidth: "auto",
            padding: "0 12px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "8px",
            backgroundColor: "#10b981",
            color: "#09090b",
          },
        }}
        detailsButton={{
          style: {
            height: "34px",
            padding: "0 10px",
            fontSize: "12px",
            borderRadius: "8px",
          },
        }}
        connectModal={{
          title: "Connect MetaMask",
          size: "compact",
          showThirdwebBranding: false,
        }}
        auth={authConfig}
      />

      {isConnected && activeWallet && (
        <button
          type="button"
          onClick={handleDisconnect}
          disabled={disconnecting}
          title={`Disconnect ${formatShortAddress(activeAccount!.address)}`}
          aria-label="Disconnect wallet"
          className="flex h-[34px] items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-300 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
        >
          {disconnecting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span className="hidden 2xl:inline">Disconnect</span>
        </button>
      )}

      {displayError && (
        <span
          title={displayError}
          className="hidden items-center gap-1 text-[11px] text-rose-400 sm:inline-flex"
        >
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span className="max-w-[160px] truncate">{displayError}</span>
        </span>
      )}
    </div>
  );
}
