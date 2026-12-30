import { backend } from "@/lib/backend";
import type { Finding } from "@/lib/analysis";

const PROMPT_VERSION = "stuckhere-analysis-v1";

type SaveAnalysisInput = {
  title: string;
  guide: string;
  findings: Finding[];
  modelId: string;
};

export async function saveGuideAnalysis({
  title,
  guide,
  findings,
  modelId,
}: SaveAnalysisInput): Promise<string> {
  const client = backend();

  // 1. Create the guide.
  const { data: guideData, error: guideError } = await client
    .from("guides")
    .insert({
      title: title.trim(),
    })
    .select("id")
    .single();

  if (guideError) {
    throw new Error(`Could not save guide: ${guideError.message}`);
  }

  if (!guideData?.id) {
    throw new Error("Guide was created but its ID was not returned.");
  }

  const guideId = guideData.id;

  // 2. Create immutable version 1.
  const { data: versionData, error: versionError } = await client
    .from("guide_versions")
    .insert({
      guide_id: guideId,
      version_number: 1,
      content: guide,
    })
    .select("id")
    .single();

  if (versionError) {
    throw new Error(`Could not save guide version: ${versionError.message}`);
  }

  if (!versionData?.id) {
    throw new Error("Guide version was created but its ID was not returned.");
  }

  // 3. Record the AI analysis.
  const { data: analysisData, error: analysisError } = await client
    .from("analysis_runs")
    .insert({
      guide_version_id: versionData.id,
      model_id: modelId,
      prompt_version: PROMPT_VERSION,
    })
    .select("id")
    .single();

  if (analysisError) {
    throw new Error(`Could not save analysis run: ${analysisError.message}`);
  }

  if (!analysisData?.id) {
    throw new Error("Analysis was created but its ID was not returned.");
  }

  // 4. Save the individual findings.
  if (findings.length > 0) {
    const findingRows = findings.map((finding) => ({
      analysis_run_id: analysisData.id,
      step_number: finding.step,
      issue_type: finding.type,
      evidence: finding.evidence,
      explanation: finding.explanation,
      suggestion: finding.suggestion,
    }));

    const { error: findingsError } = await client
      .from("findings")
      .insert(findingRows);

    if (findingsError) {
      throw new Error(`Could not save findings: ${findingsError.message}`);
    }
  }

  return guideId;
}
