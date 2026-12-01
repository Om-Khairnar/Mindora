import { getScale, topOption, type Scale } from "./scales";
import { scoreResponses, type Analysis, type KeyFinding, type Responses, type Suggestion } from "./scoring";

export type AnalyzeRequest = {
  scaleId: string;
  responses: Responses;
  suggestions?: Record<number, Suggestion>;
  note?: string;
};

const FOLLOW_UP: Record<string, string[]> = {
  phq9: [
    "When did the low mood or loss of interest begin, and what was happening at the time?",
    "How are sleep, appetite and energy affecting work, study or caregiving?",
    "Have there been previous episodes, and what helped then?",
  ],
  gad7: [
    "What are the main themes of the worry, and how much of the day does it take up?",
    "Which situations are avoided because of anxiety?",
    "Are there physical symptoms such as tension, palpitations or poor sleep?",
  ],
  dass21: [
    "Which of depression, anxiety and stress feels most pressing to the client right now?",
    "What recent stressors coincide with the onset of symptoms?",
    "Are physical arousal symptoms linked to specific situations or panic episodes?",
  ],
  who5: [
    "What has changed in daily routine, rest or activities over the past two weeks?",
    "Which activities used to bring interest or energy, and what gets in the way now?",
    "Is low well-being accompanied by depressive symptoms that warrant a PHQ-9?",
  ],
};

function describe(scale: Scale, idx: number, value: number, suggestion?: Suggestion): KeyFinding {
  const opt = scale.options.find((o) => o.value === value);
  return {
    finding: scale.items[idx].text,
    evidence: suggestion?.evidence ?? `Rated “${opt?.label ?? value}” (${value}/${topOption(scale)}).`,
    item: String(idx + 1),
  };
}

/**
 * Rule-based structured analysis. Mirrors the `/api/analyze` response schema so
 * a model-backed implementation can replace it without UI changes.
 */
export function analyze({ scaleId, responses, suggestions = {}, note = "" }: AnalyzeRequest): Analysis {
  const scale = getScale(scaleId);
  const s = scoreResponses(scale, responses);
  const top = topOption(scale);
  // Note evidence only supports an answer the clinician kept; overridden items fall back to the rating itself.
  const evidenceFor = (i: number) => {
    const sug = suggestions[i];
    return sug && sug.value === responses[i] ? sug : undefined;
  };

  const concerning = (v: number) => (scale.higherIsBetter ? v <= 1 : v >= Math.max(2, top - 1));
  const flagged = responses
    .map((v, i) => ({ i, v }))
    .filter((x): x is { i: number; v: number } => x.v !== null && concerning(x.v))
    .sort((a, b) => (scale.higherIsBetter ? a.v - b.v : b.v - a.v));

  const keyFindings: KeyFinding[] = [];
  if (scale.subscales && s.subscores) {
    s.subscores
      .filter((sub) => sub.band.tone !== "minimal")
      .forEach((sub) => {
        const def = scale.subscales!.find((d) => d.id === sub.id)!;
        const items = flagged.filter((f) => def.items.includes(f.i + 1));
        if (!items.length) return;
        keyFindings.push({
          finding: `${sub.name} in the ${sub.band.label.toLowerCase()} range (${sub.score}/42), driven by ${items
            .slice(0, 3)
            .map((f) => scale.items[f.i].text.replace(/^I /, "").toLowerCase())
            .join("; ")}.`,
          evidence: items.map((f) => evidenceFor(f.i)?.evidence).filter(Boolean).join(" ") || "Rated from item responses.",
          item: items.map((f) => f.i + 1).join(", "),
        });
      });
  } else {
    flagged.slice(0, 5).forEach((f) => keyFindings.push(describe(scale, f.i, f.v, evidenceFor(f.i))));
  }

  const direction = scale.higherIsBetter ? "well-being score" : "total score";
  const summaryParts = [
    `${scale.name} ${direction} of ${s.total}/${s.max} falls in the ${s.bandLabel.toLowerCase()} range.`,
  ];
  if (s.subscores) {
    summaryParts.push(
      `Subscales: ${s.subscores.map((x) => `${x.name.toLowerCase()} ${x.score} (${x.band.label.toLowerCase()})`).join(", ")}.`,
    );
  }
  if (!s.complete) summaryParts.push(`${s.count - s.answered} item(s) were not answered.`);
  if (keyFindings.length) summaryParts.push(`The most prominent responses are listed under key findings.`);
  if (note.trim()) summaryParts.push("Findings are cross-referenced against the clinical note where wording matched.");

  const severe = ["high", "severe"].includes(s.band.tone);
  const risk: string[] = [];
  if (s.criticalFlag && scale.critical) risk.push(`${scale.critical.title}: ${scale.critical.message}`);
  if (scale.id === "phq9" && !s.criticalFlag && responses[8] === 0) {
    risk.push("Item 9 was answered 0; continue to monitor risk as part of routine clinical review.");
  }
  if (severe) risk.push("Severity is in the upper range; consider the client’s safety, supports and urgency of follow-up.");
  if (scale.id === "who5" && s.total <= 50) risk.push("WHO-5 of 50 or below; screen for depression (e.g. PHQ-9).");
  if (!risk.length) risk.push("No specific risk indicators were identified from the scale responses alone.");

  const steps = [
    severe
      ? "Discuss findings with the client and consider a structured diagnostic interview."
      : "Share the results with the client and agree on whether monitoring is sufficient.",
    `Re-administer the ${scale.name} in 2–4 weeks to track change.`,
  ];
  if (severe) steps.push("Consider referral or a step-up in intervention intensity.");

  return {
    summary: summaryParts.join(" "),
    keyFindings,
    functionalImpact: severe
      ? "Responses suggest symptoms are likely to be interfering with daily functioning. Confirm the impact on work, study, relationships and self-care at interview."
      : "Responses suggest limited functional interference. Confirm with the client how symptoms affect daily routines.",
    riskConsiderations: risk,
    followUpQuestions: FOLLOW_UP[scale.id] ?? [],
    suggestedNextSteps: steps,
    uncertainty:
      "Generated from item responses and local text matching only. Screening scores do not establish a diagnosis and must be interpreted alongside clinical interview and history.",
  };
}
