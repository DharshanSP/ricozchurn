"use client";

import * as React from "react";
import type { Permission, SessionUser } from "@/types/user";
import { DEMO_CURRENT_USER } from "@/mock-data/users";
import {
  clearSession,
  loadSession,
  signIn as signInService,
  userCan,
  type SignInInput,
} from "@/services/auth";

interface AuthContextValue {
  user: SessionUser;
  isAuthenticated: boolean;
  signIn: (input: SignInInput) => Promise<SessionUser>;
  signOut: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const FALLBACK_USER: SessionUser = {
  id: DEMO_CURRENT_USER.id,
  name: DEMO_CURRENT_USER.name,
  email: DEMO_CURRENT_USER.email,
  role: DEMO_CURRENT_USER.role,
  team: DEMO_CURRENT_USER.team,
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<SessionUser | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setSession(loadSession());
    setHydrated(true);
  }, []);

  const signIn = React.useCallback(async (input: SignInInput) => {
    const user = await signInService(input);
    setSession(user);
    return user;
  }, []);

  const signOut = React.useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const user = session ?? FALLBACK_USER;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: hydrated ? session !== null : false,
      signIn,
      signOut,
      can: (permission: Permission) => userCan(user, permission),
    }),
    [user, hydrated, session, signIn, signOut]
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
