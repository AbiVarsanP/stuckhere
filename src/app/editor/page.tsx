"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Finding } from "@/lib/analysis";
import { saveGuideAnalysis } from "@/lib/persistence";
import { loadSavedGuide, saveGuideVersion } from "@/lib/saved-guides";
import AnalysisResults from "@/components/guide/AnalysisResults";
import GuideEditor from "@/components/guide/GuideEditor";
import AppShell from "@/components/layout/AppShell";
import { useAuthorAuth } from "@/hooks/useAuthorAuth";
import { useSavedGuides } from "@/hooks/useSavedGuides";

const sampleGuide = `Deploy a Python application on AWS

1. Open your terminal.
2. Install the dependencies.
3. Configure AWS credentials.
4. Deploy your application.
5. Check whether the application is working.`;

function EditorWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedGuideId = searchParams.get("guide");

  const [title, setTitle] = useState("Deploy a Python application on AWS");
  const [guide, setGuide] = useState("");
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSavedGuide, setLoadingSavedGuide] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [mobileTab, setMobileTab] = useState<"editor" | "findings">("editor");

  // Tracks whether the editor is working on an existing saved guide.
  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [editingVersion, setEditingVersion] = useState<number | null>(null);

  const loadedParamRef = useRef<string | null>(null);

  const auth = useAuthorAuth(() => {
    setFindings(null);
    setSaveStatus("");
    setEditingGuideId(null);
    setEditingVersion(null);
    loadedParamRef.current = null;
    router.replace("/login");
  });

  const savedGuides = useSavedGuides(Boolean(auth.user));

  // Automatically load a saved guide when arriving via /editor?guide=<id>.
  useEffect(() => {
    if (auth.authLoading) {
      return;
    }

    if (!requestedGuideId) {
      loadedParamRef.current = null;
      return;
    }

    if (!auth.user) {
      return;
    }

    if (loadedParamRef.current === requestedGuideId) {
      return;
    }

    let active = true;

    async function loadFromQuery() {
      setLoadingSavedGuide(true);
      setError("");
      setSaveStatus("");
      setFindings(null);

      try {
        const savedGuide = await loadSavedGuide(requestedGuideId!);

        if (!active) {
          return;
        }

        loadedParamRef.current = requestedGuideId;
        setTitle(savedGuide.title);
        setGuide(savedGuide.content);
        setFindings(savedGuide.hasAnalysis ? savedGuide.findings : null);
        setEditingGuideId(requestedGuideId);
        setEditingVersion(savedGuide.versionNumber);
        setSaveStatus(
          savedGuide.hasAnalysis
            ? `Loaded version ${savedGuide.versionNumber} and its saved analysis.`
            : `Loaded version ${savedGuide.versionNumber}. No saved analysis was found for this version.`,
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to open this saved guide.",
          );
        }
      } finally {
        if (active) {
          setLoadingSavedGuide(false);
        }
      }
    }

    void loadFromQuery();

    return () => {
      active = false;
      setLoadingSavedGuide(false);
    };
  }, [auth.authLoading, auth.user, requestedGuideId]);

  async function analyse() {
    setError("");
    setFindings(null);
    setSaveStatus("");

    if (!guide.trim()) {
      setError("Paste your technical guide before analysing.");
      return;
    }

    if (guide.length > 12000) {
      setError("Your guide is too long. Keep it under 12,000 characters.");
      return;
    }

    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Enter a title for your guide before analysing.");
      return;
    }

    if (cleanTitle.length > 150) {
      setError("Guide title must be 150 characters or fewer.");
      return;
    }

    setLoading(true);
    setMobileTab("findings");

    try {
      const response = await fetch("/api/analyse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: cleanTitle,
          guide,
        }),
      });

      const data: {
        success?: boolean;
        findings?: Finding[];
        model?: string;
        error?: string;
      } = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to analyse your guide.");
      }

      if (!Array.isArray(data.findings)) {
        throw new Error("The AI returned an unexpected response.");
      }

      setFindings(data.findings);

      if (auth.user) {
        try {
          const modelId = data.model || "unknown";

          if (editingGuideId && editingVersion !== null) {
            // Existing guide: create the next immutable version.
            const newVersion = await saveGuideVersion({
              guideId: editingGuideId,
              expectedActiveVersion: editingVersion,
              content: guide,
              findings: data.findings,
              modelId,
            });

            setEditingVersion(newVersion);

            setSaveStatus(
              `Saved successfully as Version ${newVersion}. Previous versions remain unchanged.`,
            );
          } else {
            // New guide: create its initial Version 1.
            const guideId = await saveGuideAnalysis({
              title: cleanTitle,
              guide,
              findings: data.findings,
              modelId,
            });

            setEditingGuideId(guideId);
            setEditingVersion(1);
            loadedParamRef.current = guideId;

            setSaveStatus(
              `Saved successfully as Version 1. Guide ID: ${guideId}`,
            );
          }

          await savedGuides.refresh();
        } catch (saveError) {
          setSaveStatus(
            saveError instanceof Error
              ? `Analysis completed, but saving failed: ${saveError.message}`
              : "Analysis completed, but saving failed.",
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while analysing your guide.",
      );
      setMobileTab("editor");
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setTitle("Deploy a Python application on AWS");
    setGuide(sampleGuide);
    setFindings(null);
    setError("");
    setSaveStatus("");

    // A sample is a new editing session, not an edit of the opened guide.
    setEditingGuideId(null);
    setEditingVersion(null);
    loadedParamRef.current = null;
    if (requestedGuideId) {
      router.replace("/editor");
    }
  }

  function startNewDraft() {
    setTitle("");
    setGuide("");
    setFindings(null);
    setError("");
    setSaveStatus("");
    setEditingGuideId(null);
    setEditingVersion(null);
    loadedParamRef.current = null;
    setMobileTab("editor");
    if (requestedGuideId) {
      router.replace("/editor");
    }
  }

  const pageTitle = editingGuideId
    ? title.trim() || "Editing guide"
    : "Guide editor";

  const pageSubtitle = editingGuideId && editingVersion !== null
    ? `Saved guide · Version ${editingVersion}`
    : "Write or paste technical instructions and inspect AI findings";

  return (
    <AppShell
      title={pageTitle}
      subtitle={pageSubtitle}
      user={auth.user}
      authSubmitting={auth.authSubmitting}
      onSignOut={() => void auth.handleSignOut()}
      headerAction={
        <div className="flex items-center gap-2">
          {editingGuideId && (
            <Link
              href={`/guides?selected=${encodeURIComponent(editingGuideId)}`}
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              Reader results
            </Link>
          )}
          <button
            type="button"
            onClick={startNewDraft}
            disabled={loading || loadingSavedGuide}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            New draft
          </button>
        </div>
      }
    >
      {/* Subtle guest notice when using editor without signing in */}
      {!auth.authLoading && !auth.user && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
          <span>
            You can analyse a guide right now. Sign in to save versions, create
            blind reader links, and compare feedback.
          </span>
          <Link
            href="/login"
            className="shrink-0 font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900"
          >
            Sign in →
          </Link>
        </div>
      )}

      {requestedGuideId && !auth.authLoading && !auth.user && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Sign in to open saved guides from your account.{" "}
          <Link href="/login" className="font-semibold underline">
            Go to sign in
          </Link>
        </div>
      )}

      {loadingSavedGuide && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-600">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          Loading saved guide and analysis...
        </div>
      )}

      {/* Tablet/mobile pane switcher */}
      <div
        role="tablist"
        aria-label="Editor workspace view"
        className="mb-4 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "editor"}
          onClick={() => setMobileTab("editor")}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            mobileTab === "editor"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Guide editor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "findings"}
          onClick={() => setMobileTab("findings")}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            mobileTab === "findings"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          AI findings
          {findings ? ` (${findings.length})` : ""}
        </button>
      </div>

      {/* Balanced full-width two-pane layout on desktop */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)] xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
        <div className={mobileTab === "editor" ? "block" : "hidden lg:block"}>
          <GuideEditor
            title={title}
            guide={guide}
            loading={loading || loadingSavedGuide}
            error={error}
            saveStatus={saveStatus}
            editingSavedGuide={editingGuideId !== null}
            onTitleChange={(value) => {
              setTitle(value);
              setSaveStatus("");
            }}
            onGuideChange={(value) => {
              setGuide(value);
              setFindings(null);
              setError("");
              setSaveStatus("");
            }}
            onLoadSample={loadSample}
            onAnalyse={() => void analyse()}
          />
        </div>

        <div
          className={`lg:sticky lg:top-22 ${
            mobileTab === "findings" ? "block" : "hidden lg:block"
          }`}
        >
          <AnalysisResults findings={findings} loading={loading} />
        </div>
      </div>
    </AppShell>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            <p className="text-sm font-medium text-slate-600">
              Loading guide editor...
            </p>
          </div>
        </main>
      }
    >
      <EditorWorkspaceContent />
    </Suspense>
  );
}
