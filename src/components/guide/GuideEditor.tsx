type GuideEditorProps = {
  title: string;
  guide: string;
  loading: boolean;
  error: string;
  saveStatus: string;
  editingSavedGuide: boolean;
  onTitleChange: (value: string) => void;
  onGuideChange: (value: string) => void;
  onLoadSample: () => void;
  onAnalyse: () => void;
};

export default function GuideEditor({
  title,
  guide,
  loading,
  error,
  saveStatus,
  editingSavedGuide,
  onTitleChange,
  onGuideChange,
  onLoadSample,
  onAnalyse,
}: GuideEditorProps) {
  const charPercent = Math.min(100, (guide.length / 12000) * 100);
  const nearLimit = guide.length >= 10000;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Your technical guide
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                editingSavedGuide
                  ? "border-violet-200 bg-violet-50 text-violet-700"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {editingSavedGuide ? "Editing saved guide" : "Draft"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {editingSavedGuide
              ? "Analysing will save your changes as a new immutable version."
              : "Paste a technical guide with numbered steps to test for potential friction."}
          </p>
        </div>

        <button
          type="button"
          onClick={onLoadSample}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100/70 disabled:cursor-not-allowed disabled:opacity-50"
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
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          Load sample guide
        </button>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="guide-title"
            className="text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Guide title
          </label>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {title.length}/150
          </span>
        </div>

        <input
          id="guide-title"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          disabled={loading}
          maxLength={150}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500"
          placeholder="Enter your guide title"
        />
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="guide-content"
            className="text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Instructions
          </label>
          <span className="text-[11px] font-medium text-slate-400">
            Markdown supported
          </span>
        </div>

        <textarea
          id="guide-content"
          value={guide}
          onChange={(event) => onGuideChange(event.target.value)}
          disabled={loading}
          maxLength={12000}
          placeholder="Paste your technical instructions here..."
          className="min-h-[26rem] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/40 px-4 py-3.5 font-mono text-[13px] leading-6 text-slate-800 outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Number each instruction for clearer analysis.
          </span>

          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-slate-200/80 sm:block"
            >
              <div
                className={`h-full rounded-full transition-all ${
                  nearLimit ? "bg-amber-500" : "bg-indigo-500"
                }`}
                style={{ width: `${charPercent}%` }}
              />
            </div>
            <span
              className={`font-mono text-xs tabular-nums ${
                nearLimit ? "font-semibold text-amber-700" : "text-slate-500"
              }`}
            >
              {guide.length.toLocaleString()}/12,000
            </span>
          </div>
        </div>
      </div>

      <details className="group mt-5 overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/70">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/70">
          <span className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              className="h-4 w-4 text-indigo-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
            Formatting guide — commands, code and links
          </span>
          <svg
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </summary>

        <div className="border-t border-slate-200/80 bg-white px-4 py-4 text-xs leading-5 text-slate-600">
          <p className="mb-3">
            Use Markdown to preserve the formatting of your instructions.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-slate-800">
                Commands and code blocks
              </p>
              <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100">
                {"```powershell\npython --version\n```"}
              </pre>
            </div>

            <div>
              <p className="font-semibold text-slate-800">Python code</p>
              <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100">
                {'```python\nprint("Hello")\n```'}
              </pre>
            </div>

            <div>
              <p className="font-semibold text-slate-800">Clickable links</p>
              <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100">
                {"[Python downloads](https://www.python.org/downloads/)"}
              </pre>
            </div>

            <div>
              <p className="font-semibold text-slate-800">Inline commands</p>
              <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100">
                {"Run `python --version` in PowerShell."}
              </pre>
            </div>
          </div>

          <p className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-indigo-900">
            Tip: Put opening and closing triple backticks on separate lines.
            Specify <code className="font-mono font-semibold">powershell</code>,{" "}
            <code className="font-mono font-semibold">bash</code> or{" "}
            <code className="font-mono font-semibold">python</code> after the
            opening backticks when appropriate.
          </p>
        </div>
      </details>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
        >
          <svg
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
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
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onAnalyse}
        disabled={loading}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        ) : (
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        )}
        {loading
          ? "Analysing with AI..."
          : editingSavedGuide
            ? "Analyse and save as new version"
            : "Analyse my guide"}
      </button>

      {saveStatus && (
        <div
          role="status"
          className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${
            saveStatus.startsWith("Saved successfully")
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <svg
            aria-hidden="true"
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              saveStatus.startsWith("Saved successfully")
                ? "text-emerald-600"
                : "text-amber-600"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {saveStatus.startsWith("Saved successfully") ? (
              <>
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </>
            )}
          </svg>
          <span className="break-words">{saveStatus}</span>
        </div>
      )}
    </section>
  );
}
