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
      return "border-red-200 bg-red-50 text-red-800";
    case "predicted_completed":
      return "border-violet-200 bg-violet-50 text-violet-800";
    case "not_predicted_completed":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "awaiting_responses":
      return "border-slate-200 bg-slate-50 text-slate-600";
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
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-lg font-bold text-slate-900">
          Version {version.versionNumber}
        </h4>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {version.totalReaders} readers
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Responses</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {version.totalResponses}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Steps</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {version.steps.length}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
          <p className="text-xs text-emerald-700">Done responses</p>
          <p className="mt-1 text-xl font-bold text-emerald-900">
            {version.doneResponses}
          </p>
        </div>

        <div className="rounded-lg border border-red-100 bg-red-50 p-3">
          <p className="text-xs text-red-700">Stuck responses</p>
          <p className="mt-1 text-xl font-bold text-red-900">
            {version.stuckResponses}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <h5 className="text-sm font-semibold text-slate-900">
          AI vs reader evidence
        </h5>

        <div className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">
              Predicted and stuck
            </span>
            <strong>{version.summary.predictedAndStuck}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-slate-600">
              AI missed difficulty
            </span>
            <strong>{version.summary.missedDifficulties}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-slate-600">
              Predicted, reader completed
            </span>
            <strong>{version.summary.predictedCompleted}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-slate-600">
              Not predicted, reader completed
            </span>
            <strong>{version.summary.notPredictedCompleted}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-slate-600">
              Awaiting responses
            </span>
            <strong>{version.summary.awaitingResponses}</strong>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <h5 className="text-sm font-semibold text-slate-900">
          Step-level results
        </h5>

        <div className="mt-3 space-y-3">
          {version.steps.map((step) => (
            <div
              key={step.step}
              className="rounded-lg border border-slate-100 p-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Step {step.step}
              </p>

              <p className="mt-1 text-sm font-medium text-slate-800">
                {step.text}
              </p>

              <span
                className={`mt-2 inline-block rounded-full border px-2.5 py-1 text-xs font-semibold ${classificationStyle(
                  step.classification,
                )}`}
              >
                {classificationLabel(step.classification)}
              </span>

              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                <span>
                  Done: <strong>{step.doneCount}</strong>
                </span>
                <span>
                  Stuck: <strong>{step.stuckCount}</strong>
                </span>
                <span>
                  AI predicted:{" "}
                  <strong>{step.predicted ? "Yes" : "No"}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <h5 className="text-sm font-semibold text-slate-900">
          Test Version {version.versionNumber}
        </h5>

        <p className="mt-1 text-sm leading-6 text-slate-600">
          Create a private reader link for this exact version. Readers
          will see this version&apos;s original guide, not the AI findings.
        </p>

        <button
          type="button"
          onClick={onCreateLink}
          disabled={creatingLink}
          className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {creatingLink
            ? "Creating link..."
            : `Create reader link for Version ${version.versionNumber}`}
        </button>

        {linkError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {linkError}
          </p>
        )}

        {readerLink && (
          <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
            <p className="text-sm font-semibold text-indigo-900">
              Version {readerLink.versionNumber} reader link created
            </p>

            <p className="mt-1 text-xs text-indigo-800">
              Expires:{" "}
              {new Date(readerLink.expiresAt).toLocaleString()}
            </p>

            <input
              type="text"
              readOnly
              value={readerLink.url}
              aria-label={`Reader link for Version ${readerLink.versionNumber}`}
              onFocus={(event) => event.currentTarget.select()}
              className="mt-3 w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-slate-700"
            />

            <button
              type="button"
              onClick={onCopyLink}
              className="mt-2 rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              {copied ? "Copied" : "Copy reader link"}
            </button>

            <p className="mt-2 text-xs leading-5 text-indigo-800">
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
    <section className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Guide improvement
          </p>

          <h4 className="mt-1 text-lg font-bold text-slate-900">
            Version comparison
          </h4>

          <p className="mt-1 text-sm text-slate-600">
            See how reader experiences differ across saved versions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          disabled={loading}
          className="rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh comparison"}
        </button>
      </div>

      {loading && (
        <p className="mt-5 text-sm text-slate-600">
          Loading version history and reader evidence...
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!loading && !error && versions.length === 1 && (
        <div className="mt-5">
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

          <p className="mt-3 text-sm text-slate-600">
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

          <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
            <h5 className="font-semibold text-slate-900">
              How to interpret this comparison
            </h5>

            <p className="mt-2 text-sm leading-6 text-slate-600">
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