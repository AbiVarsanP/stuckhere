"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthPanel from "@/components/auth/AuthPanel";
import { useAuthorAuth } from "@/hooks/useAuthorAuth";

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuthorAuth();

  useEffect(() => {
    if (!auth.authLoading && auth.user) {
      router.replace("/");
    }
  }, [auth.authLoading, auth.user, router]);

  return (
    <div className="grid min-h-screen bg-slate-50 text-slate-900 lg:grid-cols-[1.05fr_1fr]">
      {/* Left brand column (desktop) */}
      <aside className="hidden flex-col justify-between bg-slate-950 p-10 text-white lg:flex xl:p-14">
        <div>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight">
              stuck<span className="text-indigo-400">here.</span>
            </span>
          </div>

          <div className="mt-16 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              Technical guide testing
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              Find where readers actually get stuck — before they give up.
            </h1>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Run AI friction checks on your instructions, share blind testing
              links with real readers, and compare results across versions.
            </p>
          </div>

          <ol className="mt-10 max-w-md space-y-4 border-t border-slate-800 pt-8">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-semibold text-indigo-300">
                1
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Predict potential friction
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-400">
                  Flag ambiguous commands, missing prerequisites, and unclear steps.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-semibold text-teal-300">
                2
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Test with blind reader links
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-400">
                  Readers see only your original guide and report Done or Stuck per step.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-xs font-semibold text-violet-300">
                3
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Compare evidence across versions
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-400">
                  See which AI predictions held up and track improvements over time.
                </p>
              </div>
            </li>
          </ol>
        </div>

        <p className="text-xs text-slate-500">
          StuckHere · Better instructions start with real readers
        </p>
      </aside>

      {/* Right auth column */}
      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              stuck<span className="text-indigo-600">here.</span>
            </span>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {auth.authMode === "signin"
                ? "Sign in to Author Studio"
                : "Create your author account"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {auth.authMode === "signin"
                ? "Access your saved guides, reader links, and evidence reports."
                : "Start saving guide versions and testing them with real readers."}
            </p>
          </div>

          <AuthPanel
            authMode={auth.authMode}
            email={auth.email}
            password={auth.password}
            user={auth.user}
            authLoading={auth.authLoading}
            authSubmitting={auth.authSubmitting}
            authMessage={auth.authMessage}
            authError={auth.authError}
            onEmailChange={auth.setEmail}
            onPasswordChange={auth.setPassword}
            onModeChange={auth.changeAuthMode}
            onSubmit={auth.handleAuth}
            standalone
          />

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-500">
            <span>Just want to try a quick check?</span>
            <Link
              href="/editor"
              className="font-semibold text-indigo-600 transition hover:text-indigo-800"
            >
              Open guide editor →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
