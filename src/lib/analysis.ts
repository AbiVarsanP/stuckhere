export type Finding = {
  step: number;
  type: string;
  evidence: string;
  explanation: string;
  suggestion: string;
};

export type GuideStep = {
  number: number;
  text: string;
};


export function extractGuideSteps(content: string): GuideStep[] {
  const lines = content.split(/\r?\n/);

  const explicitSteps: GuideStep[] = [];
  let currentStep: GuideStep | null = null;
  let fenceMarker: string | null = null;

  // First pass: identify explicit Step N headings only.
  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);

    if (fenceMatch) {
      const marker = fenceMatch[1];

      if (!fenceMarker) {
        fenceMarker = marker;
      } else if (
        marker[0] === fenceMarker[0] &&
        marker.length >= fenceMarker.length
      ) {
        fenceMarker = null;
      }
    }

    const match = !fenceMarker
      ? line.match(
          /^\s{0,3}(?:#{1,6}\s*)?Step\s+(\d+)(?:\s*[:.)-]\s*|\s+—\s+|\s+)(.*)$/i,
        )
      : null;

    if (match) {
      if (currentStep) {
        currentStep.text = currentStep.text.trimEnd();
        explicitSteps.push(currentStep);
      }

      currentStep = {
        number: Number(match[1]),
        text: match[2] ? `### ${match[2]}` : "",
      };

      continue;
    }

    if (currentStep) {
      currentStep.text += `\n${line}`;
    }
  }

  if (currentStep) {
    currentStep.text = currentStep.text.trimEnd();
    explicitSteps.push(currentStep);
  }


  console.log(
    "StuckHere explicit steps:",
    explicitSteps.map((step) => ({
      number: step.number,
      title: step.text.split("\n")[0],
    })),
  );

  // Explicit Step headings take priority.
  // Numbered sublists remain part of their parent step.
  if (explicitSteps.length > 0) {
    return explicitSteps;
  }

  // Fallback: guides without explicit Step headings.
  const numberedSteps: GuideStep[] = [];
  currentStep = null;
  fenceMarker = null;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);

    if (fenceMatch) {
      const marker = fenceMatch[1];

      if (!fenceMarker) {
        fenceMarker = marker;
      } else if (
        marker[0] === fenceMarker[0] &&
        marker.length >= fenceMarker.length
      ) {
        fenceMarker = null;
      }
    }

    const match = !fenceMarker
      ? line.match(
          /^\s{0,3}(?:#{1,6}\s*)?(\d+)[.)]\s+(.+)$/,
        )
      : null;

    if (match) {
      if (currentStep) {
        currentStep.text = currentStep.text.trimEnd();
        numberedSteps.push(currentStep);
      }

      currentStep = {
        number: Number(match[1]),
        text: `### ${match[2]}`,
      };

      continue;
    }

    if (currentStep) {
      currentStep.text += `\n${line}`;
    }
  }

  if (currentStep) {
    currentStep.text = currentStep.text.trimEnd();
    numberedSteps.push(currentStep);
  }

  if (numberedSteps.length > 0) {
    return numberedSteps;
  }

  // Final fallback for guides without numbered steps.
  const paragraphs = content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(
      (paragraph) =>
        paragraph.length > 0 &&
        !paragraph.startsWith("#") &&
        !/^.{1,80}:$/.test(paragraph),
    );

  return paragraphs.map((text, index) => ({
    number: index + 1,
    text,
  }));
}


function hasCommand(text: string): boolean {
  return (
    /`[^`]+`/.test(text) ||
    /^\s*(npm|npx|node|python|pip|git|aws|docker|terraform|cd|mkdir)\s+/i.test(
      text,
    ) ||
    /```/.test(text)
  );
}

function analyseStep(step: GuideStep): Finding[] {
  const text = step.text;
  const lower = text.toLowerCase();
  const findings: Finding[] = [];

  const actionWords =
    /\b(install|configure|deploy|run|execute|start|launch|create|connect|set up|setup)\b/i;

  const verificationWords =
    /\b(check|verify|confirm|test|ensure|validate)\b/i;

  const toolNames =
    /\b(python|node(?:\.js)?|npm|docker|aws|terraform|java|git|postgres(?:ql)?|mysql)\b/i;

  const riskyActions =
    /\b(deploy|delete|remove|migrate|publish|release|overwrite)\b/i;

  // 1. Missing prerequisites
  if (
    /\b(install|configure|deploy|connect|run|execute)\b/i.test(lower) &&
    !/\b(before|prerequisite|requires|requirement|make sure|already installed)\b/i.test(
      lower,
    )
  ) {
    findings.push({
      step: step.number,
      type: "Missing prerequisites",
      evidence: text,
      explanation:
        "The instruction assumes the reader is ready to perform this action, but does not establish what must already be installed or configured.",
      suggestion:
        "State the required tools, access permissions and setup conditions before this step.",
    });
  }

  // 2. Unspecified versions
  if (toolNames.test(lower) && !/\b(v?\d+(?:\.\d+){0,2}|version)\b/i.test(text)) {
    findings.push({
      step: step.number,
      type: "Unspecified version",
      evidence: text,
      explanation:
        "A tool or runtime is mentioned without a version. Different versions may behave differently or cause installation problems.",
      suggestion:
        "Specify the tested version, or explain how the reader should check which version is supported.",
    });
  }

  // 3. Ambiguous commands or actions
  if (actionWords.test(lower) && !hasCommand(text)) {
    findings.push({
      step: step.number,
      type: "Ambiguous action",
      evidence: text,
      explanation:
        "The instruction tells the reader what to do but does not show the exact command, menu path or concrete action.",
      suggestion:
        "Provide the exact command or a clear sequence of actions, including where the reader should perform them.",
    });
  }

  // 4. Missing expected output
  if (
    verificationWords.test(lower) &&
    !/\b(should see|expected output|for example|output:|returns?)\b/i.test(
      lower,
    )
  ) {
    findings.push({
      step: step.number,
      type: "Missing expected output",
      evidence: text,
      explanation:
        "The reader is asked to verify something without being told what a successful result looks like.",
      suggestion:
        "Show an example of the expected successful output and explain what an unsuccessful result might indicate.",
    });
  }

  // 5. Missing recovery instruction
  if (
    riskyActions.test(lower) &&
    !/\b(rollback|recover|restore|undo|retry|backup|recovery|if it fails)\b/i.test(
      lower,
    )
  ) {
    findings.push({
      step: step.number,
      type: "Missing recovery instruction",
      evidence: text,
      explanation:
        "This action may change or affect a working environment, but the guide does not explain what to do if it fails.",
      suggestion:
        "Add a safe recovery or troubleshooting path. Do not ask readers to repeat a potentially destructive action blindly.",
    });
  }

  return findings;
}

export function analyseGuide(content: string): Finding[] {
  const steps = extractGuideSteps(content);

  return steps.flatMap((step) => analyseStep(step));
}
