import type { Scale, ScaleId } from "./scales";
import type { Responses, Suggestion } from "./scoring";

type Phrase = { re: RegExp; value: number; confidence: number };

const NEGATION = /\b(no|not|denies|denied|never|without|did not apply|does not|doesn't|didn't)\b/i;

const FREQ_4: Phrase[] = [
  { re: /\bnot at all\b/i, value: 0, confidence: 90 },
  { re: /\b(nearly|almost) every day\b/i, value: 3, confidence: 90 },
  { re: /\b(every day|daily|constantly)\b/i, value: 3, confidence: 84 },
  { re: /\bmore than half( of)? the days\b/i, value: 2, confidence: 90 },
  { re: /\b(most days|four to five days|4[-–]5 days|often|frequently)\b/i, value: 2, confidence: 84 },
  { re: /\bseveral days\b/i, value: 1, confidence: 90 },
  { re: /\b(a few days|some days|occasionally|sometimes|at times|now and then)\b/i, value: 1, confidence: 84 },
];

const DASS: Phrase[] = [
  { re: /\b(did not apply|not apply|doesn't apply)\b/i, value: 0, confidence: 90 },
  { re: /\bmost of the time\b/i, value: 3, confidence: 90 },
  { re: /\b(all the time|always|constantly)\b/i, value: 3, confidence: 84 },
  { re: /\boften\b/i, value: 2, confidence: 90 },
  { re: /\b(frequently|a lot)\b/i, value: 2, confidence: 84 },
  { re: /\bsometimes\b/i, value: 1, confidence: 90 },
  { re: /\b(at times|occasionally|some of the time)\b/i, value: 1, confidence: 84 },
];

const WHO5: Phrase[] = [
  { re: /\bat no time\b/i, value: 0, confidence: 90 },
  { re: /\bnever\b/i, value: 0, confidence: 84 },
  { re: /\ball of the time\b/i, value: 5, confidence: 90 },
  { re: /\bmost of the time\b/i, value: 4, confidence: 90 },
  { re: /\bmore than half( of)? the time\b/i, value: 3, confidence: 90 },
  { re: /\bless than half( of)? the time\b/i, value: 2, confidence: 90 },
  { re: /\bsome of the time\b/i, value: 1, confidence: 90 },
  { re: /\b(sometimes|occasionally|now and then)\b/i, value: 1, confidence: 84 },
];

const KEYWORDS: Record<ScaleId, RegExp[]> = {
  phq9: [
    /\b(interest|pleasure)\b/i,
    /\b(down|depressed|hopeless|low mood)\b/i,
    /\b(sleep|asleep|insomnia)/i,
    /\b(tired|energy|fatigue)/i,
    /\b(appetite|overeating|eating)\b/i,
    /\b(failure|let .* down|bad about (yourself|themselves|himself|herself))/i,
    /\b(concentrat|focus)/i,
    /\b(slow|restless|fidget)/i,
    /\b(self-harm|hurting|better off dead|suicid|kill)/i,
  ],
  gad7: [
    /\b(nervous|anxious|on edge)\b/i,
    /\b(control|stop)\w* worr/i,
    /\b(different things|too much)\b/i,
    /\brelax/i,
    /\b(restless|sit still)/i,
    /\b(annoyed|irritab)/i,
    /\b(afraid|awful)\b/i,
  ],
  dass21: [
    /\bwind down\b/i,
    /\b(dry mouth|dryness)\b/i,
    /\bpositive feeling/i,
    /\b(breathing|breathless)/i,
    /\b(initiative|motivation)\b/i,
    /\bover-?react/i,
    /\b(trembl|shak)/i,
    /\bnervous energy\b/i,
    /\b(fool of|make a fool)\b/i,
    /\blook forward\b/i,
    /\bagitated\b/i,
    /\brelax/i,
    /\b(down-hearted|blue)\b/i,
    /\b(intolerant|getting on)\b/i,
    /\bclose to panic\b/i,
    /\benthusias/i,
    /\b(worth|worthless)\b/i,
    /\b(irritat|wound up)/i,
    /\bheart\b/i,
    /\b(scared|afraid)\b/i,
    /\b(meaningless|meaning)\b/i,
  ],
  who5: [
    /\b(cheerful|good spirits)\b/i,
    /\b(calm|relaxed)\b/i,
    /\b(active|vigorous)\b/i,
    /\b(fresh|rested|woke)\b/i,
    /\binterest/i,
  ],
};

function phrasesFor(scale: Scale): Phrase[] {
  if (scale.id === "dass21") return DASS;
  if (scale.id === "who5") return WHO5;
  return FREQ_4;
}

function splitSentences(note: string): string[] {
  return note
    .split(/(?<=[.!?;。！？；])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Local, rule-based extraction: finds the sentence describing each item and
 * maps its frequency wording to a suggested score. No network calls.
 */
export function extractFromNote(scale: Scale, note: string) {
  const sentences = splitSentences(note);
  const phrases = phrasesFor(scale);
  const keywords = KEYWORDS[scale.id];
  const responses: Responses = scale.items.map(() => null);
  const suggestions: Record<number, Suggestion> = {};
  const used = new Set<number>();

  keywords.forEach((kw, i) => {
    const sIdx = sentences.findIndex((s, idx) => !used.has(idx) && kw.test(s));
    if (sIdx === -1) return;
    const sentence = sentences[sIdx];
    const hit = phrases.find((p) => p.re.test(sentence));
    let value: number | null = null;
    let confidence = 0;
    if (hit) {
      value = hit.value;
      confidence = hit.confidence;
    } else if (NEGATION.test(sentence) && scale.id !== "who5") {
      value = 0;
      confidence = 90;
    }
    if (value === null) return;
    used.add(sIdx);
    responses[i] = value;
    suggestions[i] = { value, confidence, evidence: sentence };
  });

  return { responses, suggestions, matched: Object.keys(suggestions).length };
}
