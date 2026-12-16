"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { LoginPayload } from "thirdweb/auth";
import {
  ConnectButton,
  ThirdwebProvider,
  useActiveAccount,
} from "thirdweb/react";

type ConnectAuthConfig = React.ComponentProps<typeof ConnectButton>["auth"];

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:4000";
const TOKEN_STORAGE_KEY = "defi_lab_auth_token";

export interface AuthUser {
  id: string;
  walletAddress: string;
  name: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isNewUser: boolean;
  authError: string | null;
  authConfig: ConnectAuthConfig;
  updateDisplayName: (name: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const activeAccount = useActiveAccount();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchMe = useCallback(async (jwt?: string | null) => {
    const activeToken = jwt ?? getStoredToken();
    const headers: Record<string, string> = {};
    if (activeToken) {
      headers.Authorization = `Bearer ${activeToken}`;
    }

    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        method: "GET",
        headers,
        credentials: "include",
      });

      if (!res.ok) {
        setUser(null);
        setToken(null);
        setStoredToken(null);
        return null;
      }

      const data = (await res.json()) as { user: AuthUser };
      setUser(data.user);
      if (activeToken) setToken(activeToken);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const stored = getStoredToken();
      await fetchMe(stored);
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchMe]);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      setToken(null);
      setIsNewUser(false);
      setAuthError(null);
      setStoredToken(null);
    }
  }, []);

  useEffect(() => {
    if (
      activeAccount?.address &&
      user &&
      activeAccount.address.toLowerCase() !== user.walletAddress.toLowerCase()
    ) {
      void logout();
    }
  }, [activeAccount?.address, user, logout]);

  const updateDisplayName = useCallback(
    async (name: string): Promise<boolean> => {
      const activeToken = token ?? getStoredToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (activeToken) {
        headers.Authorization = `Bearer ${activeToken}`;
      }

      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          method: "PATCH",
          headers,
          credentials: "include",
          body: JSON.stringify({ name }),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as { user: AuthUser };
        setUser(data.user);
        return true;
      } catch {
        return false;
      }
    },
    [token],
  );

  const authConfig = useMemo<NonNullable<ConnectAuthConfig>>(
    () => ({
      isLoggedIn: async (address: string) => {
        const activeToken = getStoredToken();
        const headers: Record<string, string> = {};
        if (activeToken) {
          headers.Authorization = `Bearer ${activeToken}`;
        }

        const res = await fetch(
          `${API_URL}/auth/is-logged-in?address=${encodeURIComponent(address)}`,
          {
            method: "GET",
            headers,
            credentials: "include",
          },
        );

        if (!res.ok) return false;
        const data = (await res.json()) as { isLoggedIn: boolean };
        if (data.isLoggedIn && !user) {
          await fetchMe(activeToken);
        }
        return data.isLoggedIn;
      },

      getLoginPayload: async ({ address, chainId }) => {
        setAuthError(null);
        const res = await fetch(`${API_URL}/auth/payload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            address,
            ...(chainId ? { chainId: String(chainId) } : {}),
          }),
        });

        if (!res.ok) {
          const msg = "Failed to generate login payload from server.";
          setAuthError(msg);
          throw new Error(msg);
        }

        return (await res.json()) as LoginPayload;
      },

      doLogin: async (params) => {
        setAuthError(null);
        const res = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            payload: params.payload,
            signature: params.signature,
          }),
        });

        if (!res.ok) {
          const msg = "Wallet signature verification failed.";
          setAuthError(msg);
          throw new Error(msg);
        }

        const data = (await res.json()) as {
          token: string;
          user: AuthUser;
          isNewUser: boolean;
        };

        setStoredToken(data.token);
        setToken(data.token);
        setUser(data.user);
        setIsNewUser(data.isNewUser);
      },

      doLogout: async () => {
        await logout();
      },
    }),
    [fetchMe, logout, user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user),
      isLoading,
      isNewUser,
      authError,
      authConfig,
      updateDisplayName,
      logout,
    }),
    [
      user,
      token,
      isLoading,
      isNewUser,
      authError,
      authConfig,
      updateDisplayName,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThirdwebProvider>
      <AuthStateProvider>{children}</AuthStateProvider>
    </ThirdwebProvider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
