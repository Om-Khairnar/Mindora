"use client";

import { useState } from "react";
import { responsesKey, type Analysis, type Draft } from "@/lib/scoring";

export function Card({
  title,
  aside,
  children,
  className = "",
  id,
}: {
  title: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={`rounded-card border border-border bg-surface ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-6 py-3.5">
        <h2 id={id ? `${id}-title` : undefined} className="text-sm font-semibold text-text">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-6">{children}</div>
    </section>
  );
}

export function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h4>
      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-soft">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-control" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FindingCards({ findings }: { findings: Analysis["keyFindings"] }) {
  if (!findings.length) return <p className="text-sm text-muted">No item was endorsed at a level that stands out.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {findings.map((f) => (
        <article key={f.item + f.finding} className="avoid-break rounded-control border border-border bg-raised p-3.5">
          <p className="font-mono text-[11px] text-muted">Item {f.item}</p>
          <p className="mt-1 text-sm font-medium text-text">{f.finding}</p>
          <p className="mt-2 border-l-2 border-chart-3 pl-2.5 text-xs italic leading-relaxed text-muted">{f.evidence}</p>
        </article>
      ))}
    </div>
  );
}

type Props = {
  draft: Draft;
  answered: number;
  onChange: (patch: Partial<Draft>) => void;
};

export function AiCard({ draft, answered, onChange }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const a = draft.analysis;
  const stale = !!a && draft.analysisKey !== responsesKey(draft.scaleId, draft.responses);

  async function run() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scaleId: draft.scaleId, responses: draft.responses, suggestions: draft.suggestions, note: draft.note }),
      });
      const data = (await res.json()) as { analysis?: Analysis; error?: string };
      if (!res.ok || !data.analysis) throw new Error(data.error ?? "The analysis service returned an error.");
      onChange({ analysis: data.analysis, analysisReviewed: false, analysisKey: responsesKey(draft.scaleId, draft.responses) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the analysis service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card
      id="ai"
      title={
        <span className="flex items-center gap-2">
          AI clinical analysis
          <span className="rounded-chip bg-raised px-1.5 py-0.5 text-[11px] font-normal text-muted ring-1 ring-border">Optional</span>
        </span>
      }
      aside={
        <button
          type="button"
          onClick={run}
          disabled={loading || answered === 0}
          className="h-8 rounded-control border border-control px-3 text-xs font-medium text-text hover:bg-raised disabled:opacity-40"
        >
          {loading ? "Analysing…" : a ? "Re-run analysis" : "Start AI analysis"}
        </button>
      }
    >
      {error && (
        <p role="alert" className="mb-4 rounded-control bg-sev-severe-bg px-3 py-2 text-xs text-sev-severe">
          {error}
        </p>
      )}

      {!a ? (
        <p className="text-sm leading-relaxed text-muted">
          Runs on the server against the verified answers and your note. The output is a draft — nothing enters the
          report until you mark it as reviewed. Usage may be limited per account.
        </p>
      ) : (
        <div className="space-y-6">
          {stale && (
            <p className="rounded-control bg-sev-mild-bg px-3 py-2 text-xs text-sev-mild">
              Answers have changed since this analysis was produced. Re-run it before including it in the report.
            </p>
          )}
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Clinical summary (editable)</span>
            <textarea
              value={a.summary}
              onChange={(e) => onChange({ analysis: { ...a, summary: e.target.value }, analysisReviewed: false })}
              rows={4}
              className="mt-2 w-full rounded-control border border-control bg-surface p-3 text-sm leading-relaxed text-text outline-none focus:border-brand focus:ring-3 focus:ring-brand/15"
            />
          </label>
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Key findings &amp; evidence</h4>
            <FindingCards findings={a.keyFindings} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Functional impact</h4>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{a.functionalImpact}</p>
            </div>
            <ListBlock title="Risk considerations" items={a.riskConsiderations} />
            <ListBlock title="Follow-up questions" items={a.followUpQuestions} />
            <ListBlock title="Possible next steps" items={a.suggestedNextSteps} />
          </div>
          <p className="rounded-control bg-raised px-3 py-2 text-xs leading-relaxed text-muted">
            <span className="font-semibold">Data limitations: </span>
            {a.uncertainty}
          </p>
          <label className="flex items-start gap-2.5 rounded-control border border-border p-3 text-sm text-text has-checked:border-brand has-checked:bg-brand/5">
            <input
              type="checkbox"
              checked={draft.analysisReviewed}
              disabled={stale}
              onChange={(e) => onChange({ analysisReviewed: e.target.checked })}
              className="mt-0.5 size-4 accent-(--color-brand)"
            />
            <span>
              I have reviewed this analysis
              <span className="block text-xs text-muted">Only reviewed analysis is included in the scoring report.</span>
            </span>
          </label>
        </div>
      )}
    </Card>
  );
}
