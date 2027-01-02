"use client";

import { useState } from "react";
import type { SavedGuide } from "@/hooks/useSavedGuides";
import { createReaderLink } from "@/lib/reader-links";
import ReaderResults from "@/components/dashboard/ReaderResults";
import VersionComparison from "@/components/dashboard/VersionComparison";

type ReaderLinkState = {
  url: string;
  expiresAt: string;
  versionNumber: number;
};

type SavedGuidesProps = {
  guides: SavedGuide[];
  loading: boolean;
  error: string;
  openingGuideId: string;
  initialSelectedGuideId?: string;
  onRefresh: () => void;
  onOpen: (guideId: string) => void;
};

type DetailTab = "results" | "comparison";

export default function SavedGuides({
  guides,
  loading,
  error,
  openingGuideId,
  initialSelectedGuideId = "",
  onRefresh,
  onOpen,
}: SavedGuidesProps) {
  const [creatingLinkGuideId, setCreatingLinkGuideId] = useState("");
  const [readerLinks, setReaderLinks] = useState<
    Record<string, ReaderLinkState>
  >({});
  const [linkErrors, setLinkErrors] = useState<Record<string, string>>(
    {},
  );
  const [copiedGuideId, setCopiedGuideId] = useState("");
  const [activeDetail, setActiveDetail] = useState<{
    guideId: string;
    tab: DetailTab;
  } | null>(
    initialSelectedGuideId
      ? { guideId: initialSelectedGuideId, tab: "results" }
      : null,
  );

  function toggleDetailTab(guideId: string, tab: DetailTab) {
    setActiveDetail((current) =>
      current && current.guideId === guideId && current.tab === tab
        ? null
        : { guideId, tab },
    );
  }

  async function handleCreateReaderLink(guideId: string) {
    setCreatingLinkGuideId(guideId);
    setLinkErrors((current) => ({
      ...current,
      [guideId]: "",
    }));
    setCopiedGuideId("");

    try {
      const result = await createReaderLink(guideId);

      setReaderLinks((current) => ({
        ...current,
        [guideId]: result,
      }));
    } catch (err) {
      setLinkErrors((current) => ({
        ...current,
        [guideId]:
          err instanceof Error
            ? err.message
            : "Unable to create the reader link.",
      }));
    } finally {
      setCreatingLinkGuideId("");
    }
  }

  async function handleCopyLink(guideId: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedGuideId(guideId);
    } catch {
      setLinkErrors((current) => ({
        ...current,
        [guideId]:
          "Clipboard access failed. Select and copy the link manually.",
      }));
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              All guides
            </h2>
            {!loading && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-slate-600">
                {guides.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Open a guide to edit, create blind reader links, or inspect version evidence.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            className={`h-3.5 w-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`}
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
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 sm:mx-6"
        >
          <svg
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>Could not load saved guides: {error}</span>
        </div>
      )}

      {loading && guides.length === 0 ? (
        <div className="space-y-3 p-5 sm:p-6" aria-live="polite">
          <p className="text-sm text-slate-500">
            Loading your saved guides...
          </p>
          <div
            aria-hidden="true"
            className="h-24 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
          />
          <div
            aria-hidden="true"
            className="h-24 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
          />
        </div>
      ) : guides.length === 0 && !error ? (
        <div className="m-5 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-12 text-center sm:m-6">
          <span
            aria-hidden="true"
            className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400"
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
          <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
            Analyse a guide while signed in. Your saved guide will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {guides.map((guide) => {
            const readerLink = readerLinks[guide.id];
            const isCreating = creatingLinkGuideId === guide.id;
            const isSelected = activeDetail?.guideId === guide.id;
            const showResults = isSelected && activeDetail.tab === "results";
            const showComparison =
              isSelected && activeDetail.tab === "comparison";

            return (
              <article
                key={guide.id}
                className={`p-5 transition sm:px-6 ${
                  isSelected ? "bg-slate-50/40" : "bg-white hover:bg-slate-50/30"
                }`}
              >
                <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-semibold text-slate-900 sm:text-[15px]">
                        {guide.title}
                      </h3>
                      <span className="inline-flex shrink-0 items-center rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                        Version {guide.active_version}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Created {new Date(guide.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpen(guide.id)}
                      disabled={Boolean(openingGuideId) || isCreating}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      {openingGuideId === guide.id
                        ? "Opening..."
                        : "Open guide"}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCreateReaderLink(guide.id)}
                      disabled={Boolean(creatingLinkGuideId)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/50 px-3 text-xs font-semibold text-teal-800 transition hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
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
                      {isCreating
                        ? "Creating link..."
                        : "Create reader link"}
                    </button>

                    <div
                      aria-hidden="true"
                      className="hidden h-5 w-px bg-slate-200 sm:block"
                    />

                    <button
                      type="button"
                      aria-expanded={showResults}
                      onClick={() => toggleDetailTab(guide.id, "results")}
                      disabled={Boolean(openingGuideId) || isCreating}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        showResults
                          ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {showResults
                        ? "Hide reader results"
                        : "View reader results"}
                    </button>

                    <button
                      type="button"
                      aria-expanded={showComparison}
                      onClick={() => toggleDetailTab(guide.id, "comparison")}
                      disabled={Boolean(openingGuideId) || isCreating}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        showComparison
                          ? "border-violet-700 bg-violet-700 text-white hover:bg-violet-800"
                          : "border-violet-200 bg-violet-50/40 text-violet-700 hover:border-violet-300 hover:bg-violet-50"
                      }`}
                    >
                      {showComparison
                        ? "Hide comparison"
                        : "Compare versions"}
                    </button>
                  </div>
                </div>

                {linkErrors[guide.id] && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                  >
                    <svg
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{linkErrors[guide.id]}</span>
                  </div>
                )}

                {readerLink && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-emerald-950">
                        Reader link created
                      </p>
                      <span className="font-mono text-[11px] text-emerald-800">
                        Version {readerLink.versionNumber} · Expires{" "}
                        {new Date(readerLink.expiresAt).toLocaleString()}
                      </span>
                    </div>

                    <label
                      htmlFor={`reader-link-${guide.id}`}
                      className="mt-3 block text-xs font-semibold text-slate-700"
                    >
                      Share this link with your reader
                    </label>

                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id={`reader-link-${guide.id}`}
                        type="text"
                        readOnly
                        value={readerLink.url}
                        onFocus={(event) => event.currentTarget.select()}
                        className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyLink(guide.id, readerLink.url)
                        }
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white transition hover:bg-emerald-800"
                      >
                        {copiedGuideId === guide.id
                          ? "Copied"
                          : "Copy reader link"}
                      </button>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-emerald-900/80">
                      Anyone with this link can access the original guide
                      and submit responses until it expires. Keep it private.
                      The link is shown only in this browser session.
                    </p>
                  </div>
                )}

                {isSelected && (
                  <div className="mt-4">
                    <div
                      role="tablist"
                      aria-label={`Details for ${guide.title}`}
                      className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={showResults}
                        onClick={() =>
                          setActiveDetail({ guideId: guide.id, tab: "results" })
                        }
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                          showResults
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Reader results
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={showComparison}
                        onClick={() =>
                          setActiveDetail({
                            guideId: guide.id,
                            tab: "comparison",
                          })
                        }
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                          showComparison
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Version comparison
                      </button>
                    </div>

                    {showResults && (
                      <ReaderResults
                        guideId={guide.id}
                        versionNumber={guide.active_version}
                        onImprove={() => onOpen(guide.id)}
                      />
                    )}

                    {showComparison && (
                      <VersionComparison guideId={guide.id} />
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="border-t border-slate-100 px-5 py-3 sm:px-6">
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Your saved guides are private to your author account.
        </p>
      </div>
    </section>
  );
}
