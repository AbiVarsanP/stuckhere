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
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-bold">Your technical guide</h2>

        <button
          type="button"
          onClick={onLoadSample}
          disabled={loading}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
        >
          Load sample guide
        </button>
      </div>

      <label
        htmlFor="guide-title"
        className="mb-2 block text-sm font-semibold"
      >
        Guide title
      </label>

      <input
        id="guide-title"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        disabled={loading}
        maxLength={150}
        className="mb-5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 disabled:bg-slate-50"
        placeholder="Enter your guide title"
      />

      <label
        htmlFor="guide-content"
        className="mb-2 block text-sm font-semibold"
      >
        Instructions
      </label>

      <textarea
        id="guide-content"
        value={guide}
        onChange={(event) => onGuideChange(event.target.value)}
        disabled={loading}
        maxLength={12000}
        placeholder="Paste your technical instructions here..."
        className="min-h-72 w-full resize-y rounded-xl border border-slate-200 px-4 py-4 font-mono text-sm leading-7 outline-none focus:border-indigo-500 disabled:bg-slate-50"
      />

      <div className="mt-2 flex justify-between text-xs text-slate-400">
        <span>Number each instruction for clearer analysis.</span>
        <span>{guide.length}/12,000</span>
      </div>

      <details className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-indigo-900">
          Formatting guide — commands, code and links
        </summary>

        <div className="mt-3 space-y-3 text-xs leading-6 text-indigo-950">
          <p>Use Markdown to preserve the formatting of your instructions.</p>

          <div>
            <p className="font-semibold">Commands and code blocks</p>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 text-slate-100">
              {"```powershell\npython --version\n```"}
            </pre>
          </div>

          <div>
            <p className="font-semibold">Python code</p>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 text-slate-100">
              {'```python\nprint("Hello")\n```'}
            </pre>
          </div>

          <div>
            <p className="font-semibold">Clickable links</p>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 text-slate-100">
              {"[Python downloads](https://www.python.org/downloads/)"}
            </pre>
          </div>

          <div>
            <p className="font-semibold">Inline commands</p>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-3 text-slate-100">
              {"Run `python --version` in PowerShell."}
            </pre>
          </div>

          <p className="text-indigo-800">
            Tip: Put opening and closing triple backticks on separate lines.
            Specify powershell, bash or python after the opening backticks
            when appropriate.
          </p>
        </div>
      </details>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={onAnalyse}
        disabled={loading}
        className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-4 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading
          ? "Analysing with AI..."
          : editingSavedGuide
            ? "Analyse and save as new version"
            : "Analyse my guide"}
      </button>

      {saveStatus && (
        <div
          role="status"
          className={`mt-4 rounded-xl border p-3 text-sm ${
            saveStatus.startsWith("Saved successfully")
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {saveStatus}
        </div>
      )}
    </section>
  );
}