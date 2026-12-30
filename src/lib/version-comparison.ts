import { backend } from "@/lib/backend";
import { extractGuideSteps } from "@/lib/analysis";

export type VersionStepResult = {
  step: number;
  text: string;
  predicted: boolean;
  doneCount: number;
  stuckCount: number;
  classification:
    | "predicted_and_stuck"
    | "missed_difficulty"
    | "predicted_completed"
    | "not_predicted_completed"
    | "awaiting_responses";
};

export type VersionSnapshot = {
  versionNumber: number;
  totalReaders: number;
  totalResponses: number;
  doneResponses: number;
  stuckResponses: number;
  summary: {
    predictedAndStuck: number;
    missedDifficulties: number;
    predictedCompleted: number;
    notPredictedCompleted: number;
    awaitingResponses: number;
  };
  steps: VersionStepResult[];
};

type VersionRow = {
  id: string;
  version_number: number;
  content: string;
};

type AnalysisRow = {
  id: string;
};

type FindingRow = {
  step_number: number;
};

type SessionRow = {
  id: string;
};

type ResponseRow = {
  session_id: string;
  respondent_token_hash: string;
  step_number: number;
  status: "done" | "stuck";
};

export async function loadVersionComparison(
  guideId: string,
): Promise<VersionSnapshot[]> {
  const client = backend();

  const { data: versionData, error: versionError } = await client
    .from("guide_versions")
    .select("id,version_number,content")
    .eq("guide_id", guideId)
    .order("version_number", { ascending: true });

  if (versionError) {
    throw new Error(
      `Could not load guide versions: ${versionError.message}`,
    );
  }

  const versions = (versionData ?? []) as VersionRow[];

  if (versions.length === 0) {
    throw new Error("No saved guide versions were found.");
  }

  const snapshots: VersionSnapshot[] = [];

  for (const version of versions) {
    // Retrieve the latest AI analysis for this immutable version.
    const { data: analysisData, error: analysisError } = await client
      .from("analysis_runs")
      .select("id")
      .eq("guide_version_id", version.id)
      .order("created_at", { ascending: false })
      .limit(1);

    if (analysisError) {
      throw new Error(
        `Could not load Version ${version.version_number} analysis: ${analysisError.message}`,
      );
    }

    const analysis = ((analysisData ?? []) as AnalysisRow[])[0];

    let findingRows: FindingRow[] = [];

    if (analysis) {
      const { data, error } = await client
        .from("findings")
        .select("step_number")
        .eq("analysis_run_id", analysis.id);

      if (error) {
        throw new Error(
          `Could not load Version ${version.version_number} findings: ${error.message}`,
        );
      }

      findingRows = (data ?? []) as FindingRow[];
    }

    const predictedSteps = new Set(
      findingRows.map((finding) => finding.step_number),
    );

    // Retrieve only reader sessions for this exact version.
    const { data: sessionData, error: sessionError } = await client
      .from("reader_sessions")
      .select("id")
      .eq("guide_version_id", version.id);

    if (sessionError) {
      throw new Error(
        `Could not load Version ${version.version_number} reader sessions: ${sessionError.message}`,
      );
    }

    const sessions = (sessionData ?? []) as SessionRow[];
    const sessionIds = sessions.map((session) => session.id);

    let responses: ResponseRow[] = [];

    if (sessionIds.length > 0) {
      const { data: responseData, error: responseError } = await client
        .from("reader_responses")
        .select(
          "session_id,respondent_token_hash,step_number,status",
        )
        .in("session_id", sessionIds);

      if (responseError) {
        throw new Error(
          `Could not load Version ${version.version_number} responses: ${responseError.message}`,
        );
      }

      responses = (responseData ?? []) as ResponseRow[];
    }

    const readers = new Set(
      responses.map((response) => response.respondent_token_hash),
    );

    const guideSteps = extractGuideSteps(version.content);

    const steps: VersionStepResult[] = guideSteps.map((guideStep) => {
      const stepResponses = responses.filter(
        (response) => response.step_number === guideStep.number,
      );

      const doneReaders = new Set(
        stepResponses
          .filter((response) => response.status === "done")
          .map((response) => response.respondent_token_hash),
      );

      const stuckReaders = new Set(
        stepResponses
          .filter((response) => response.status === "stuck")
          .map((response) => response.respondent_token_hash),
      );

      const predicted = predictedSteps.has(guideStep.number);
      const doneCount = doneReaders.size;
      const stuckCount = stuckReaders.size;

      let classification: VersionStepResult["classification"];

      if (doneCount === 0 && stuckCount === 0) {
        classification = "awaiting_responses";
      } else if (predicted && stuckCount > 0) {
        classification = "predicted_and_stuck";
      } else if (!predicted && stuckCount > 0) {
        classification = "missed_difficulty";
      } else if (predicted) {
        classification = "predicted_completed";
      } else {
        classification = "not_predicted_completed";
      }

      return {
        step: guideStep.number,
        text: guideStep.text,
        predicted,
        doneCount,
        stuckCount,
        classification,
      };
    });

    const summary = {
      predictedAndStuck: 0,
      missedDifficulties: 0,
      predictedCompleted: 0,
      notPredictedCompleted: 0,
      awaitingResponses: 0,
    };

    for (const step of steps) {
      switch (step.classification) {
        case "predicted_and_stuck":
          summary.predictedAndStuck += 1;
          break;
        case "missed_difficulty":
          summary.missedDifficulties += 1;
          break;
        case "predicted_completed":
          summary.predictedCompleted += 1;
          break;
        case "not_predicted_completed":
          summary.notPredictedCompleted += 1;
          break;
        case "awaiting_responses":
          summary.awaitingResponses += 1;
          break;
      }
    }

    snapshots.push({
      versionNumber: version.version_number,
      totalReaders: readers.size,
      totalResponses: responses.length,
      doneResponses: responses.filter(
        (response) => response.status === "done",
      ).length,
      stuckResponses: responses.filter(
        (response) => response.status === "stuck",
      ).length,
      summary,
      steps,
    });
  }

  return snapshots;
}