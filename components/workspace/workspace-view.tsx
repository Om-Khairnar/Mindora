"use client";

import { useRef, useState } from "react";
import { Distribution, GaugeRings, ScoreBandBar, SeverityPill } from "@/components/charts";
import { extractFromNote } from "@/lib/extract";
import { SCALES, getScale, type Scale } from "@/lib/scales";
import { TONE, emptyResponses, responsesKey, scoreResponses, type Draft, type ScoreResult } from "@/lib/scoring";
import { AiCard, Card } from "./ai-card";

type Props = {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  onReport: () => void;
  onSelfTest: () => void;
  onGenerateCode: () => void;
  onReset: () => void;
};

const input =
  "mt-1.5 h-9 w-full rounded-control border border-control bg-surface px-3 text-sm text-text outline-none transition-shadow focus:border-brand focus:ring-3 focus:ring-brand/15";

/* ---------------- progress strip ---------------- */

function ProgressStrip({ draft, score }: { draft: Draft; score: ScoreResult }) {
  const analysisDone = !!draft.analysis && draft.analysisReviewed && draft.analysisKey === responsesKey(draft.scaleId, draft.responses);
  const steps = [
    { label: "Enter note", status: draft.note.trim() ? "Entered" : "Pending", done: !!draft.note.trim() },
    { label: "Verify answers", status: `${score.answered}/${score.count} items`, done: score.complete },
    { label: "AI analysis", status: analysisDone ? "Reviewed" : draft.analysis ? "Needs review" : "Optional", done: analysisDone },
    { label: "Generate report", status: score.complete ? "Ready" : "Waiting", done: false, ready: score.complete },
  ];
  return (
    <section aria-label="Assessment progress" className="overflow-hidden rounded-card border border-border">
      <ol className="grid grid-cols-2 gap-px bg-rule md:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label} className="flex items-center gap-3 bg-surface px-5 py-3.5">
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px] ${
                s.done ? "bg-sev-minimal-accent text-white" : s.ready ? "bg-brand text-white" : "bg-active text-muted"
              }`}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-text">{s.label}</span>
              <span className="block text-xs text-muted">{s.status}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- item verification ---------------- */

function ItemsCard({ scale, draft, onChange }: { scale: Scale; draft: Draft; onChange: Props["onChange"] }) {
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const top = scale.options[scale.options.length - 1].value;
  const answered = draft.responses.filter((v) => v !== null).length;

  function set(i: number, v: number) {
    const responses = [...draft.responses];
    responses[i] = v;
    onChange({ responses });
  }

  function onKey(e: React.KeyboardEvent, i: number) {
    const n = Number(e.key);
    if (e.key.length === 1 && Number.isInteger(n) && n >= 0 && n <= top) {
      e.preventDefault();
      set(i, n);
      rows.current[Math.min(i + 1, scale.items.length - 1)]?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? Math.min(i + 1, scale.items.length - 1) : Math.max(i - 1, 0);
      rows.current[next]?.focus();
    }
  }

  return (
    <Card
      id="items"
      title="Verify each answer"
      aside={
        <span className="flex items-center gap-3 text-xs text-muted">
          <span className="hidden sm:inline">
            <kbd className="rounded-chip border border-border bg-raised px-1 font-mono">0</kbd>–
            <kbd className="rounded-chip border border-border bg-raised px-1 font-mono">{top}</kbd> to answer ·{" "}
            <kbd className="rounded-chip border border-border bg-raised px-1 font-mono">↑↓</kbd> to move
          </span>
          {answered > 0 && (
            <button type="button" onClick={() => onChange({ responses: emptyResponses(scale), suggestions: {} })} className="text-muted underline-offset-2 hover:text-text hover:underline">
              Clear
            </button>
          )}
        </span>
      }
    >
      <p className="mb-4 text-sm text-ink-soft">{scale.recall}</p>
      <ol className="-mx-6 divide-y divide-rule border-y border-rule">
        {scale.items.map((item, i) => {
          const value = draft.responses[i];
          const sug = draft.suggestions[i];
          const critical = scale.critical?.index === i && (value ?? 0) > 0;
          return (
            <li key={i}>
              <div
                ref={(el) => {
                  rows.current[i] = el;
                }}
                tabIndex={0}
                role="radiogroup"
                aria-labelledby={`item-${i}`}
                onKeyDown={(e) => onKey(e, i)}
                className={`grid gap-3 px-6 py-4 outline-none focus-visible:bg-brand/4 focus-visible:shadow-[inset_3px_0_0_var(--color-brand)] min-[960px]:grid-cols-[minmax(0,1fr)_auto] min-[960px]:items-start ${
                  critical ? "bg-sev-severe-bg/60" : ""
                }`}
              >
                <div className="flex gap-3">
                  <span className="w-5 shrink-0 pt-0.5 font-mono text-xs text-muted">{i + 1}</span>
                  <div className="min-w-0">
                    <p id={`item-${i}`} className="text-sm leading-relaxed text-text">
                      {item.text}
                    </p>
                    {sug && (
                      <div className="mt-2 space-y-1.5">
                        <span
                          className={`inline-block rounded-chip px-1.5 py-0.5 font-mono text-[11px] ${
                            value === sug.value ? "bg-brand/8 text-brand" : "bg-sev-mild-bg text-sev-mild"
                          }`}
                        >
                          {value === sug.value ? `Suggested ${sug.confidence}%` : `Changed from suggested ${sug.value}`}
                        </span>
                        <p className="border-l-2 border-chart-3 pl-2.5 text-xs italic leading-relaxed text-muted">“{sug.evidence}”</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className={`grid gap-1 pl-8 min-[960px]:pl-0 ${scale.options.length > 4 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-4"}`}>
                  {scale.options.map((opt) => {
                    const on = value === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        tabIndex={-1}
                        title={opt.label}
                        onClick={() => set(i, opt.value)}
                        className={`min-h-[46px] rounded-control border px-2.5 text-xs whitespace-nowrap transition-colors min-[960px]:min-h-8 ${
                          on ? "border-primary bg-primary text-white" : "border-border bg-surface text-ink-soft hover:border-control hover:bg-raised"
                        }`}
                      >
                        {opt.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/* ---------------- live score panel ---------------- */

function ScorePanel({ scale, score, draft, onChange, onReport }: { scale: Scale; score: ScoreResult; draft: Draft; onChange: Props["onChange"]; onReport: () => void }) {
  const rings = score.subscores
    ? score.subscores.map((s) => ({ label: s.name, value: s.score, max: s.max, tone: s.band.tone }))
    : [{ label: scale.name, value: score.total, max: score.max, tone: score.band.tone }];

  return (
    <div className="space-y-4">
      <section aria-labelledby="live-title" className="rounded-card border border-border bg-surface p-5">
        <h2 id="live-title" className="text-sm font-semibold text-text">
          Live scoring
        </h2>
        <div className="mt-4 flex items-center gap-5">
          <GaugeRings rings={rings} size={score.subscores ? 120 : 108} />
          <div className="min-w-0" aria-live="polite">
            <p className="font-serif text-5xl leading-none tabular-nums text-text">
              {score.total}
              <span className="ml-1 font-mono text-sm text-muted">/ {score.max}</span>
            </p>
            <p className="mt-3 text-[11px] uppercase tracking-wide text-muted">Provisional level</p>
            <SeverityPill tone={score.answered ? score.band.tone : "neutral"} className="mt-1">
              {score.answered ? score.bandLabel : "Not scored"}
            </SeverityPill>
          </div>
        </div>

        {score.subscores && (
          <ul className="mt-4 space-y-1.5 border-t border-rule pt-3 text-xs">
            {score.subscores.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-ink-soft">
                  <span className={`size-2 rounded-full ${TONE[s.band.tone].dot}`} />
                  {s.name}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-muted">{s.score}/42</span>
                  <SeverityPill tone={s.band.tone}>{s.band.label}</SeverityPill>
                </span>
              </li>
            ))}
          </ul>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-control bg-raised py-2">
            <dt className="text-[11px] text-muted">Answered</dt>
            <dd className="font-mono text-sm text-text">{score.answered}</dd>
          </div>
          <div className="rounded-control bg-raised py-2">
            <dt className="text-[11px] text-muted">Unanswered</dt>
            <dd className="font-mono text-sm text-text">{score.count - score.answered}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Response distribution</h3>
          <Distribution scale={scale} score={score} compact />
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-[11px] uppercase tracking-wide text-muted">Thresholds</h3>
          {scale.subscales && score.subscores ? (
            <table className="w-full text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 text-left font-normal">Band</th>
                  {scale.subscales.map((s) => (
                    <th key={s.id} className="py-1 text-right font-normal">
                      {s.name.slice(0, 4)}.
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {scale.subscales[0].bands.map((b, bi) => (
                  <tr key={b.label}>
                    <td className="py-1 text-ink-soft">{b.label}</td>
                    {scale.subscales!.map((s, si) => {
                      const band = s.bands[bi];
                      const on = score.subscores![si].band === band && score.answered > 0;
                      return (
                        <td key={s.id} className={`py-1 text-right font-mono ${on ? `font-semibold ${TONE[band.tone].text}` : "text-muted"}`}>
                          {band.min}–{band.max}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ul className="space-y-1 text-xs">
              {scale.bands.map((b) => {
                const on = b === score.band && score.answered > 0;
                return (
                  <li key={b.label} className={`flex items-center justify-between rounded-chip px-2 py-1 ${on ? `${TONE[b.tone].bg} ${TONE[b.tone].text} font-medium` : "text-ink-soft"}`}>
                    <span className="flex items-center gap-2">
                      <span className={`size-1.5 rounded-full ${TONE[b.tone].dot}`} />
                      {b.label}
                    </span>
                    <span className="font-mono">
                      {b.min}–{b.max}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!scale.subscales && (
          <div className="mt-5">
            <ScoreBandBar bands={scale.bands} value={score.total} />
          </div>
        )}
      </section>

      {score.criticalFlag && scale.critical && (
        <section role="alert" className="rounded-card border border-sev-severe-accent/40 bg-sev-severe-bg p-4">
          <h3 className="text-sm font-semibold text-sev-severe">{scale.critical.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-sev-severe">{scale.critical.message}</p>
        </section>
      )}

      <section className="rounded-card border border-border bg-surface p-5">
        <label htmlFor="clinician-note" className="text-sm font-semibold text-text">
          Psychologist’s note <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="clinician-note"
          value={draft.clinicianNote}
          onChange={(e) => onChange({ clinicianNote: e.target.value })}
          rows={3}
          placeholder="Shown in the report under clinician notes."
          className="mt-2 w-full rounded-control border border-control bg-surface p-3 text-sm text-text outline-none focus:border-brand focus:ring-3 focus:ring-brand/15"
        />
        <button
          type="button"
          onClick={onReport}
          disabled={!score.complete}
          className="mt-3 h-10 w-full rounded-control bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          Generate scoring report
        </button>
        {!score.complete && <p className="mt-2 text-center text-xs text-muted">Answer all {score.count} items to generate the report.</p>}
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Screening scores are not a diagnosis. Interpret them alongside clinical interview, history and other sources.
        </p>
      </section>
    </div>
  );
}

/* ---------------- view ---------------- */

export function WorkspaceView({ draft, onChange, onReport, onSelfTest, onGenerateCode, onReset }: Props) {
  const scale = getScale(draft.scaleId);
  const score = scoreResponses(scale, draft.responses);
  const [confirmReset, setConfirmReset] = useState(false);
  const [extractMsg, setExtractMsg] = useState("");

  function extract() {
    const r = extractFromNote(scale, draft.note);
    if (!r.matched) {
      setExtractMsg("No items could be matched in this note. Answer the items manually below.");
      return;
    }
    onChange({ responses: r.responses, suggestions: r.suggestions });
    setExtractMsg(`Prefilled ${r.matched} of ${scale.items.length} items. Check each suggestion below.`);
  }

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    setExtractMsg("");
    onReset();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-text">Assessment workspace</h1>
          <p className="mt-1 text-sm text-muted">Enter a note or let the client self-test, verify each item, then generate the report.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onSelfTest} className="h-9 rounded-control bg-primary px-3.5 text-sm font-medium text-white hover:bg-primary/90">
            Client self-test
          </button>
          <button type="button" onClick={onGenerateCode} className="h-9 rounded-control border border-control bg-surface px-3.5 text-sm text-text hover:bg-raised">
            Generate self-test code
          </button>
          <button
            type="button"
            onClick={reset}
            className={`h-9 rounded-control border px-3.5 text-sm transition-colors ${
              confirmReset ? "border-sev-severe-accent bg-sev-severe-bg text-sev-severe" : "border-control bg-surface text-text hover:bg-raised"
            }`}
          >
            {confirmReset ? "Confirm reset" : "Reset assessment"}
          </button>
        </div>
      </div>

      <ProgressStrip draft={draft} score={score} />

      <Card id="case" title="Case information" aside={<span className="rounded-chip bg-sev-mild-bg px-1.5 py-0.5 text-[11px] text-sev-mild">Demo data</span>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium text-ink-soft">
            Case name
            <input className={input} value={draft.caseName} onChange={(e) => onChange({ caseName: e.target.value })} />
          </label>
          <label className="text-xs font-medium text-ink-soft">
            Case ID
            <input className={`${input} font-mono`} value={draft.caseId} onChange={(e) => onChange({ caseId: e.target.value })} />
          </label>
          <label className="text-xs font-medium text-ink-soft">
            Assessment date
            <input type="date" className={input} value={draft.date} onChange={(e) => onChange({ date: e.target.value })} />
          </label>
          <label className="text-xs font-medium text-ink-soft">
            Psychologist
            <input className={input} value={draft.psychologist} onChange={(e) => onChange({ psychologist: e.target.value })} />
          </label>
        </div>
      </Card>

      <div role="tablist" aria-label="Choose scale" className="flex flex-wrap gap-1 rounded-card border border-border bg-surface p-1">
        {SCALES.map((s) => {
          const on = s.id === scale.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() =>
                !on &&
                onChange({ scaleId: s.id, responses: emptyResponses(s), suggestions: {}, analysis: null, analysisReviewed: false, analysisKey: undefined })
              }
              className={`flex-1 rounded-control px-4 py-2 text-sm transition-colors ${on ? "bg-primary font-medium text-white" : "text-ink-soft hover:bg-raised"}`}
            >
              {s.name}
              <span className={`ml-2 hidden text-xs sm:inline ${on ? "text-white/60" : "text-muted"}`}>{s.items.length} items</span>
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_288px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <aside aria-label="Live scoring" className="max-lg:order-first lg:sticky lg:top-16">
          <ScorePanel scale={scale} score={score} draft={draft} onChange={onChange} onReport={onReport} />
        </aside>

        <div className="space-y-5 lg:col-start-1 lg:row-start-1">
          <Card
            id="note"
            title="Enter clinical note"
            aside={
              <button type="button" onClick={() => onChange({ note: scale.sampleNote })} className="text-xs text-muted underline-offset-2 hover:text-text hover:underline">
                Load sample note
              </button>
            }
          >
            <textarea
              value={draft.note}
              onChange={(e) => onChange({ note: e.target.value })}
              rows={6}
              aria-label="Clinical note"
              placeholder={`Paste or type a clinical note describing the past ${scale.id === "dass21" ? "week" : "two weeks"}…`}
              className="w-full rounded-control border border-control bg-surface p-3 text-sm leading-relaxed text-text outline-none focus:border-brand focus:ring-3 focus:ring-brand/15"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={extract}
                disabled={!draft.note.trim()}
                className="h-9 rounded-control bg-primary px-3.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-40"
              >
                Extract and prefill scores
              </button>
              {extractMsg && (
                <p role="status" className="text-xs text-ink-soft">
                  {extractMsg}
                </p>
              )}
            </div>
            <p className="mt-3 text-xs text-muted">
              Demo extraction uses local text rules in this browser — nothing is sent anywhere. Always verify each suggestion.
            </p>
          </Card>

          <ItemsCard scale={scale} draft={draft} onChange={onChange} />

          <AiCard draft={draft} answered={score.answered} onChange={onChange} />
        </div>
      </div>
    </div>
  );
}
