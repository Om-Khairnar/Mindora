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
 * Rule-based structured analysis (fallback when LLM unavailable).
 */
export function analyzeRuleBased({ scaleId, responses, suggestions = {}, note = "" }: AnalyzeRequest): Analysis {
  const scale = getScale(scaleId);
  const s = scoreResponses(scale, responses);
  const top = topOption(scale);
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
  if (severe) risk.push("Severity is in the upper range; consider the client's safety, supports and urgency of follow-up.");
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

/**
 * LLM-backed analysis using NVIDIA API (Nemotron or other models).
 * Falls back to rule-based if API key missing or request fails.
 */
export async function analyzeWithLLM({ scaleId, responses, suggestions = {}, note = "" }: AnalyzeRequest): Promise<Analysis> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    console.warn("NVIDIA_API_KEY not set, using rule-based analysis");
    return analyzeRuleBased({ scaleId, responses, suggestions, note });
  }

  const scale = getScale(scaleId);
  const s = scoreResponses(scale, responses);

  // Build the prompt
  const answeredItems = responses
    .map((v, i) => v !== null ? `${i + 1}. ${scale.items[i].text} → ${scale.options.find(o => o.value === v)?.label ?? v}` : null)
    .filter(Boolean)
    .join("\n");

  const subscaleInfo = s.subscores
    ? s.subscores.map(sub => `${sub.name}: ${sub.score}/42 (${sub.band.label})`).join(", ")
    : "";

  const prompt = `You are a clinical psychologist assistant. Analyze the following ${scale.name} assessment and provide a structured clinical analysis.

**Scale**: ${scale.fullName} (${scale.name})
**Total Score**: ${s.total}/${s.max} (${s.bandLabel})
${subscaleInfo ? `**Subscales**: ${subscaleInfo}` : ""}
**Items Answered**: ${s.answered}/${s.count}
${s.criticalFlag && scale.critical ? `**Critical Item Endorsed**: ${scale.critical.message}` : ""}

**Item Responses**:
${answeredItems}

${note.trim() ? `**Clinical Note**:\n${note}` : ""}

Provide a JSON response with exactly these fields:
{
  "summary": "2-3 sentence clinical summary of the findings",
  "keyFindings": [{"finding": "specific finding", "evidence": "supporting evidence from responses/note", "item": "item number(s)"}],
  "functionalImpact": "assessment of likely functional impact",
  "riskConsiderations": ["risk 1", "risk 2", ...],
  "followUpQuestions": ["question 1", "question 2", ...],
  "suggestedNextSteps": ["step 1", "step 2", ...],
  "uncertainty": "limitations of this analysis"
}

Guidelines:
- Be clinically precise but concise
- Reference specific item responses as evidence
- Include standard disclaimer in uncertainty
- If critical item (PHQ-9 item 9) endorsed, emphasize suicide risk assessment
- Match the tone and structure of a clinical case formulation`;

  try {
    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-3-ultra", // or nvidia/llama-3.1-nemotron-70b-instruct
        messages: [
          { role: "system", content: "You are a clinical psychologist assistant. Output only valid JSON." },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.warn(`NVIDIA API error: ${response.status} ${error}, falling back to rule-based`);
      return analyzeRuleBased({ scaleId, responses, suggestions, note });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty response from LLM");

    const llmAnalysis = JSON.parse(content);

    // Validate and merge with rule-based for required fields
    const ruleBased = analyzeRuleBased({ scaleId, responses, suggestions, note });

    return {
      summary: llmAnalysis.summary || ruleBased.summary,
      keyFindings: Array.isArray(llmAnalysis.keyFindings) && llmAnalysis.keyFindings.length > 0
        ? llmAnalysis.keyFindings
        : ruleBased.keyFindings,
      functionalImpact: llmAnalysis.functionalImpact || ruleBased.functionalImpact,
      riskConsiderations: Array.isArray(llmAnalysis.riskConsiderations) && llmAnalysis.riskConsiderations.length > 0
        ? llmAnalysis.riskConsiderations
        : ruleBased.riskConsiderations,
      followUpQuestions: Array.isArray(llmAnalysis.followUpQuestions) && llmAnalysis.followUpQuestions.length > 0
        ? llmAnalysis.followUpQuestions
        : ruleBased.followUpQuestions,
      suggestedNextSteps: Array.isArray(llmAnalysis.suggestedNextSteps) && llmAnalysis.suggestedNextSteps.length > 0
        ? llmAnalysis.suggestedNextSteps
        : ruleBased.suggestedNextSteps,
      uncertainty: llmAnalysis.uncertainty || ruleBased.uncertainty,
    };
  } catch (error) {
    console.warn("LLM analysis failed, falling back to rule-based:", error);
    return analyzeRuleBased({ scaleId, responses, suggestions, note });
  }
}

/**
 * Main analysis function - uses LLM if available, falls back to rule-based.
 * This is the function called by /api/analyze.
 */
export async function analyze(request: AnalyzeRequest): Promise<Analysis> {
  return analyzeWithLLM(request);
}
