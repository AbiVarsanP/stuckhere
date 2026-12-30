import { backend } from "@/lib/backend";
import {
  extractGuideSteps,
  type Finding,
} from "@/lib/analysis";

export type StepClassification =
  | "predicted_and_stuck"
  | "missed_difficulty"
  | "false_alarm"
  | "no_difficulty"
  | "awaiting_responses";

export type FeedbackTheme =
  | "missing_prerequisite"
  | "unclear_instruction"
  | "environment_or_version"
  | "error_or_recovery"
  | "missing_expected_result"
  | "access_or_permissions"
  | "other";

export type FeedbackExample = {
  step: number;
  status: "done" | "stuck";
  text: string;
};

export type FeedbackInsight = {
  theme: FeedbackTheme;
  label: string;
  totalComments: number;
  stuckComments: number;
  doneComments: number;
  examples: FeedbackExample[];
};

export type ReaderStepResult = {
  step: number;
  text: string;
  predicted: boolean;
  findings: Finding[];
  doneCount: number;
  stuckCount: number;
  classification: StepClassification;
  comments: {
    status: "done" | "stuck";
    text: string;
  }[];
};

export type ReaderResults = {
  guideTitle: string;
  guideContent: string;
  versionNumber: number;
  totalReaders: number;
  totalResponses: number;
  totalSessions: number;
  steps: ReaderStepResult[];
  feedbackInsights: FeedbackInsight[];
  summary: {
    predictedAndStuck: number;
    missedDifficulties: number;
    falseAlarms: number;
    noDifficulties: number;
    awaitingResponses: number;
  };
};

type GuideVersionRow = {
  id: string;
  content: string;
};

type AnalysisRunRow = {
  id: string;
};

type FindingRow = {
  step_number: number;
  issue_type: string;
  evidence: string;
  explanation: string;
  suggestion: string;
};

type ReaderSessionRow = {
  id: string;
};

type ReaderResponseRow = {
  session_id: string;
  respondent_token_hash: string;
  step_number: number;
  status: "done" | "stuck";
  comment: string | null;
};

const FEEDBACK_THEME_LABELS: Record<FeedbackTheme, string> = {
  missing_prerequisite: "Missing prerequisite",
  unclear_instruction: "Unclear instruction",
  environment_or_version: "Environment or version",
  error_or_recovery: "Error or recovery",
  missing_expected_result: "Missing expected result",
  access_or_permissions: "Access or permissions",
  other: "Other feedback",
};

/**
 * A simple keyword-based classifier.
 * It suggests a possible theme; it does not understand or verify
 * the reader's meaning. The original comment is always preserved.
 */


function classifyFeedbackTheme(text: string): FeedbackTheme {
  const value = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  // 1. Actual access and permission problems.
  // Merely mentioning credentials does not mean access was denied.
  if (
    /\b(permission|permissions|access denied|unauthorized|forbidden|not allowed|role|policy|access rights|authentication failed|invalid credentials|expired credentials)\b/.test(
      value,
    )
  ) {
    return "access_or_permissions";
  }

  // 2. Environment, operating system and version problems.
  if (
    /\b(version|versions|windows|linux|ubuntu|macos|operating system|environment|python|node|npm|java|runtime|platform|machine|specific release)\b/.test(
      value,
    )
  ) {
    return "environment_or_version";
  }

  // 3. Errors and recovery problems.
  if (
    /\b(error|failed|failure|exception|crash|doesn't work|does not work|not working|stopped|timeout|timed out|fix|debug|troubleshoot|rollback|recover|restore)\b/.test(
      value,
    )
  ) {
    return "error_or_recovery";
  }

  // 4. Missing expected output or verification.
  if (
    /\b(output|expected|result|screenshot|verify|verification|check whether|how do i know|how can i tell|what should i see|what does success look like)\b/.test(
      value,
    )
  ) {
    return "missing_expected_result";
  }

  // 5. Missing prerequisites and dependencies.
  if (
    /\b(install|dependency|dependencies|prerequisite|prerequisites|required packages|required tools|before starting|before you begin|need to have|not installed|missing package|which packages|which dependencies)\b/.test(
      value,
    )
  ) {
    return "missing_prerequisite";
  }

  // 6. Unclear instructions, configuration and deployment actions.
  if (
    /\b(unclear|confusing|confused|which|where|what do you mean|not sure|don't understand|do not understand|ambiguous|which one|what should i|don't know|do not know|dont know|how do i|how can i|where do i|where should i|which service|which aws service|which tool|which command|which method|what method|what service|what tool|how to deploy|how should i deploy|deploy my application|deploy the application|deployment method|deployment service|run this command|run the command|where to run|where should i run|clear instructions|clear instruction|clear steps|clear step|specific instructions|exact steps|step by step|configuration|configure credentials|credential configuration|how to configure|how do i configure|instructions of configuration|instructions for configuration|steps of deployment|instructions of deployment)\b/.test(
      value,
    )
  ) {
    return "unclear_instruction";
  }

  return "other";
}

function buildFeedbackInsights(
  steps: ReaderStepResult[],
): FeedbackInsight[] {
  const grouped = new Map<FeedbackTheme, FeedbackInsight>();

  for (const step of steps) {
    for (const comment of step.comments) {
      const theme = classifyFeedbackTheme(comment.text);

      let insight = grouped.get(theme);

      if (!insight) {
        insight = {
          theme,
          label: FEEDBACK_THEME_LABELS[theme],
          totalComments: 0,
          stuckComments: 0,
          doneComments: 0,
          examples: [],
        };

        grouped.set(theme, insight);
      }

      insight.totalComments += 1;

      if (comment.status === "stuck") {
        insight.stuckComments += 1;
      } else {
        insight.doneComments += 1;
      }

      // Keep a small number of original examples for author review.
      if (insight.examples.length < 3) {
        insight.examples.push({
          step: step.step,
          status: comment.status,
          text: comment.text,
        });
      }
    }
  }

  return Array.from(grouped.values()).sort(
    (a, b) => b.totalComments - a.totalComments,
  );
}

export async function loadReaderResults(
  guideId: string,
  versionNumber: number,
): Promise<ReaderResults> {
  const client = backend();

  // Load the exact immutable guide version being evaluated.
  const { data: versionData, error: versionError } = await client
    .from("guide_versions")
    .select("id,content")
    .eq("guide_id", guideId)
    .eq("version_number", versionNumber)
    .single();

  if (versionError || !versionData) {
    throw new Error(
      `Could not load guide version: ${
        versionError?.message ?? "Version not found."
      }`,
    );
  }

  const version = versionData as GuideVersionRow;

  // Load the most recent AI analysis for this exact version.
  const { data: analysisData, error: analysisError } = await client
    .from("analysis_runs")
    .select("id")
    .eq("guide_version_id", version.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (analysisError) {
    throw new Error(
      `Could not load AI analysis: ${analysisError.message}`,
    );
  }

  const latestAnalysis = (
    (analysisData ?? []) as AnalysisRunRow[]
  )[0];

  let findings: Finding[] = [];

  if (latestAnalysis) {
    const { data: findingData, error: findingError } = await client
      .from("findings")
      .select(
        "step_number,issue_type,evidence,explanation,suggestion",
      )
      .eq("analysis_run_id", latestAnalysis.id)
      .order("step_number", { ascending: true });

    if (findingError) {
      throw new Error(
        `Could not load AI findings: ${findingError.message}`,
      );
    }

    findings = ((findingData ?? []) as FindingRow[]).map((row) => ({
      step: row.step_number,
      type: row.issue_type,
      evidence: row.evidence,
      explanation: row.explanation,
      suggestion: row.suggestion,
    }));
  }

  // Load reader sessions attached to this exact guide version.
  const { data: sessionData, error: sessionError } = await client
    .from("reader_sessions")
    .select("id")
    .eq("guide_version_id", version.id);

  if (sessionError) {
    throw new Error(
      `Could not load reader sessions: ${sessionError.message}`,
    );
  }

  const sessions = (sessionData ?? []) as ReaderSessionRow[];
  const sessionIds = sessions.map((session) => session.id);

  let responses: ReaderResponseRow[] = [];

  if (sessionIds.length > 0) {
    const { data: responseData, error: responseError } = await client
      .from("reader_responses")
      .select(
        "session_id,respondent_token_hash,step_number,status,comment",
      )
      .in("session_id", sessionIds)
      .order("step_number", { ascending: true });

    if (responseError) {
      throw new Error(
        `Could not load reader responses: ${responseError.message}`,
      );
    }

    responses = (responseData ?? []) as ReaderResponseRow[];
  }

  // Extract steps using the same parser used by the reader page.
  const guideSteps = extractGuideSteps(version.content);

  const readers = new Set<string>();

  const steps: ReaderStepResult[] = guideSteps.map((guideStep) => {
    const stepFindings = findings.filter(
      (finding) => finding.step === guideStep.number,
    );

    const stepResponses = responses.filter(
      (response) => response.step_number === guideStep.number,
    );

    const doneReaders = new Set<string>();
    const stuckReaders = new Set<string>();

    const comments: ReaderStepResult["comments"] = [];

    for (const response of stepResponses) {
      readers.add(response.respondent_token_hash);

      if (response.status === "done") {
        doneReaders.add(response.respondent_token_hash);
      } else if (response.status === "stuck") {
        stuckReaders.add(response.respondent_token_hash);
      }

      if (response.comment?.trim()) {
        comments.push({
          status: response.status,
          text: response.comment.trim(),
        });
      }
    }

    const predicted = stepFindings.length > 0;
    const doneCount = doneReaders.size;
    const stuckCount = stuckReaders.size;

    let classification: StepClassification;

    if (doneCount === 0 && stuckCount === 0) {
      classification = "awaiting_responses";
    } else if (predicted && stuckCount > 0) {
      classification = "predicted_and_stuck";
    } else if (!predicted && stuckCount > 0) {
      classification = "missed_difficulty";
    } else if (predicted) {
      classification = "false_alarm";
    } else {
      classification = "no_difficulty";
    }

    return {
      step: guideStep.number,
      text: guideStep.text,
      predicted,
      findings: stepFindings,
      doneCount,
      stuckCount,
      classification,
      comments,
    };
  });

  const summary = {
    predictedAndStuck: 0,
    missedDifficulties: 0,
    falseAlarms: 0,
    noDifficulties: 0,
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
      case "false_alarm":
        summary.falseAlarms += 1;
        break;
      case "no_difficulty":
        summary.noDifficulties += 1;
        break;
      case "awaiting_responses":
        summary.awaitingResponses += 1;
        break;
    }
  }

  const feedbackInsights = buildFeedbackInsights(steps);

  return {
    guideTitle: "Reader results",
    guideContent: version.content,
    versionNumber,
    totalReaders: readers.size,
    totalResponses: responses.length,
    totalSessions: sessions.length,
    steps,
    feedbackInsights,
    summary,
  };
}
