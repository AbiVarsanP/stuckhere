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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
        Analysis workspace
      </p>

      {loading ? (
        <div className="flex min-h-80 flex-col items-center justify-center text-center">
          <div className="mb-5 h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

          <h2 className="text-lg font-bold">
            Analysing your guide
          </h2>

          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">
            Amazon Nova 2 Lite is examining your instructions for
            potential difficulties.
          </p>
        </div>
      ) : !findings ? (
        <div className="flex min-h-80 flex-col items-center justify-center text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl">
            ⌕
          </div>

          <h2 className="text-lg font-bold">
            Your findings will appear here
          </h2>

          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">
            Add your guide and analyse it to see where beginners might
            struggle.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              Potential difficulties
            </h2>

            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              AI analysis
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            {findings.length} potential issues identified by Nova 2 Lite.
          </p>

          {findings.length === 0 ? (
            <p className="mt-6 text-sm leading-6 text-slate-600">
              No obvious issues were identified by the AI. This does
              not guarantee that real readers will understand the guide.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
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

      <div className="mt-8 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">
        AI-generated predictions from Amazon Nova 2 Lite. These are
        potential difficulties, not validated findings from real readers.
        Actual reader testing is needed to determine whether the
        predictions are correct.
      </div>
    </section>
  );
}
