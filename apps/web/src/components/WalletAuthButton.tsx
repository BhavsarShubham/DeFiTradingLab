"use client";

import React, { useState } from "react";
import { Check, Pencil, UserCheck, Wallet, X } from "lucide-react";
import { ConnectButton } from "thirdweb/react";
import { useAuth } from "@/lib/auth-context";
import {
  isThirdwebConfigured,
  supportedWallets,
  thirdwebClient,
} from "@/lib/thirdweb";

export function WalletAuthButton() {
  const { user, isAuthenticated, isNewUser, authError, authConfig, updateDisplayName } =
    useAuth();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isThirdwebConfigured) {
    return (
      <div
        title="Set NEXT_PUBLIC_THIRDWEB_CLIENT_ID in .env to enable MetaMask sign-in"
        className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-xs text-zinc-400"
      >
        <Wallet className="h-3.5 w-3.5 text-amber-400" />
        <span className="hidden sm:inline">Thirdweb Client ID missing</span>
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

  return (
    <div className="relative flex items-center gap-2">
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
              <span className="max-w-[130px] truncate font-medium">
                {user.name || `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}`}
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
        theme="dark"
        connectButton={{
          label: "Connect Wallet",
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
          title: "Sign in to DeFi Trading Lab",
          size: "compact",
          showThirdwebBranding: false,
        }}
        auth={authConfig}
      />

      {authError && (
        <span className="hidden text-[11px] text-rose-400 sm:inline">
          {authError}
        </span>
      )}
    </div>
  );
}
