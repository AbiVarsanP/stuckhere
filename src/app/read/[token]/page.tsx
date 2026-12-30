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
    <div className="mt-3 space-y-3 break-words text-sm leading-7 text-slate-700">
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
              className="break-all font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900"
            >
              {children}
            </a>
          ),

          pre: ({ children }) => (
            <pre className="my-3 overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-4 text-xs leading-6 text-slate-100">
              {children}
            </pre>
          ),

          code: ({ className, children }) => (
            <code
              className={
                className
                  ? "font-mono text-xs"
                  : "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-indigo-800"
              }
            >
              {children}
            </code>
          ),

          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1 pl-6">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-1 pl-6">
              {children}
            </ol>
          ),

          li: ({ children }) => <li className="pl-1">{children}</li>,

          h1: ({ children }) => (
            <h1 className="mb-3 mt-5 text-xl font-bold text-slate-900">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 text-lg font-bold text-slate-900">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 font-bold text-slate-900">
              {children}
            </h3>
          ),

          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-indigo-200 pl-4 italic text-slate-600">
              {children}
            </blockquote>
          ),

          hr: () => <hr className="my-4 border-slate-200" />,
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

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
            StuckHere · Reader testing
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Follow the guide. Tell us where you get stuck.
          </h1>

          <p className="mt-3 leading-7 text-slate-600">
            Work through the original instructions below. Mark each
            step Done or Stuck based on your actual experience.
            Your honest feedback helps improve the guide.
          </p>
        </header>

        {loading && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Loading the original guide...
            </p>
          </section>
        )}

        {!loading && pageError && (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6"
          >
            <h2 className="text-lg font-bold text-red-700">
              Unable to open this reader link
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              {pageError}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Ask the guide author for a valid, active reader link.
            </p>
          </section>
        )}

        {!loading && guide && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Original guide · Version {guide.version_number}
                </span>

                <span className="text-xs text-slate-500">
                  {completedCount} of {steps.length} responses saved
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                {guide.guide_title}
              </h2>

              <div className="mt-6 space-y-4">
                {steps.map((step) => {
                  const response = responses[step.number] ?? {
                    status: "",
                    comment: "",
                    saved: false,
                  };

                  const isSaving = savingStep === step.number;

                  return (
                    <article
                      key={step.number}
                      className="rounded-xl border border-slate-200 p-4 sm:p-5"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                          {step.number}
                        </span>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold leading-6 text-slate-900">
                            Step {step.number}
                          </h3>

                          <GuideMarkdown content={step.text} />
                        </div>
                      </div>

                      <div className="mt-5">
                        <p className="text-sm font-semibold text-slate-700">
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
                            className={`rounded-lg border px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                              response.status === "done"
                                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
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
                            className={`rounded-lg border px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                              response.status === "stuck"
                                ? "border-amber-600 bg-amber-50 text-amber-900"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            Stuck
                          </button>
                        </div>
                      </div>

                      <div className="mt-4">
                        <label
                          htmlFor={`comment-${step.number}`}
                          className="text-sm font-semibold text-slate-700"
                        >
                          Tell the author about your experience
                          <span className="ml-1 font-normal text-slate-400">
                            (Optional)
                          </span>
                        </label>

                        {!response.status && (
                          <p className="mt-2 text-sm text-slate-500">
                            Select Done or Stuck first. You can then share what
                            happened during this step.
                          </p>
                        )}

                        {response.status === "done" && (
                          <div className="mt-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                            <p className="text-sm font-semibold text-emerald-900">
                              You completed this step!
                            </p>
                            <p className="mt-1 text-xs leading-5 text-emerald-800">
                              What worked well? Was anything confusing, missing,
                              or different from what the guide described?
                            </p>
                          </div>
                        )}

                        {response.status === "stuck" && (
                          <div className="mt-2 rounded-lg border border-amber-100 bg-amber-50 p-3">
                            <p className="text-sm font-semibold text-amber-900">
                              You experienced difficulty with this step.
                            </p>
                            <p className="mt-1 text-xs leading-5 text-amber-800">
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
                          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
                        />

                        <p className="mt-1 text-right text-xs text-slate-400">
                          {response.comment.length}/1000
                        </p>
                      </div>


                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void submitResponse(step.number)
                          }
                          disabled={
                            !response.status || savingStep !== null
                          }
                          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isSaving
                            ? "Saving..."
                            : response.saved
                              ? "Update response"
                              : "Save response"}
                        </button>

                        {response.saved && (
                          <span className="text-xs font-semibold text-emerald-700">
                            <span aria-hidden="true">✓ </span>
                            Response saved
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <h2 className="font-semibold text-indigo-950">
                Thank you for testing this guide
              </h2>

              <p className="mt-2 text-sm leading-6 text-indigo-900">
                Your responses help the author understand which
                instructions work and where readers need more help.
                Please report what actually happened, even if a step
                worked differently than expected.
              </p>

              <p className="mt-3 text-xs leading-5 text-indigo-800">
                Your responses are submitted privately. You will not
                see the author&apos;s AI predictions or other readers&apos;
                feedback.
              </p>
            </section>

            {saveMessage && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 text-sm font-medium text-slate-600"
              >
                {saveMessage}
              </p>
            )}
          </>
        )}

        <footer className="mt-10 text-center text-xs text-slate-400">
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
        <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 text-slate-900">
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Loading reader page...
            </p>
          </div>
        </main>
      }
    >
      <ReaderContent />
    </Suspense>
  );
}