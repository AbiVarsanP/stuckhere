"use client";

import { useEffect, useState } from "react";
import {
  createReaderLinkForVersion,
  type CreatedReaderLink,
} from "@/lib/reader-links";
import {
  loadVersionComparison,
  type VersionSnapshot,
  type VersionStepResult,
} from "@/lib/version-comparison";

type VersionComparisonProps = {
  guideId: string;
};

function classificationLabel(
  classification: VersionStepResult["classification"],
): string {
  switch (classification) {
    case "predicted_and_stuck":
      return "Predicted and stuck";
    case "missed_difficulty":
      return "AI missed difficulty";
    case "predicted_completed":
      return "Predicted, reader completed";
    case "not_predicted_completed":
      return "Not predicted, reader completed";
    case "awaiting_responses":
      return "Awaiting responses";
  }
}

function classificationStyle(
  classification: VersionStepResult["classification"],
): string {
  switch (classification) {
    case "predicted_and_stuck":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "missed_difficulty":
      return "border-rose-200 bg-rose-50 text-rose-800";
    case "predicted_completed":
      return "border-violet-200 bg-violet-50 text-violet-800";
    case "not_predicted_completed":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "awaiting_responses":
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

function VersionCard({
  version,
  creatingLink,
  readerLink,
  linkError,
  copied,
  onCreateLink,
  onCopyLink,
}: {
  version: VersionSnapshot;
  creatingLink: boolean;
  readerLink?: CreatedReaderLink;
  linkError?: string;
  copied: boolean;
  onCreateLink: () => void;
  onCopyLink: () => void;
}) {
  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <h4 className="text-base font-semibold tracking-tight text-slate-900">
          Version {version.versionNumber}
        </h4>

        <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-indigo-700">
          {version.totalReaders} {version.totalReaders === 1 ? "reader" : "readers"}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border border-slate-200/70 bg-slate-50/70 p-3">
          <p className="text-[11px] font-medium text-slate-500">Responses</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {version.totalResponses}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/70 bg-slate-50/70 p-3">
          <p className="text-[11px] font-medium text-slate-500">Steps</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {version.steps.length}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/70 p-3">
          <p className="text-[11px] font-medium text-emerald-800">
            Done responses
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-950">
            {version.doneResponses}
          </p>
        </div>

        <div className="rounded-lg border border-rose-200/70 bg-rose-50/70 p-3">
          <p className="text-[11px] font-medium text-rose-800">
            Stuck responses
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-950">
            {version.stuckResponses}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
          AI vs reader evidence
        </h5>

        <dl className="mt-2.5 divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/40 text-xs">
          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <dt className="flex items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-400" />
              Predicted and stuck
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">
              {version.summary.predictedAndStuck}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <dt className="flex items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-500" />
              AI missed difficulty
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">
              {version.summary.missedDifficulties}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <dt className="flex items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-violet-400" />
              Predicted, reader completed
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">
              {version.summary.predictedCompleted}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <dt className="flex items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
              Not predicted, reader completed
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">
              {version.summary.notPredictedCompleted}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2">
            <dt className="flex items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-slate-400" />
              Awaiting responses
            </dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900">
              {version.summary.awaitingResponses}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Step-level results
        </h5>

        <div className="mt-2.5 space-y-2.5">
          {version.steps.map((step) => (
            <div
              key={step.step}
              className="rounded-lg border border-slate-200/80 bg-white p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Step {step.step}
                </span>

                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${classificationStyle(
                    step.classification,
                  )}`}
                >
                  {classificationLabel(step.classification)}
                </span>
              </div>

              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-5 text-slate-800">
                {step.text}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-slate-500">
                <span className="font-medium text-emerald-700">
                  Done: <strong className="tabular-nums">{step.doneCount}</strong>
                </span>
                <span className="font-medium text-rose-700">
                  Stuck: <strong className="tabular-nums">{step.stuckCount}</strong>
                </span>
                <span>
                  AI predicted:{" "}
                  <strong className="text-slate-700">
                    {step.predicted ? "Yes" : "No"}
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <h5 className="text-xs font-semibold text-slate-900">
          Test Version {version.versionNumber}
        </h5>

        <p className="mt-1 text-xs leading-5 text-slate-600">
          Create a private reader link for this exact version. Readers
          will see this version&apos;s original guide, not the AI findings.
        </p>

        <button
          type="button"
          onClick={onCreateLink}
          disabled={creatingLink}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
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
          {creatingLink
            ? "Creating link..."
            : `Create reader link for Version ${version.versionNumber}`}
        </button>

        {linkError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700"
          >
            {linkError}
          </p>
        )}

        {readerLink && (
          <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3">
            <p className="text-xs font-semibold text-indigo-950">
              Version {readerLink.versionNumber} reader link created
            </p>

            <p className="mt-0.5 font-mono text-[11px] text-indigo-800">
              Expires: {new Date(readerLink.expiresAt).toLocaleString()}
            </p>

            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={readerLink.url}
                aria-label={`Reader link for Version ${readerLink.versionNumber}`}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700"
              />

              <button
                type="button"
                onClick={onCopyLink}
                className="shrink-0 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                {copied ? "Copied" : "Copy reader link"}
              </button>
            </div>

            <p className="mt-2 text-[11px] leading-4 text-indigo-900/80">
              Treat this URL as private. Anyone with the link can
              access the reader guide until it expires or is revoked.
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

export default function VersionComparison({
  guideId,
}: VersionComparisonProps) {
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [creatingVersion, setCreatingVersion] = useState<number | null>(
    null,
  );
  const [readerLinks, setReaderLinks] = useState<
    Record<number, CreatedReaderLink>
  >({});
  const [linkErrors, setLinkErrors] = useState<Record<number, string>>(
    {},
  );
  const [copiedVersion, setCopiedVersion] = useState<number | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const data = await loadVersionComparison(guideId);

        if (active) {
          setVersions(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to compare guide versions.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [guideId, reloadKey]);

  async function handleCreateReaderLink(versionNumber: number) {
    setCreatingVersion(versionNumber);

    setLinkErrors((current) => ({
      ...current,
      [versionNumber]: "",
    }));

    setCopiedVersion(null);

    try {
      const link = await createReaderLinkForVersion(
        guideId,
        versionNumber,
      );

      setReaderLinks((current) => ({
        ...current,
        [versionNumber]: link,
      }));
    } catch (err) {
      setLinkErrors((current) => ({
        ...current,
        [versionNumber]:
          err instanceof Error
            ? err.message
            : "Unable to create this reader link.",
      }));
    } finally {
      setCreatingVersion(null);
    }
  }

  async function handleCopyReaderLink(versionNumber: number) {
    const link = readerLinks[versionNumber];

    if (!link) {
      return;
    }

    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedVersion(versionNumber);
    } catch {
      setLinkErrors((current) => ({
        ...current,
        [versionNumber]:
          "Automatic copying failed. Select the link and copy it manually.",
      }));
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-violet-200/90 bg-violet-50/30 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-200/60 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700">
            Guide improvement
          </p>

          <h4 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
            Version comparison
          </h4>

          <p className="mt-0.5 text-xs text-slate-600">
            See how reader experiences differ across saved versions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-violet-300 hover:bg-violet-50 disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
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
          {loading ? "Loading..." : "Refresh comparison"}
        </button>
      </div>

      {loading && (
        <div className="mt-5">
          <p className="text-sm text-slate-600">
            Loading version history and reader evidence...
          </p>
          <div
            aria-hidden="true"
            className="mt-4 grid gap-4 lg:grid-cols-2"
          >
            <div className="h-52 animate-pulse rounded-xl bg-white/80" />
            <div className="h-52 animate-pulse rounded-xl bg-white/80" />
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {!loading && !error && versions.length === 1 && (
        <div className="mt-5 space-y-4">
          <VersionCard
            version={versions[0]}
            creatingLink={creatingVersion === versions[0].versionNumber}
            readerLink={readerLinks[versions[0].versionNumber]}
            linkError={linkErrors[versions[0].versionNumber]}
            copied={copiedVersion === versions[0].versionNumber}
            onCreateLink={() =>
              void handleCreateReaderLink(versions[0].versionNumber)
            }
            onCopyLink={() =>
              void handleCopyReaderLink(versions[0].versionNumber)
            }
          />

          <p className="rounded-lg border border-dashed border-violet-200 bg-white/80 px-4 py-3 text-sm text-slate-600">
            Create a revised version after reviewing reader feedback.
            Then return here to compare the versions.
          </p>
        </div>
      )}

      {!loading && !error && versions.length > 1 && (
        <>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {versions.map((version) => (
              <VersionCard
                key={version.versionNumber}
                version={version}
                creatingLink={
                  creatingVersion === version.versionNumber
                }
                readerLink={readerLinks[version.versionNumber]}
                linkError={linkErrors[version.versionNumber]}
                copied={copiedVersion === version.versionNumber}
                onCreateLink={() =>
                  void handleCreateReaderLink(version.versionNumber)
                }
                onCopyLink={() =>
                  void handleCopyReaderLink(version.versionNumber)
                }
              />
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
            <h5 className="text-sm font-semibold text-slate-900">
              How to interpret this comparison
            </h5>

            <p className="mt-1.5 text-xs leading-5 text-slate-600">
              Compare the Done and Stuck responses and the AI
              classifications for each version. A lower Stuck count
              can be encouraging, but it does not prove the newer
              guide is better if different readers tested each version.
              Reader experience, sample size, guide changes and
              testing conditions all matter.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
