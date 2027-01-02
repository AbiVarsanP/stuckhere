import type { Finding } from "@/lib/analysis";
import FindingCard from "@/components/guide/FindingCard";

type AnalysisResultsProps = {
  findings: Finding[] | null;
  loading: boolean;
};

export default function AnalysisResults({
  findings,
  loading,
}: AnalysisResultsProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
          Analysis workspace
        </p>
        <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
          Nova 2 Lite
        </span>
      </div>

      {loading ? (
        <div className="py-10">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
            </div>

            <h2 className="text-base font-semibold text-slate-900">
              Analysing your guide
            </h2>

            <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500">
              Amazon Nova 2 Lite is examining your instructions for
              potential difficulties.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="mt-6 space-y-3"
          >
            <div className="h-24 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
            <div className="h-20 animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
          </div>
        </div>
      ) : !findings ? (
        <div className="flex min-h-80 flex-col items-center justify-center py-8 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/80 text-indigo-600">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>

          <h2 className="text-base font-semibold text-slate-900">
            Your findings will appear here
          </h2>

          <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
            Add your guide and analyse it to see where beginners might
            struggle.
          </p>

          <ul className="mt-6 w-full max-w-xs space-y-2 text-left text-xs text-slate-500">
            <li className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              Flags ambiguous or missing steps
            </li>
            <li className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              Suggests concrete improvements
            </li>
            <li className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              Compares against real reader feedback
            </li>
          </ul>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Potential difficulties
            </h2>

            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-800">
              {findings.length} {findings.length === 1 ? "issue" : "issues"}
            </span>
          </div>

          <p className="mt-1.5 text-sm text-slate-500">
            {findings.length} potential issues identified by Nova 2 Lite.
          </p>

          {findings.length === 0 ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-2.5">
                <svg
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <p className="text-sm leading-6 text-emerald-900">
                  No obvious issues were identified by the AI. This does
                  not guarantee that real readers will understand the guide.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-3 lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto lg:pr-1">
              {findings.map((finding, index) => (
                <FindingCard
                  key={`${finding.step}-${finding.type}-${index}`}
                  finding={finding}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200/70 bg-slate-50 p-3.5 text-xs leading-5 text-slate-500">
        <svg
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p>
          AI-generated predictions from Amazon Nova 2 Lite. These are
          potential difficulties, not validated findings from real readers.
          Actual reader testing is needed to determine whether the
          predictions are correct.
        </p>
      </div>
    </section>
  );
}
