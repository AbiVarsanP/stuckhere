import type { AuthMode, AuthorUser } from "@/hooks/useAuthorAuth";

type AuthPanelProps = {
  authMode: AuthMode;
  email: string;
  password: string;
  user: AuthorUser | null;
  authLoading: boolean;
  authSubmitting: boolean;
  authMessage: string;
  authError: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: () => void;
  standalone?: boolean;
};

export default function AuthPanel({
  authMode,
  email,
  password,
  user,
  authLoading,
  authSubmitting,
  authMessage,
  authError,
  onEmailChange,
  onPasswordChange,
  onModeChange,
  onSubmit,
  standalone = false,
}: AuthPanelProps) {
  const userInitial = user?.email?.charAt(0)?.toUpperCase() || "A";

  return (
    <section
      aria-label="Author authentication"
      className={`rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
        user && !authLoading ? "px-5 py-4" : "p-6"
      }`}
    >
      {authLoading ? (
        <div className="flex items-center gap-3 py-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-500">
            Checking your author session...
          </p>
        </div>
      ) : user ? (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-sm font-bold text-indigo-700"
            >
              {userInitial}
            </span>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                />
                Author session active
              </span>
              <p className="truncate text-sm font-medium text-slate-800">
                {user.email}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Redirecting to your workspace...
          </p>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <div
            role="group"
            aria-label="Account mode"
            className="grid grid-cols-2 rounded-lg border border-slate-200/80 bg-slate-100 p-1"
          >
            <button
              type="button"
              aria-pressed={authMode === "signin"}
              onClick={() => onModeChange("signin")}
              disabled={authSubmitting}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                authMode === "signin"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign in
            </button>

            <button
              type="button"
              aria-pressed={authMode === "signup"}
              onClick={() => onModeChange("signup")}
              disabled={authSubmitting}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                authMode === "signup"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Create account
            </button>
          </div>

          <div
            className={`mt-5 grid gap-4 ${
              standalone ? "grid-cols-1" : "sm:grid-cols-2"
            }`}
          >
            <div>
              <label
                htmlFor="author-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email address
              </label>
              <input
                id="author-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                disabled={authSubmitting}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="author-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="author-password"
                type="password"
                autoComplete={
                  authMode === "signin"
                    ? "current-password"
                    : "new-password"
                }
                value={password}
                onChange={(event) => onPasswordChange(event.target.value)}
                disabled={authSubmitting}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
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
              <span>{authError}</span>
            </div>
          )}

          {authMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
            >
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
              <span>{authMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authSubmitting}
            className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authSubmitting && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            )}
            {authSubmitting
              ? "Please wait..."
              : authMode === "signin"
                ? "Sign in"
                : "Create author account"}
          </button>
        </form>
      )}

      {!authLoading && user && authError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {authError}
        </div>
      )}

      {!authLoading && user && authMessage && (
        <div
          role="status"
          className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
        >
          {authMessage}
        </div>
      )}
    </section>
  );
}
