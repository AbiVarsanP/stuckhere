import type { Finding } from "@/lib/analysis";

type FindingCardProps = {
  finding: Finding;
};

export default function FindingCard({ finding }: FindingCardProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="border-l-[3px] border-l-amber-400 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            {finding.type}
          </span>

          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
            Step {finding.step}
          </span>
        </div>

        <p className="mt-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-medium leading-5 text-slate-800">
          {finding.evidence}
        </p>

        <p className="mt-2.5 text-sm leading-6 text-slate-600">
          {finding.explanation}
        </p>

        <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 text-xs leading-5 text-indigo-900">
          <strong className="font-semibold text-indigo-700">
            Suggested improvement:
          </strong>{" "}
          {finding.suggestion}
        </div>
      </div>
    </article>
  );
}
