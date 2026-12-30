"use client";

import { useState } from "react";
import type { Finding } from "@/lib/analysis";
import { saveGuideAnalysis } from "@/lib/persistence";
import {
  loadSavedGuide,
  saveGuideVersion,
} from "@/lib/saved-guides";
import AnalysisResults from "@/components/guide/AnalysisResults";
import GuideEditor from "@/components/guide/GuideEditor";
import Header from "@/components/layout/Header";
import AuthPanel from "@/components/auth/AuthPanel";
import SavedGuides from "@/components/dashboard/SavedGuides";
import { useAuthorAuth } from "@/hooks/useAuthorAuth";
import { useSavedGuides } from "@/hooks/useSavedGuides";

const sampleGuide = `Deploy a Python application on AWS

1. Open your terminal.
2. Install the dependencies.
3. Configure AWS credentials.
4. Deploy your application.
5. Check whether the application is working.`;

export default function Home() {
  const [title, setTitle] = useState(
    "Deploy a Python application on AWS",
  );
  const [guide, setGuide] = useState("");
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [openingGuideId, setOpeningGuideId] = useState("");

  // Tracks whether the editor is working on an existing saved guide.
  const [editingGuideId, setEditingGuideId] = useState<string | null>(
    null,
  );
  const [editingVersion, setEditingVersion] = useState<number | null>(
    null,
  );

  const auth = useAuthorAuth(() => {
    setFindings(null);
    setSaveStatus("");
    setEditingGuideId(null);
    setEditingVersion(null);
  });

  const savedGuides = useSavedGuides(Boolean(auth.user));

  async function openSavedGuide(guideId: string) {
    setOpeningGuideId(guideId);
    setError("");
    setSaveStatus("");
    setFindings(null);

    try {
      const savedGuide = await loadSavedGuide(guideId);

      setTitle(savedGuide.title);
      setGuide(savedGuide.content);
      setFindings(savedGuide.hasAnalysis ? savedGuide.findings : null);

      setEditingGuideId(guideId);
      setEditingVersion(savedGuide.versionNumber);

      setSaveStatus(
        savedGuide.hasAnalysis
          ? `Loaded version ${savedGuide.versionNumber} and its saved analysis.`
          : `Loaded version ${savedGuide.versionNumber}. No saved analysis was found for this version.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open this saved guide.",
      );
    } finally {
      setOpeningGuideId("");
    }
  }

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
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <Header
        isAuthenticated={Boolean(auth.user)}
        authSubmitting={auth.authSubmitting}
        onSignOut={auth.handleSignOut}
      />

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Better instructions start with real readers
          </p>

          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            The AI guessed where readers would get stuck.
            <span className="text-indigo-600"> Was it right?</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Find potential gaps in your technical guides, then discover
            what actually stops real readers.
          </p>
        </div>

        <div className="mt-10">
          <AuthPanel
            authMode={auth.authMode}
            email={auth.email}
            password={auth.password}
            user={auth.user}
            authLoading={auth.authLoading}
            authSubmitting={auth.authSubmitting}
            authMessage={auth.authMessage}
            authError={auth.authError}
            onEmailChange={auth.setEmail}
            onPasswordChange={auth.setPassword}
            onModeChange={auth.changeAuthMode}
            onSubmit={auth.handleAuth}
          />
        </div>

        {auth.user && (
          <div className="mt-8">
            <SavedGuides
              guides={savedGuides.guides}
              loading={savedGuides.loading}
              error={savedGuides.error}
              openingGuideId={openingGuideId}
              onRefresh={() => void savedGuides.refresh()}
              onOpen={(guideId) => void openSavedGuide(guideId)}
            />
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <GuideEditor
            title={title}
            guide={guide}
            loading={loading}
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
            onAnalyse={analyse}
          />

          <AnalysisResults
            findings={findings}
            loading={loading}
          />
        </div>
      </section>
    </main>
  );
}
