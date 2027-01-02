"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { useAuthorAuth } from "@/hooks/useAuthorAuth";
import { useSavedGuides } from "@/hooks/useSavedGuides";

export default function DashboardPage() {
  const router = useRouter();
  const auth = useAuthorAuth(() => {
    router.replace("/login");
  });
  const savedGuides = useSavedGuides(Boolean(auth.user));

  useEffect(() => {
    if (!auth.authLoading && !auth.user) {
      router.replace("/login");
    }
  }, [auth.authLoading, auth.user, router]);

  if (auth.authLoading || !auth.user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-600">
            Loading your workspace...
          </p>
        </div>
      </main>
    );
  }

  const totalGuides = savedGuides.guides.length;
  const totalVersions = savedGuides.guides.reduce(
    (sum, guide) => sum + guide.active_version,
    0,
  );
  const highestVersion =
    totalGuides > 0
      ? Math.max(...savedGuides.guides.map((guide) => guide.active_version))
      : 0;
  const recentGuides = savedGuides.guides.slice(0, 5);

  return (
    <AppShell
      title="Overview"
      subtitle="Your technical guide testing workspace"
      user={auth.user}
      authSubmitting={auth.authSubmitting}
      onSignOut={() => void auth.handleSignOut()}
      headerAction={
        <Link
          href="/editor"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New guide
        </Link>
      }
    >
      {/* Compact welcome bar */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Welcome back
          </h2>
          <p className="mt-0.5 truncate text-sm text-slate-500">
            Signed in as{" "}
            <span className="font-medium text-slate-700">
              {auth.user.email}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/guides"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            View saved guides
          </Link>
          <Link
            href="/editor"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Create &amp; analyse guide
          </Link>
        </div>
      </section>

      {/* Summary metrics (derived strictly from real saved guides data) */}
      <section
        aria-label="Workspace summary"
        className="mt-6 grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">Saved guides</p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
            {savedGuides.loading && totalGuides === 0 ? "—" : totalGuides}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Guides stored in your account
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Versions tracked
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
            {savedGuides.loading && totalGuides === 0 ? "—" : totalVersions}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Cumulative immutable guide versions
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Highest version
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
            {savedGuides.loading && totalGuides === 0
              ? "—"
              : highestVersion > 0
                ? `v${highestVersion}`
                : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Most iterated guide in your workspace
          </p>
        </div>
      </section>

      {/* Main balanced grid */}
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.65fr_1fr]">
        {/* Recently saved guides */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Recently saved guides
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Open a guide in the editor or manage reader links and results.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void savedGuides.refresh()}
                disabled={savedGuides.loading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${savedGuides.loading ? "animate-spin" : ""}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                  <path d="M16 16h5v5" />
                </svg>
                Refresh
              </button>

              {totalGuides > 0 && (
                <Link
                  href="/guides"
                  className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
                >
                  View all →
                </Link>
              )}
            </div>
          </div>

          {savedGuides.error && (
            <div
              role="alert"
              className="m-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              Could not load saved guides: {savedGuides.error}
            </div>
          )}

          {savedGuides.loading && totalGuides === 0 ? (
            <div className="space-y-3 p-5" aria-live="polite">
              <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : recentGuides.length === 0 && !savedGuides.error ? (
            <div className="px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <p className="text-sm font-semibold text-slate-800">
                No saved guides yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                Create and analyse your first technical guide to track AI
                predictions and gather blind reader feedback.
              </p>
              <Link
                href="/editor"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Create your first guide
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentGuides.map((guide) => (
                <li
                  key={guide.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {guide.title}
                      </p>
                      <span className="inline-flex shrink-0 items-center rounded-md border border-indigo-200/80 bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                        v{guide.active_version}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Created {new Date(guide.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/editor?guide=${encodeURIComponent(guide.id)}`}
                      className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      Open
                    </Link>
                    <Link
                      href={`/guides?selected=${encodeURIComponent(guide.id)}`}
                      className="inline-flex h-8 items-center rounded-md border border-indigo-200 bg-indigo-50/60 px-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      Manage
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right column: Quick actions & workflow guide */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-sm font-semibold text-slate-900">
              Quick actions
            </h2>
            <div className="mt-3 space-y-2.5">
              <Link
                href="/editor"
                className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    Analyse a technical guide
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Paste instructions and inspect AI friction findings.
                  </p>
                </div>
              </Link>

              <Link
                href="/guides"
                className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-teal-200 hover:bg-teal-50/30"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    Reader links &amp; evidence
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Create blind testing links, review feedback, and compare versions.
                  </p>
                </div>
              </Link>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-sm font-semibold text-slate-900">
              How StuckHere works
            </h2>
            <ol className="mt-3 space-y-3 text-xs leading-5 text-slate-600">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-50 font-mono text-[11px] font-semibold text-indigo-700">
                  1
                </span>
                <span>
                  <strong className="font-semibold text-slate-800">
                    Predict gaps:
                  </strong>{" "}
                  Amazon Nova 2 Lite reviews your instructions for potential stumbling blocks.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-teal-50 font-mono text-[11px] font-semibold text-teal-700">
                  2
                </span>
                <span>
                  <strong className="font-semibold text-slate-800">
                    Test blind:
                  </strong>{" "}
                  Share a private link so readers test only the original guide without seeing AI hints.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-violet-50 font-mono text-[11px] font-semibold text-violet-700">
                  3
                </span>
                <span>
                  <strong className="font-semibold text-slate-800">
                    Iterate &amp; compare:
                  </strong>{" "}
                  Save immutable versions and compare real reader evidence side by side.
                </span>
              </li>
            </ol>
          </section>
        </div>
      </div>

      {auth.authError && (
        <p role="alert" className="mt-4 text-sm text-rose-600">
          {auth.authError}
        </p>
      )}
    </AppShell>
  );
}
