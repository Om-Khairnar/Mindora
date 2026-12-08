import { getScale, type Band, type Scale, type SubscaleId, type Tone } from "./scales";

export type Responses = (number | null)[];

export type Suggestion = { value: number; confidence: number; evidence: string };

export type KeyFinding = { finding: string; evidence: string; item: string };

export type Analysis = {
  summary: string;
  keyFindings: KeyFinding[];
  functionalImpact: string;
  riskConsiderations: string[];
  followUpQuestions: string[];
  suggestedNextSteps: string[];
  uncertainty: string;
};

export type Draft = {
  caseName: string;
  caseId: string;
  date: string;
  psychologist: string;
  scaleId: string;
  responses: Responses;
  /** Per-item extraction suggestions, keyed by item index. */
  suggestions: Record<number, Suggestion>;
  note: string;
  clinicianNote: string;
  analysis: Analysis | null;
  analysisReviewed: boolean;
  /** Responses signature the analysis was produced from. */
  analysisKey?: string;
  reportId: string;
  /** Homeopathy medical history fields */
  homeopathyHistory?: HomeopathyHistory;
};

export type HomeopathyHistory = {
  /** Chief complaint / presenting symptoms */
  chiefComplaint?: string;
  /** History of present illness */
  historyOfPresentIllness?: string;
  /** Past medical history */
  pastMedicalHistory?: string;
  /** Family history */
  familyHistory?: string;
  /** Personal history */
  personalHistory?: string;
  /** Previous homeopathic treatment */
  previousHomeopathicTreatment?: string;
  /** Allergies */
  allergies?: string;
  /** Current medications */
  currentMedications?: string;
  /** General physical examination findings */
  physicalExamination?: string;
  /** Mental/emotional state */
  mentalEmotionalState?: string;
  /** Modalities (what makes symptoms better/worse) */
  modalities?: string;
  /** Any other relevant information */
  otherNotes?: string;
};

export type AssessmentRecord = Draft & {
  id: string;
  total: number;
  bandLabel: string;
  savedAt: string;
  source: "workspace" | "self-test";
};

export type Subscore = { id: SubscaleId; name: string; score: number; max: number; band: Band };

export type ScoreResult = {
  total: number;
  max: number;
  raw: number;
  answered: number;
  count: number;
  complete: boolean;
  band: Band;
  /** e.g. "Moderate" or "Depression: Severe". */
  bandLabel: string;
  subscores?: Subscore[];
  distribution: number[];
  criticalFlag: boolean;
};

const TONE_RANK: Record<Tone, number> = { neutral: 0, minimal: 1, mild: 2, moderate: 3, high: 4, severe: 5 };

export function emptyResponses(scale: Scale): Responses {
  return scale.items.map(() => null);
}

export function bandFor(bands: Band[], score: number): Band {
  return bands.find((b) => score >= b.min && score <= b.max) ?? bands[bands.length - 1];
}

export function scoreResponses(scale: Scale, responses: Responses): ScoreResult {
  let raw = 0;
  let answered = 0;
  const distribution = scale.options.map(() => 0);
  responses.forEach((v) => {
    if (v === null || v === undefined) return;
    answered += 1;
    raw += v;
    const idx = scale.options.findIndex((o) => o.value === v);
    if (idx >= 0) distribution[idx] += 1;
  });

  const criticalFlag = !!scale.critical && (responses[scale.critical.index] ?? 0) > 0;
  const base = { raw, answered, count: scale.items.length, complete: answered === scale.items.length, distribution, criticalFlag, max: scale.max };

  if (scale.subscales) {
    const subscores: Subscore[] = scale.subscales.map((sub) => {
      const sum = sub.items.reduce((acc, n) => acc + (responses[n - 1] ?? 0), 0);
      const score = sum * scale.multiplier;
      return { id: sub.id, name: sub.name, score, max: 42, band: bandFor(sub.bands, score) };
    });
    const highest = subscores.reduce((a, b) => (TONE_RANK[b.band.tone] > TONE_RANK[a.band.tone] ? b : a));
    return {
      ...base,
      total: subscores.reduce((a, s) => a + s.score, 0),
      subscores,
      band: highest.band,
      bandLabel: `${highest.name}: ${highest.band.label}`,
    };
  }

  const total = raw * scale.multiplier;
  const band = bandFor(scale.bands, total);
  return { ...base, total, band, bandLabel: band.label };
}

export function scoreDraft(draft: Pick<Draft, "scaleId" | "responses">) {
  const scale = getScale(draft.scaleId);
  return { scale, score: scoreResponses(scale, draft.responses) };
}

/** Static class strings so Tailwind can see them. */
export const TONE: Record<Tone, { text: string; bg: string; dot: string; accent: string }> = {
  minimal: { text: "text-sev-minimal", bg: "bg-sev-minimal-bg", dot: "bg-sev-minimal-accent", accent: "var(--color-sev-minimal-accent)" },
  mild: { text: "text-sev-mild", bg: "bg-sev-mild-bg", dot: "bg-sev-mild-accent", accent: "var(--color-sev-mild-accent)" },
  moderate: { text: "text-sev-moderate", bg: "bg-sev-moderate-bg", dot: "bg-sev-moderate-accent", accent: "var(--color-sev-moderate-accent)" },
  high: { text: "text-sev-high", bg: "bg-sev-high-bg", dot: "bg-sev-high-accent", accent: "var(--color-sev-high-accent)" },
  severe: { text: "text-sev-severe", bg: "bg-sev-severe-bg", dot: "bg-sev-severe-accent", accent: "var(--color-sev-severe-accent)" },
  neutral: { text: "text-sev-neutral", bg: "bg-sev-neutral-bg", dot: "bg-sev-neutral-accent", accent: "var(--color-sev-neutral-accent)" },
};

export function responsesKey(scaleId: string, responses: Responses): string {
  return `${scaleId}:${responses.map((v) => (v === null ? "-" : v)).join("")}`;
}

export function todayIso(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
