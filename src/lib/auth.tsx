"use client";

import * as React from "react";
import type { Permission, SessionUser } from "@/types/user";
import {
  getCurrentSession,
  signOut as signOutService,
  signIn as signInService,
  userCan,
  type SignInInput,
} from "@/services/auth";

interface AuthContextValue {
  user: SessionUser;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionError: string | null;
  signIn: (input: SignInInput) => Promise<SessionUser>;
  signOut: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const FALLBACK_USER: SessionUser = {
  id: "",
  name: "",
  email: "",
  role: "viewer",
  team: "",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<SessionUser | null>(null);
  const [hydrated, setHydrated] = React.useState(false);
  const [sessionError, setSessionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    void getCurrentSession()
      .then((user) => {
        if (active) setSession(user);
      })
      .catch((error: unknown) => {
        if (active) {
          setSessionError(
            error instanceof Error ? error.message : "Unable to validate your session."
          );
        }
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = React.useCallback(async (input: SignInInput) => {
    const user = await signInService(input);
    setSession(user);
    setSessionError(null);
    return user;
  }, []);

  const signOut = React.useCallback(async () => {
    await signOutService();
    setSession(null);
    setSessionError(null);
  }, []);

  const user = session ?? FALLBACK_USER;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: hydrated ? session !== null : false,
      isLoading: !hydrated,
      sessionError,
      signIn,
      signOut,
      can: (permission: Permission) => userCan(user, permission),
    }),
    [user, hydrated, session, sessionError, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
