type HeaderProps = {
  isAuthenticated: boolean;
  authSubmitting: boolean;
  onSignOut: () => void;
};

export default function Header({
  isAuthenticated,
  authSubmitting,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="text-xl font-bold tracking-tight">
          stuck<span className="text-indigo-600">here.</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 sm:inline">
            GUIDE TESTING
          </span>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authSubmitting}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {authSubmitting ? "Please wait..." : "Sign out"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
