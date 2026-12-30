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
  onRefresh: () => void;
  onOpen: (guideId: string) => void;
};

export default function SavedGuides({
  guides,
  loading,
  error,
  openingGuideId,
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
  const [resultsGuideId, setResultsGuideId] = useState("");
  const [comparisonGuideId, setComparisonGuideId] = useState("");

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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Author workspace
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Your saved guides
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Guides and analysis sessions saved to your account.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          Could not load saved guides: {error}
        </div>
      )}

      {loading && guides.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">
          Loading your saved guides...
        </p>
      ) : guides.length === 0 && !error ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-6 text-center">
          <p className="font-semibold text-slate-700">
            No saved guides yet
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Analyse a guide while signed in. Your saved guide will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {guides.map((guide) => {
            const readerLink = readerLinks[guide.id];
            const isCreating = creatingLinkGuideId === guide.id;
            const showResults = resultsGuideId === guide.id;
            const showComparison = comparisonGuideId === guide.id;

            return (
              <article
                key={guide.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-slate-900">
                      {guide.title}
                    </h3>
                    <p className="mt-2 text-xs text-slate-500">
                      Created{" "}
                      {new Date(guide.created_at).toLocaleString()}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Version {guide.active_version}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(guide.id)}
                    disabled={Boolean(openingGuideId) || isCreating}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {openingGuideId === guide.id
                      ? "Opening..."
                      : "Open guide"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCreateReaderLink(guide.id)}
                    disabled={Boolean(creatingLinkGuideId)}
                    className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCreating
                      ? "Creating link..."
                      : "Create reader link"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setResultsGuideId(showResults ? "" : guide.id)
                    }
                    disabled={Boolean(openingGuideId) || isCreating}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showResults
                      ? "Hide reader results"
                      : "View reader results"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setComparisonGuideId(
                        showComparison ? "" : guide.id,
                      )
                    }
                    disabled={Boolean(openingGuideId) || isCreating}
                    className="rounded-lg border border-violet-200 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showComparison
                      ? "Hide comparison"
                      : "Compare versions"}
                  </button>
                </div>

                {linkErrors[guide.id] && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {linkErrors[guide.id]}
                  </div>
                )}

                {readerLink && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="font-semibold text-emerald-900">
                      Reader link created
                    </p>

                    <p className="mt-1 text-xs text-emerald-800">
                      Version {readerLink.versionNumber} · Expires{" "}
                      {new Date(readerLink.expiresAt).toLocaleString()}
                    </p>

                    <label
                      htmlFor={`reader-link-${guide.id}`}
                      className="mt-3 block text-xs font-semibold text-slate-700"
                    >
                      Share this link with your reader
                    </label>

                    <input
                      id={`reader-link-${guide.id}`}
                      type="text"
                      readOnly
                      value={readerLink.url}
                      onFocus={(event) => event.currentTarget.select()}
                      className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-700"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyLink(guide.id, readerLink.url)
                      }
                      className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                    >
                      {copiedGuideId === guide.id
                        ? "Copied"
                        : "Copy reader link"}
                    </button>

                    <p className="mt-3 text-xs text-emerald-800">
                      Anyone with this link can access the original guide
                      and submit responses until it expires. Keep it private.
                      The link is shown only in this browser session.
                    </p>
                  </div>
                )}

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
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-xs text-slate-400">
        Your saved guides are private to your author account.
      </p>
    </section>
  );
}