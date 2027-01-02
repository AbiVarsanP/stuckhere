"use client";

import { useEffect, useState } from "react";
import {
  loadReaderResults,
  type ReaderResults as ReaderResultsData,
  type StepClassification,
} from "@/lib/reader-results";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type FeedbackInsight = {
  step: number;
  issue: string;
  reason: string;
  evidence: {
    status: "done" | "stuck";
    comment: string;
  }[];
  contrastingEvidence: {
    status: "done" | "stuck";
    comment: string;
  }[];
  suggestedChange: string;
  missingInformation: string[];
};

type ReaderResultsProps = {
  guideId: string;
  versionNumber: number;
  onImprove: () => void;
};

function classificationLabel(
  classification: StepClassification,
): string {
  switch (classification) {
    case "predicted_and_stuck":
      return "Predicted and readers got stuck";
    case "missed_difficulty":
      return "AI missed a difficulty";
    case "false_alarm":
      return "Predicted, reader completed";
    case "no_difficulty":
      return "Not predicted, reader completed";
    case "awaiting_responses":
      return "Awaiting responses";
  }
}

function classificationStyle(
  classification: StepClassification,
): string {
  switch (classification) {
    case "predicted_and_stuck":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "missed_difficulty":
      return "border-rose-200 bg-rose-50 text-rose-800";
    case "false_alarm":
      return "border-violet-200 bg-violet-50 text-violet-800";
    case "no_difficulty":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "awaiting_responses":
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export default function ReaderResults({
  guideId,
  versionNumber,
  onImprove,
}: ReaderResultsProps) {
  const [results, setResults] = useState<ReaderResultsData | null>(
    null,
  );

  const [status, setStatus] = useState<
    "loading" | "success" | "error"
  >("loading");

  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [generatingInsights, setGeneratingInsights] = useState(false);
  const [insightError, setInsightError] = useState("");
  const [aiInsights, setAiInsights] = useState<FeedbackInsight[] | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await loadReaderResults(
          guideId,
          versionNumber,
        );

        if (active) {
          setResults(data);
          setStatus("success");
          setError("");
          setAiInsights(null);
          setInsightError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load reader results.",
          );
          setStatus("error");
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [guideId, versionNumber, reloadKey]);

  async function generateImprovementInsights() {
    if (!results || generatingInsights) {
      return;
    }

    setGeneratingInsights(true);
    setInsightError("");
    setAiInsights(null);

    try {
      const comments = results.steps.flatMap((step) =>
        step.comments.map((comment) => ({
          step: step.step,
          status: comment.status,
          text: comment.text,
        })),
      );

      const findings = results.steps.flatMap((step) =>
        step.findings.map((finding) => ({
          step: finding.step,
          type: finding.type,
          evidence: finding.evidence,
          explanation: finding.explanation,
          suggestion: finding.suggestion,
        })),
      );

      const response = await fetch("/api/feedback-insights", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guide: results.guideContent,
          versionNumber: results.versionNumber,
          comments,
          findings,
        }),
      });

      const data: unknown = await response.json();

      if (
        typeof data !== "object" ||
        data === null ||
        !("success" in data) ||
        data.success !== true ||
        !("insights" in data) ||
        !Array.isArray(data.insights)
      ) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "The AI returned an unexpected response.";

        throw new Error(message);
      }

      setAiInsights(data.insights as FeedbackInsight[]);
    } catch (err) {
      setInsightError(
        err instanceof Error
          ? err.message
          : "Unable to generate improvement suggestions.",
      );
    } finally {
      setGeneratingInsights(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-5">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-600">
            Loading reader results...
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mt-4 grid grid-cols-3 gap-3"
        >
          <div className="h-16 animate-pulse rounded-lg bg-slate-200/60" />
          <div className="h-16 animate-pulse rounded-lg bg-slate-200/60" />
          <div className="h-16 animate-pulse rounded-lg bg-slate-200/60" />
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div
        role="alert"
        className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4"
      >
        <p className="text-sm font-semibold text-rose-900">
          Could not load reader results
        </p>
        <p className="mt-1.5 text-sm text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => {
            setStatus("loading");
            setReloadKey((current) => current + 1);
          }}
          className="mt-3 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100/60"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!results) {
    return null;
  }

  const commentCount = results.steps.reduce(
    (total, step) => total + step.comments.length,
    0,
  );

  const totalClassifiedSteps =
    results.summary.predictedAndStuck +
    results.summary.missedDifficulties +
    results.summary.falseAlarms +
    results.summary.noDifficulties +
    results.summary.awaitingResponses;

  const segmentWidth = (count: number) =>
    totalClassifiedSteps > 0 ? `${(count / totalClassifiedSteps) * 100}%` : "0%";

  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
            Reader evidence
          </p>
          <h4 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
            Version {results.versionNumber} results
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            AI predictions compared with actual reader responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setStatus("loading");
            setReloadKey((current) => current + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300 hover:bg-slate-50"
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5 text-slate-500"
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
          Refresh results
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Readers
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
            {results.totalReaders}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {results.totalReaders === 1 ? "reader" : "readers"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Responses
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
            {results.totalResponses}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            step submissions
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] sm:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Reader links
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
            {results.totalSessions}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            links issued
          </p>
        </div>
      </div>

      {/* Prediction comparison */}
      <div className="mt-6 rounded-xl border border-slate-200/90 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h5 className="text-sm font-semibold text-slate-900">
            AI prediction comparison
          </h5>
          {totalClassifiedSteps > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-slate-400">
              {totalClassifiedSteps} total{" "}
              {totalClassifiedSteps === 1 ? "step" : "steps"}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Counts are guide steps, not percentages or accuracy scores.
          A step is classified using the responses received so far.
        </p>

        {totalClassifiedSteps > 0 && (
          <div
            aria-hidden="true"
            className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full bg-amber-400 transition-all"
              style={{ width: segmentWidth(results.summary.predictedAndStuck) }}
            />
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: segmentWidth(results.summary.missedDifficulties) }}
            />
            <div
              className="h-full bg-violet-400 transition-all"
              style={{ width: segmentWidth(results.summary.falseAlarms) }}
            />
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: segmentWidth(results.summary.noDifficulties) }}
            />
            <div
              className="h-full bg-slate-300 transition-all"
              style={{ width: segmentWidth(results.summary.awaitingResponses) }}
            />
          </div>
        )}

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-3">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
              <p className="text-[11px] font-medium leading-tight text-amber-900">
                Predicted and readers got stuck
              </p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-amber-950">
              {results.summary.predictedAndStuck}
            </p>
          </div>

          <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 p-3">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
              <p className="text-[11px] font-medium leading-tight text-rose-900">
                AI missed a difficulty
              </p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-rose-950">
              {results.summary.missedDifficulties}
            </p>
          </div>

          <div className="rounded-lg border border-violet-200/80 bg-violet-50/70 p-3">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-violet-400" />
              <p className="text-[11px] font-medium leading-tight text-violet-900">
                Predicted, reader completed
              </p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-violet-950">
              {results.summary.falseAlarms}
            </p>
          </div>

          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <p className="text-[11px] font-medium leading-tight text-emerald-900">
                Not predicted, reader completed
              </p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-950">
              {results.summary.noDifficulties}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
              <p className="text-[11px] font-medium leading-tight text-slate-700">
                Awaiting reader responses
              </p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {results.summary.awaitingResponses}
            </p>
          </div>
        </div>
      </div>

      {/* Feedback themes */}
      <div className="mt-6">
        <h5 className="text-sm font-semibold text-slate-900">
          What readers struggled with
        </h5>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Comments are grouped by keywords into possible themes.
          These are suggestions for the author to review, not verified
          explanations of the reader&apos;s problem.
        </p>

        {results.feedbackInsights.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              No reader comments yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
              When readers add comments to their Done or Stuck
              responses, possible feedback themes will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {results.feedbackInsights.map((insight) => (
              <article
                key={insight.theme}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h6 className="text-sm font-semibold text-slate-900">
                      {insight.label}
                    </h6>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Keyword-based theme · Review the examples below
                    </p>
                  </div>

                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-indigo-800">
                    {insight.totalComments}{" "}
                    {insight.totalComments === 1 ? "comment" : "comments"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-800">
                    Stuck: <strong className="tabular-nums">{insight.stuckComments}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                    Done: <strong className="tabular-nums">{insight.doneComments}</strong>
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {insight.examples.map((example, index) => (
                    <div
                      key={`${insight.theme}-${example.step}-${index}`}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          Step {example.step}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            example.status === "stuck"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {example.status === "stuck" ? "Stuck" : "Done"}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                        {example.text}
                      </p>
                    </div>
                  ))}
                </div>

                {insight.totalComments > insight.examples.length && (
                  <p className="mt-2.5 text-[11px] text-slate-500">
                    Showing {insight.examples.length} examples out of{" "}
                    {insight.totalComments} comments in this theme.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Evidence-based improvement */}
      <div className="mt-6 rounded-xl border border-indigo-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(79,70,229,0.05)] sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
              Evidence-based improvement
            </p>
            <h5 className="mt-0.5 text-base font-semibold text-slate-900">
              Generate improvement suggestions
            </h5>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              Ask AI to compare the original guide, existing findings and
              actual reader comments. Suggestions will be tied to specific
              reader evidence.
            </p>
          </div>

          <button
            type="button"
            onClick={generateImprovementInsights}
            disabled={generatingInsights || commentCount === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generatingInsights && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            )}
            {generatingInsights
              ? "Analysing reader evidence..."
              : aiInsights
                ? "Regenerate suggestions"
                : "Generate AI suggestions"}
          </button>
        </div>

        {commentCount === 0 && (
          <p className="mt-3 text-xs text-slate-500">
            At least one reader comment is needed to generate
            evidence-based suggestions.
          </p>
        )}

        {insightError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5"
          >
            <p className="text-sm font-semibold text-rose-900">
              Could not generate suggestions
            </p>
            <p className="mt-1 text-sm text-rose-700">
              {insightError}
            </p>
          </div>
        )}

        {aiInsights !== null && (
          <div className="mt-5 border-t border-slate-200 pt-5">
            <h6 className="text-sm font-semibold text-slate-900">
              AI improvement analysis
            </h6>

            {aiInsights.length === 0 ? (
              <p className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">
                The AI did not identify a sufficiently supported
                improvement from the supplied comments. Review the
                original feedback before deciding what to change.
              </p>
            ) : (
              <div className="mt-3 space-y-4">
                {aiInsights.map((insight, index) => (
                  <article
                    key={`${insight.step}-${index}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-800">
                        Step {insight.step}
                      </span>
                      <h6 className="text-sm font-semibold text-slate-900">
                        {insight.issue}
                      </h6>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {insight.reason}
                    </p>

                    <div className="mt-4 grid gap-3 lg:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          Supporting reader evidence
                        </p>
                        <div className="mt-2 space-y-2">
                          {insight.evidence.map((item, evidenceIndex) => (
                            <div
                              key={evidenceIndex}
                              className="rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  item.status === "stuck"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-emerald-100 text-emerald-800"
                                }`}
                              >
                                {item.status === "stuck" ? "Stuck" : "Done"}
                              </span>
                              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                {item.comment}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {insight.contrastingEvidence.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                            Contrasting reader evidence
                          </p>

                          <p className="mt-1 text-[11px] leading-4 text-slate-500">
                            These readers completed the step without
                            reporting the same difficulty. Their experience
                            provides context but does not invalidate another
                            reader&apos;s difficulty.
                          </p>

                          <div className="mt-2 space-y-2">
                            {insight.contrastingEvidence.map(
                              (item, evidenceIndex) => (
                                <div
                                  key={evidenceIndex}
                                  className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3"
                                >
                                  <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                    Done · No difficulty reported
                                  </span>

                                  <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                    {item.comment}
                                  </p>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/80 p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                        Suggested change
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                        {insight.suggestedChange}
                      </p>
                    </div>

                    {insight.missingInformation.length > 0 && (
                      <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/80 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                          Author input still needed
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-950">
                          {insight.missingInformation.map(
                            (item, missingIndex) => (
                              <li key={missingIndex}>{item}</li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            <p className="mt-3.5 text-xs leading-5 text-slate-500">
              These are AI-generated proposals, not verified fixes.
              Check every suggestion against your actual environment
              and supply any missing technical details yourself.
              Suggestions do not automatically modify this guide.
            </p>

            {aiInsights.length > 0 && (
              <button
                type="button"
                onClick={onImprove}
                className="mt-4 w-full rounded-lg border border-indigo-200 bg-indigo-50/50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50"
              >
                Open original guide in editor
              </button>
            )}
          </div>
        )}
      </div>

      {/* Step-by-step evidence */}
      <div className="mt-6">
        <h5 className="text-sm font-semibold text-slate-900">
          Step-by-step evidence
        </h5>

        <div className="mt-3 space-y-3">
          {results.steps.map((step) => (
            <article
              key={step.step}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      Step {step.step}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${classificationStyle(
                        step.classification,
                      )}`}
                    >
                      {classificationLabel(step.classification)}
                    </span>
                  </div>

                  <div
                    className="
                      mt-2.5 break-words text-sm leading-6 text-slate-700
                      [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-bold [&_h1]:text-slate-900
                      [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900
                      [&_h3]:mb-2 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-slate-900
                      [&_p]:mb-2 [&_p:last-child]:mb-0
                      [&_strong]:font-semibold [&_strong]:text-slate-900
                      [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5
                      [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5
                      [&_li]:mb-1
                      [&_a]:break-all [&_a]:font-medium [&_a]:text-indigo-700 [&_a]:underline [&_a]:decoration-indigo-300 [&_a]:underline-offset-2
                      [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-slate-800 [&_pre]:bg-slate-950 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-5 [&_pre]:text-slate-100
                      [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-indigo-800
                      [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-slate-100
                    "
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {step.text}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 font-medium text-emerald-800">
                  Done: <strong className="tabular-nums">{step.doneCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200/80 bg-rose-50/70 px-2.5 py-1 font-medium text-rose-800">
                  Stuck: <strong className="tabular-nums">{step.stuckCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-600">
                  AI predicted:{" "}
                  <strong className="text-slate-900">
                    {step.predicted ? "Yes" : "No"}
                  </strong>
                </span>
              </div>

              {step.findings.length > 0 && (
                <div className="mt-3.5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                    AI evidence
                  </p>

                  <div className="mt-2 space-y-2">
                    {step.findings.map((finding, index) => (
                      <div
                        key={`${step.step}-${index}`}
                        className="rounded-md border border-indigo-100 bg-white p-3"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-900">
                          {finding.type}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-700">
                          {finding.explanation}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-500">
                          Evidence: {finding.evidence}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step.comments.length > 0 && (
                <div className="mt-3.5 border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Reader comments
                  </p>

                  <div className="mt-2 space-y-2">
                    {step.comments.map((comment, index) => (
                      <div
                        key={`${step.step}-comment-${index}`}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            comment.status === "stuck"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          Marked {comment.status}
                        </span>
                        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                          {comment.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step.doneCount > 0 && step.stuckCount > 0 && (
                <p className="mt-3 rounded-lg bg-amber-50/70 px-3 py-2 text-xs leading-5 text-amber-900">
                  Readers had different experiences with this step.
                  Some completed it, while others got stuck.
                </p>
              )}
            </article>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
        <p className="text-xs leading-5 text-slate-500">
          This is observational feedback, not a statistical accuracy
          measurement. Theme grouping uses simple keyword rules and
          may misclassify comments. Reader counts may be small, and
          different readers may have different experience levels.
          Review the original comments before changing the guide.
        </p>
      </div>
    </section>
  );
}
