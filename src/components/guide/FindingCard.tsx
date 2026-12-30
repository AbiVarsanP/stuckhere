import type { Finding } from "@/lib/analysis";

type FindingCardProps = {
  finding: Finding;
};

export default function FindingCard({ finding }: FindingCardProps) {
  return (
    <article className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
      <div className="flex justify-between gap-2">
        <span className="text-xs font-bold uppercase text-amber-700">
          {finding.type}
        </span>

        <span className="text-xs text-slate-500">
          Step {finding.step}
        </span>
      </div>

      <p className="mt-3 text-sm font-semibold">
        {finding.evidence}
      </p>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        {finding.explanation}
      </p>

      <p className="mt-3 text-sm text-indigo-700">
        <strong>Suggested improvement:</strong>{" "}
        {finding.suggestion}
      </p>
    </article>
  );
}
