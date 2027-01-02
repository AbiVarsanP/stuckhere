"use client";

import { useEffect, useState } from "react";
import { backend } from "@/lib/backend";

export type AuthorUser = {
  email: string;
};

export type AuthMode = "signin" | "signup";

type AuthSnapshot = {
  user: AuthorUser | null;
  authLoading: boolean;
};

type AuthListener = (snapshot: AuthSnapshot) => void;

// Shared across route instances so Next.js <Activity>-preserved routes
// never keep stale auth state after sign-in or sign-out on another page.
let authEpoch = 0;
let lastBroadcastUser: AuthorUser | null | undefined = undefined;
const authListeners = new Set<AuthListener>();

function broadcastAuth(user: AuthorUser | null) {
  authEpoch += 1;
  lastBroadcastUser = user;
  const snapshot: AuthSnapshot = { user, authLoading: false };

  for (const listener of authListeners) {
    listener(snapshot);
  }
}

export function useAuthorAuth(onSignedOut?: () => void) {
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<AuthorUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const handleBroadcast: AuthListener = (snapshot) => {
      setUser(snapshot.user);
      setAuthLoading(snapshot.authLoading);
    };

    authListeners.add(handleBroadcast);

    let active = true;
    const requestEpoch = authEpoch;

    async function restoreSession() {
      try {
        const { data, error: sessionError } =
          await backend().auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        const currentUser = data.session?.user;

        if (active && requestEpoch === authEpoch) {
          setUser(
            currentUser
              ? {
                  email: currentUser.email ?? "Email unavailable",
                }
              : null,
          );
        }
      } catch (err) {
        if (active && requestEpoch === authEpoch) {
          if (lastBroadcastUser === null) {
            setUser(null);
          }

          setAuthError(
            err instanceof Error
              ? err.message
              : "Unable to check your sign-in status.",
          );
        }
      } finally {
        if (active && requestEpoch === authEpoch) {
          setAuthLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
      authListeners.delete(handleBroadcast);
      setAuthLoading(true);
      setAuthMessage("");
      setAuthError("");
    };
  }, []);

  function changeAuthMode(mode: AuthMode) {
    setAuthMode(mode);
    setAuthError("");
    setAuthMessage("");
  }

  async function handleAuth() {
    setAuthError("");
    setAuthMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setAuthError("Enter your email address and password.");
      return;
    }

    if (password.length < 8) {
      setAuthError("Your password must contain at least 8 characters.");
      return;
    }

    setAuthSubmitting(true);

    try {
      if (authMode === "signup") {
        const { data, error: signUpError } =
          await backend().auth.signUp.email({
            email: cleanEmail,
            password,
          });

        if (signUpError) {
          throw signUpError;
        }

        if (data.session?.user) {
          broadcastAuth({
            email: data.session.user.email ?? cleanEmail,
          });
          setAuthMessage("Your account has been created.");
        } else {
          setAuthMode("signin");
          setAuthMessage(
            "Account created. Sign in to continue. Check your email if verification is required.",
          );
        }
      } else {
        const { error: signInError } =
          await backend().auth.signIn.email({
            email: cleanEmail,
            password,
          });

        if (signInError) {
          throw signInError;
        }

        const { data, error: sessionError } =
          await backend().auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        if (!data.session?.user) {
          throw new Error(
            "Sign-in completed, but the session could not be retrieved. Please try again.",
          );
        }

        broadcastAuth({
          email: data.session.user.email ?? cleanEmail,
        });
        setAuthMessage("You are signed in.");
      }

      setPassword("");
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleSignOut() {
    setAuthError("");
    setAuthMessage("");
    setAuthSubmitting(true);

    try {
      const { error: signOutError } =
        await backend().auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      broadcastAuth(null);
      setPassword("");
      setAuthMessage("You have signed out.");
      onSignedOut?.();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Unable to sign out.",
      );
    } finally {
      setAuthSubmitting(false);
    }
  }

  return {
    authMode,
    email,
    password,
    user,
    authLoading,
    authSubmitting,
    authMessage,
    authError,
    setEmail,
    setPassword,
    changeAuthMode,
    handleAuth,
    handleSignOut,
  };
}
