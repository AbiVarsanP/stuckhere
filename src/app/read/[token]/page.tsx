"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  extractGuideSteps,
  type GuideStep,
} from "@/lib/analysis";
import { backend } from "@/lib/backend";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ReaderGuide = {
  session_id: string;
  guide_title: string;
  version_number: number;
  content: string;
};

type ResponseStatus = "done" | "stuck";

type StepResponse = {
  status: ResponseStatus | "";
  comment: string;
  saved: boolean;
};

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function sha256(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);

  return toHex(new Uint8Array(digest));
}

function getRespondentToken(sessionKey: string): string {
  const storageKey = `stuckhere-respondent-${sessionKey}`;

  try {
    const existing = sessionStorage.getItem(storageKey);

    if (existing) {
      return existing;
    }
  } catch {
    // Continue with an in-memory token if session storage is unavailable.
  }

  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = toHex(bytes);

  try {
    sessionStorage.setItem(storageKey, token);
  } catch {
    // The token remains available for this page session.
  }

  return token;
}

function GuideMarkdown({ content }: { content: string }) {
  return (
    <div className="mt-2.5 space-y-3 break-words text-[15px] leading-7 text-stone-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p className="mb-3 last:mb-0">{children}</p>
          ),

          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-medium text-teal-700 underline decoration-teal-300 underline-offset-2 transition hover:text-teal-900"
            >
              {children}
            </a>
          ),

          pre: ({ children }) => (
            <pre className="my-3.5 overflow-x-auto rounded-xl border border-stone-800 bg-stone-950 p-4 font-mono text-xs leading-6 text-stone-100">
              {children}
            </pre>
          ),

          code: ({ className, children }) => (
            <code
              className={
                className
                  ? "font-mono text-xs"
                  : "rounded-md border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-mono text-[13px] text-teal-900"
              }
            >
              {children}
            </code>
          ),

          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1.5 pl-6">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-1.5 pl-6">
              {children}
            </ol>
          ),

          li: ({ children }) => <li className="pl-1">{children}</li>,

          h1: ({ children }) => (
            <h1 className="mb-3 mt-5 text-xl font-bold tracking-tight text-stone-900">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 text-lg font-bold tracking-tight text-stone-900">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 font-semibold text-stone-900">
              {children}
            </h3>
          ),

          blockquote: ({ children }) => (
            <blockquote className="rounded-r-lg border-l-4 border-teal-300 bg-teal-50/50 py-2 pl-4 pr-3 italic text-stone-600">
              {children}
            </blockquote>
          ),

          hr: () => <hr className="my-5 border-stone-200" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function ReaderContent() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [guide, setGuide] = useState<ReaderGuide | null>(null);
  const [steps, setSteps] = useState<GuideStep[]>([]);
  const [responses, setResponses] = useState<
    Record<number, StepResponse>
  >({});
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [savingStep, setSavingStep] = useState<number | null>(null);
  const [saveMessage, setSaveMessage] = useState("");

  const requestId = useRef(0);
  const respondentToken = useRef("");

  useEffect(() => {
    let active = true;
    const currentRequest = ++requestId.current;

    async function loadGuide() {
      setLoading(true);
      setPageError("");
      setGuide(null);
      setSteps([]);

      try {
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
          throw new Error("This reader link is invalid.");
        }

        const tokenHash = await sha256(token);

        const { data, error } = await backend().rpc(
          "get_reader_guide",
          {
            p_token_hash: tokenHash,
          },
        );

        if (error) {
          throw new Error(error.message);
        }

        const rows = (data ?? []) as ReaderGuide[];
        const result = rows[0];

        if (!result) {
          throw new Error(
            "This reader link is invalid, expired, or has been revoked.",
          );
        }

        const extractedSteps = extractGuideSteps(result.content);

        if (extractedSteps.length === 0) {
          throw new Error(
            "This guide does not contain any readable instruction steps.",
          );
        }

        if (active && currentRequest === requestId.current) {
          setGuide(result);
          setSteps(extractedSteps);

          respondentToken.current = getRespondentToken(tokenHash);

          setResponses(
            Object.fromEntries(
              extractedSteps.map((step) => [
                step.number,
                {
                  status: "",
                  comment: "",
                  saved: false,
                },
              ]),
            ),
          );
        }
      } catch (err) {
        if (active && currentRequest === requestId.current) {
          setPageError(
            err instanceof Error
              ? err.message
              : "Unable to load this guide.",
          );
        }
      } finally {
        if (active && currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }

    void loadGuide();

    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [token]);

  function updateResponse(
    stepNumber: number,
    changes: Partial<StepResponse>,
  ) {
    setResponses((current) => {
      const previous = current[stepNumber] ?? {
        status: "",
        comment: "",
        saved: false,
      };

      return {
        ...current,
        [stepNumber]: {
          ...previous,
          ...changes,
          saved: false,
        },
      };
    });

    setSaveMessage("");
  }

  async function submitResponse(stepNumber: number) {
    if (savingStep !== null) {
      return;
    }

    const current = responses[stepNumber];

    if (!current?.status) {
      setSaveMessage("Choose Done or Stuck before submitting.");
      return;
    }

    setSavingStep(stepNumber);
    setSaveMessage("");

    try {
      if (!respondentToken.current) {
        const tokenHash = await sha256(token);
        respondentToken.current = getRespondentToken(tokenHash);
      }

      const respondentHash = await sha256(
        respondentToken.current,
      );

      const tokenHash = await sha256(token);

      const { error } = await backend().rpc(
        "submit_reader_response",
        {
          p_token_hash: tokenHash,
          p_respondent_token_hash: respondentHash,
          p_step_number: stepNumber,
          p_status: current.status,
          p_comment: current.comment.trim() || null,
        },
      );

      if (error) {
        throw new Error(error.message);
      }

      setResponses((existing) => ({
        ...existing,
        [stepNumber]: {
          ...existing[stepNumber],
          saved: true,
        },
      }));

      setSaveMessage(`Step ${stepNumber} response saved.`);
    } catch (err) {
      setSaveMessage(
        err instanceof Error
          ? `Could not save your response: ${err.message}`
          : "Could not save your response.",
      );
    } finally {
      setSavingStep(null);
    }
  }

  const completedCount = Object.values(responses).filter(
    (response) => response.saved,
  ).length;

  const progressPercent =
    steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      {/* Minimal distinct Reader top bar */}
      <div className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900">
              stuck<span className="text-teal-700">here.</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800">
            <svg
              aria-hidden="true"
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Reader testing
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            StuckHere · Reader testing
          </p>

          <h1 className="mt-2.5 text-3xl font-bold leading-tight tracking-tight text-stone-900 sm:text-4xl">
            Follow the guide. Tell us where you get stuck.
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
            Work through the original instructions below. Mark each
            step Done or Stuck based on your actual experience.
            Your honest feedback helps improve the guide.
          </p>
        </header>

        {loading && (
          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_1px_3px_rgba(28,25,23,0.04)]">
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-stone-200 border-t-teal-700" />
              <p className="text-sm font-medium text-stone-600">
                Loading the original guide...
              </p>
            </div>
            <div
              aria-hidden="true"
              className="mt-5 space-y-3"
            >
              <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
              <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
            </div>
          </section>
        )}

        {!loading && pageError && (
          <section
            role="alert"
            className="rounded-2xl border border-rose-200 bg-white p-6 shadow-[0_1px_3px_rgba(28,25,23,0.04)]"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"
              >
                <svg
                  className="h-5 w-5"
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
              </span>

              <div>
                <h2 className="text-lg font-semibold text-rose-800">
                  Unable to open this reader link
                </h2>

                <p className="mt-1.5 text-sm leading-6 text-stone-600">
                  {pageError}
                </p>

                <p className="mt-3 text-xs text-stone-500">
                  Ask the guide author for a valid, active reader link.
                </p>
              </div>
            </div>
          </section>
        )}

        {!loading && guide && (
          <>
            {/* Guide header & progress summary card */}
            <section className="mb-6 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(28,25,23,0.04)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center rounded-full border border-teal-200/80 bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800">
                  Original guide · Version {guide.version_number}
                </span>

                <span className="font-mono text-xs font-medium tabular-nums text-stone-500">
                  {completedCount} of {steps.length} responses saved
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-bold tracking-tight text-stone-900">
                {guide.guide_title}
              </h2>

              <div className="mt-4">
                <div
                  aria-hidden="true"
                  className="h-2 w-full overflow-hidden rounded-full bg-stone-100"
                >
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-500">
                  <span>Progress through this guide</span>
                  <span className="font-mono tabular-nums font-medium text-teal-800">
                    {progressPercent}%
                  </span>
                </div>
              </div>
            </section>

            {/* Step-by-step instructions */}
            <div className="space-y-5">
              {steps.map((step) => {
                const response = responses[step.number] ?? {
                  status: "",
                  comment: "",
                  saved: false,
                };

                const isSaving = savingStep === step.number;

                const cardBorder = response.saved
                  ? response.status === "done"
                    ? "border-emerald-200 shadow-[0_1px_4px_rgba(16,185,129,0.08)]"
                    : "border-amber-200 shadow-[0_1px_4px_rgba(245,158,11,0.08)]"
                  : "border-stone-200/90 shadow-[0_1px_3px_rgba(28,25,23,0.04)]";

                return (
                  <article
                    key={step.number}
                    className={`rounded-2xl border bg-white p-5 transition sm:p-6 ${cardBorder}`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm font-bold ${
                          response.saved && response.status === "done"
                            ? "bg-emerald-100 text-emerald-800"
                            : response.saved && response.status === "stuck"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {step.number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold leading-6 text-stone-900">
                            Step {step.number}
                          </h3>

                          {response.saved && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                response.status === "done"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-amber-50 text-amber-900"
                              }`}
                            >
                              <span aria-hidden="true">✓</span>
                              Saved
                            </span>
                          )}
                        </div>

                        <GuideMarkdown content={step.text} />
                      </div>
                    </div>

                    <div className="mt-6 border-t border-stone-100 pt-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                        What happened when you tried this step?
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          aria-pressed={response.status === "done"}
                          onClick={() =>
                            updateResponse(step.number, {
                              status: "done",
                            })
                          }
                          disabled={isSaving || savingStep !== null}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                            response.status === "done"
                              ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs ring-1 ring-emerald-600/20"
                              : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
                          }`}
                        >
                          <svg
                            aria-hidden="true"
                            className={`h-4 w-4 ${
                              response.status === "done"
                                ? "text-emerald-600"
                                : "text-stone-400"
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          Done
                        </button>

                        <button
                          type="button"
                          aria-pressed={response.status === "stuck"}
                          onClick={() =>
                            updateResponse(step.number, {
                              status: "stuck",
                            })
                          }
                          disabled={isSaving || savingStep !== null}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                            response.status === "stuck"
                              ? "border-amber-600 bg-amber-50 text-amber-950 shadow-xs ring-1 ring-amber-600/20"
                              : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
                          }`}
                        >
                          <svg
                            aria-hidden="true"
                            className={`h-4 w-4 ${
                              response.status === "stuck"
                                ? "text-amber-600"
                                : "text-stone-400"
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" />
                            <line x1="12" y1="17" x2="12.01" y2="17" />
                          </svg>
                          Stuck
                        </button>
                      </div>
                    </div>

                    <div className="mt-5">
                      <label
                        htmlFor={`comment-${step.number}`}
                        className="text-sm font-semibold text-stone-800"
                      >
                        Tell the author about your experience
                        <span className="ml-1.5 text-xs font-normal text-stone-400">
                          (Optional)
                        </span>
                      </label>

                      {!response.status && (
                        <p className="mt-1.5 text-xs leading-5 text-stone-500">
                          Select Done or Stuck first. You can then share what
                          happened during this step.
                        </p>
                      )}

                      {response.status === "done" && (
                        <div className="mt-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3">
                          <p className="text-xs font-semibold text-emerald-900">
                            You completed this step!
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-emerald-800">
                            What worked well? Was anything confusing, missing,
                            or different from what the guide described?
                          </p>
                        </div>
                      )}

                      {response.status === "stuck" && (
                        <div className="mt-2.5 rounded-xl border border-amber-200/70 bg-amber-50/70 p-3">
                          <p className="text-xs font-semibold text-amber-950">
                            You experienced difficulty with this step.
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-amber-900">
                            Where did you get stuck? What did you expect to
                            happen, and what happened instead? Include any
                            error message if possible.
                          </p>
                        </div>
                      )}

                      <textarea
                        id={`comment-${step.number}`}
                        value={response.comment}
                        onChange={(event) =>
                          updateResponse(step.number, {
                            comment: event.target.value.slice(0, 1000),
                          })
                        }
                        maxLength={1000}
                        rows={3}
                        placeholder={
                          response.status === "stuck"
                            ? "Example: The command returned an error saying..."
                            : response.status === "done"
                              ? "Example: The instructions worked, but I was unsure..."
                              : "Share your experience after selecting Done or Stuck..."
                        }
                        disabled={isSaving || savingStep !== null}
                        className="mt-2.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-3 text-sm leading-6 text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-teal-600 focus:bg-white focus:ring-3 focus:ring-teal-100 disabled:bg-stone-100 disabled:text-stone-500"
                      />

                      <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-stone-400">
                        {response.comment.length}/1000
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          void submitResponse(step.number)
                        }
                        disabled={
                          !response.status || savingStep !== null
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSaving && (
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                          />
                        )}
                        {isSaving
                          ? "Saving..."
                          : response.saved
                            ? "Update response"
                            : "Save response"}
                      </button>

                      {response.saved && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <span aria-hidden="true">✓</span>
                          Response saved
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {saveMessage && (
              <div
                role="status"
                aria-live="polite"
                className="mt-5 flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-3 text-sm font-medium text-stone-700 shadow-[0_1px_3px_rgba(28,25,23,0.04)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-teal-600"
                />
                <span>{saveMessage}</span>
              </div>
            )}

            <section className="mt-6 rounded-2xl border border-teal-200/80 bg-teal-50/70 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-xs"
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
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                </span>

                <div>
                  <h2 className="text-sm font-semibold text-teal-950">
                    Thank you for testing this guide
                  </h2>

                  <p className="mt-1.5 text-sm leading-6 text-teal-900">
                    Your responses help the author understand which
                    instructions work and where readers need more help.
                    Please report what actually happened, even if a step
                    worked differently than expected.
                  </p>

                  <p className="mt-2.5 text-xs leading-5 text-teal-800/90">
                    Your responses are submitted privately. You will not
                    see the author&apos;s AI predictions or other readers&apos;
                    feedback.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        <footer className="mt-10 border-t border-stone-200/70 pt-6 text-center text-xs text-stone-400">
          StuckHere · Better instructions start with real readers
        </footer>
      </div>
    </main>
  );
}

export default function ReaderPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-stone-50 px-4 py-10 text-stone-900 sm:px-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_1px_3px_rgba(28,25,23,0.04)]">
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-stone-200 border-t-teal-700" />
              <p className="text-sm font-medium text-stone-600">
                Loading reader page...
              </p>
            </div>
          </div>
        </main>
      }
    >
      <ReaderContent />
    </Suspense>
  );
}
