"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import SavedGuides from "@/components/dashboard/SavedGuides";
import { useAuthorAuth } from "@/hooks/useAuthorAuth";
import { useSavedGuides } from "@/hooks/useSavedGuides";

function GuidesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedGuideId = searchParams.get("selected") ?? "";

  const [openingGuideId, setOpeningGuideId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const auth = useAuthorAuth(() => {
    router.replace("/login");
  });

  const savedGuides = useSavedGuides(Boolean(auth.user));

  useEffect(() => {
    if (!auth.authLoading && !auth.user) {
      router.replace("/login");
    }
  }, [auth.authLoading, auth.user, router]);

  useEffect(() => {
    return () => {
      setOpeningGuideId("");
    };
  }, []);

  useEffect(() => {
    if (!openingGuideId) {
      return;
    }

    const timer = window.setTimeout(() => {
      setOpeningGuideId("");
    }, 8000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [openingGuideId]);

  function handleOpenGuide(guideId: string) {
    setOpeningGuideId(guideId);
    try {
      router.push(`/editor?guide=${encodeURIComponent(guideId)}`);
    } catch {
      setOpeningGuideId("");
    }
  }

  if (auth.authLoading || !auth.user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-600">
            Loading saved guides...
          </p>
        </div>
      </main>
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredGuides = normalizedQuery
    ? savedGuides.guides.filter((guide) =>
        guide.title.toLowerCase().includes(normalizedQuery),
      )
    : savedGuides.guides;

  return (
    <AppShell
      title="Saved guides"
      subtitle="Manage blind reader links, review feedback, and compare versions"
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
      {savedGuides.guides.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter guides by title..."
              aria-label="Filter guides by title"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100"
            />
          </div>

          <p className="text-xs text-slate-500">
            Showing{" "}
            <span className="font-mono font-semibold tabular-nums text-slate-700">
              {filteredGuides.length}
            </span>{" "}
            of{" "}
            <span className="font-mono font-semibold tabular-nums text-slate-700">
              {savedGuides.guides.length}
            </span>{" "}
            {savedGuides.guides.length === 1 ? "guide" : "guides"}
          </p>
        </div>
      )}

      {normalizedQuery && filteredGuides.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No guides match &ldquo;{searchQuery.trim()}&rdquo;
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try a different title or clear the search filter.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="mt-4 inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <SavedGuides
          key={selectedGuideId || "all"}
          guides={filteredGuides}
          loading={savedGuides.loading}
          error={savedGuides.error}
          openingGuideId={openingGuideId}
          initialSelectedGuideId={selectedGuideId}
          onRefresh={() => void savedGuides.refresh()}
          onOpen={handleOpenGuide}
        />
      )}
    </AppShell>
  );
}

export default function GuidesPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading saved guides...
            </p>
          </div>
        </main>
      }
    >
      <GuidesPageContent />
    </Suspense>
  );
}
