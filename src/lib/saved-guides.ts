import { backend } from "@/lib/backend";
import type { Finding } from "@/lib/analysis";

const PROMPT_VERSION = "stuckhere-analysis-v1";

export type SavedGuideDetail = {
  title: string;
  content: string;
  versionNumber: number;
  findings: Finding[];
  hasAnalysis: boolean;
};

type SaveGuideVersionInput = {
  guideId: string;
  expectedActiveVersion: number;
  content: string;
  findings: Finding[];
  modelId: string;
};

export async function saveGuideVersion({
  guideId,
  expectedActiveVersion,
  content,
  findings,
  modelId,
}: SaveGuideVersionInput): Promise<number> {
  const client = backend();

  const { data, error } = await client.rpc("save_guide_version", {
    p_guide_id: guideId,
    p_expected_active_version: expectedActiveVersion,
    p_content: content,
    p_model_id: modelId,
    p_prompt_version: PROMPT_VERSION,
    p_findings: findings.map((finding) => ({
      step_number: finding.step,
      issue_type: finding.type,
      evidence: finding.evidence,
      explanation: finding.explanation,
      suggestion: finding.suggestion,
    })),
  });

  if (error) {
    throw new Error(`Could not save guide version: ${error.message}`);
  }

  const versionNumber = Number(data);

  if (!Number.isInteger(versionNumber) || versionNumber < 1) {
    throw new Error(
      "The database did not return a valid guide version number.",
    );
  }

  return versionNumber;
}

export async function loadSavedGuide(
  guideId: string,
): Promise<SavedGuideDetail> {
  const client = backend();

  const { data: guide, error: guideError } = await client
    .from("guides")
    .select("id,title,active_version")
    .eq("id", guideId)
    .single();

  if (guideError || !guide) {
    throw new Error(
      `Could not load guide: ${guideError?.message ?? "Guide not found."}`,
    );
  }

  const { data: version, error: versionError } = await client
    .from("guide_versions")
    .select("id,version_number,content")
    .eq("guide_id", guideId)
    .eq("version_number", guide.active_version)
    .single();

  if (versionError || !version) {
    throw new Error(
      `Could not load guide version: ${versionError?.message ?? "Version not found."}`,
    );
  }

  const { data: analysisRuns, error: analysisError } = await client
    .from("analysis_runs")
    .select("id")
    .eq("guide_version_id", version.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (analysisError) {
    throw new Error(
      `Could not load analysis history: ${analysisError.message}`,
    );
  }

  const latestAnalysis = analysisRuns?.[0];

  if (!latestAnalysis) {
    return {
      title: guide.title,
      content: version.content,
      versionNumber: version.version_number,
      findings: [],
      hasAnalysis: false,
    };
  }

  const { data: findingRows, error: findingsError } = await client
    .from("findings")
    .select("step_number,issue_type,evidence,explanation,suggestion")
    .eq("analysis_run_id", latestAnalysis.id)
    .order("step_number", { ascending: true });

  if (findingsError) {
    throw new Error(
      `Could not load saved findings: ${findingsError.message}`,
    );
  }

  const savedFindings: Finding[] = (findingRows ?? []).map((row) => ({
    step: row.step_number,
    type: row.issue_type,
    evidence: row.evidence,
    explanation: row.explanation,
    suggestion: row.suggestion,
  }));

  return {
    title: guide.title,
    content: version.content,
    versionNumber: version.version_number,
    findings: savedFindings,
    hasAnalysis: true,
  };
}
