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
}: AuthPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {authLoading ? (
        <p className="text-sm text-slate-500">
          Checking your author session...
        </p>
      ) : user ? (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Author session active
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {user.email}
            </p>
          </div>

          <p className="text-xs text-slate-500">
            Your author workspace is ready.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                Author account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign in to access your guide workspace.
              </p>
            </div>

            <div className="flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onModeChange("signin")}
                disabled={authSubmitting}
                className={`rounded-md px-3 py-2 text-sm font-semibold ${
                  authMode === "signin"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => onModeChange("signup")}
                disabled={authSubmitting}
                className={`rounded-md px-3 py-2 text-sm font-semibold ${
                  authMode === "signup"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                Create account
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="author-email"
                className="mb-2 block text-sm font-semibold"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="author-password"
                className="mb-2 block text-sm font-semibold"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-indigo-500 disabled:bg-slate-50"
              />
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {authError}
            </div>
          )}

          {authMessage && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
            >
              {authMessage}
            </div>
          )}

          <button
            type="button"
            onClick={onSubmit}
            disabled={authSubmitting}
            className="mt-5 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {authSubmitting
              ? "Please wait..."
              : authMode === "signin"
                ? "Sign in"
                : "Create author account"}
          </button>
        </>
      )}

      {!authLoading && user && authError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {authError}
        </p>
      )}

      {!authLoading && user && authMessage && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {authMessage}
        </p>
      )}
    </section>
  );
}
