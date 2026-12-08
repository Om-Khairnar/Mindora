"use client";

import { Distribution, ScoreBands, SeverityPill } from "@/components/charts";
import { getScale } from "@/lib/scales";
import { responsesKey, scoreResponses, type Draft, type HomeopathyHistory } from "@/lib/scoring";
import { FindingCards, ListBlock } from "./ai-card";

type Props = {
  report: Draft;
  saved: boolean;
  onBack: () => void;
  backLabel: string;
  onSave?: () => void;
};

function renderHomeopathyHistory(h: HomeopathyHistory): React.ReactNode[] {
  const fields: { key: keyof HomeopathyHistory; label: string }[] = [
    { key: "chiefComplaint", label: "Chief complaint / Presenting symptoms" },
    { key: "historyOfPresentIllness", label: "History of present illness" },
    { key: "pastMedicalHistory", label: "Past medical history" },
    { key: "familyHistory", label: "Family history" },
    { key: "personalHistory", label: "Personal history" },
    { key: "previousHomeopathicTreatment", label: "Previous homeopathic treatment" },
    { key: "allergies", label: "Allergies / Drug reactions" },
    { key: "currentMedications", label: "Current medications" },
    { key: "physicalExamination", label: "General physical examination" },
    { key: "mentalEmotionalState", label: "Mental / emotional state" },
    { key: "modalities", label: "Modalities (aggravation / amelioration)" },
    { key: "otherNotes", label: "Other relevant notes" },
  ];

  return fields
    .filter((f) => h[f.key]?.trim())
    .map((f) => (
      <div key={f.key} className="border-l-2 border-chart-3 pl-4 py-1">
        <p className="font-semibold text-text">{f.label}</p>
        <p className="whitespace-pre-wrap">{h[f.key]}</p>
      </div>
    ));
}

function interpret(scaleName: string, higherIsBetter: boolean | undefined, total: number, max: number, level: string, critical: boolean) {
  const lines = [
    higherIsBetter
      ? `The ${scaleName} well-being score is ${total}/${max}, in the “${level}” range. Higher scores indicate better well-being.`
      : `The ${scaleName} total score is ${total}/${max}, corresponding to the “${level}” level.`,
  ];
  if (critical) lines.push("Item 9 was endorsed and requires a suicide-risk assessment by a qualified professional.");
  return lines.join(" ");
}

export function ReportView({ report, saved, onBack, backLabel, onSave }: Props) {
  const scale = getScale(report.scaleId);
  const s = scoreResponses(scale, report.responses);
  const showAnalysis =
    !!report.analysis && report.analysisReviewed && report.analysisKey === responsesKey(report.scaleId, report.responses);
  const a = report.analysis;
  const meta: [string, string][] = [
    ["Case name", report.caseName || "—"],
    ["Case ID", report.caseId || "—"],
    ["Assessment date", report.date || "—"],
    ["Psychologist", report.psychologist || "—"],
  ];

  return (
    <div>
      <div className="no-print z-20 min-[820px]:sticky min-[820px]:top-12 -mx-6 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-ground/90 px-6 py-3 backdrop-blur">
        <button type="button" onClick={onBack} className="h-9 rounded-control px-3 text-sm text-ink-soft hover:bg-surface">
          ← {backLabel}
        </button>
        <p className="order-last w-full text-sm font-medium text-text sm:order-none sm:w-auto">
          {scale.name} Scoring Report · <span className="font-mono">{report.caseId || "—"}</span>
        </p>
        <div className="flex gap-2">
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saved}
              className="h-9 rounded-control border border-control bg-surface px-3.5 text-sm text-text hover:bg-raised disabled:opacity-60"
            >
              {saved ? "Saved ✓" : "Save record"}
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="h-9 rounded-control bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-deep">
            Print / Save PDF
          </button>
        </div>
      </div>

      <article className="report-sheet mx-auto max-w-[980px] rounded-card border border-border bg-surface px-5 pb-6 pt-8 shadow-sm sm:px-12 sm:pb-7 sm:pt-11">
        <header className="flex items-center justify-between border-b border-text pb-3 text-xs">
          <span className="font-serif text-base text-text">Mindora</span>
          <span className="uppercase tracking-wide text-muted">Confidential · Clinical support document</span>
        </header>

        <section className="flex flex-wrap items-end justify-between gap-4 py-7">
          <div>
            <h1 className="font-serif text-3xl text-text sm:text-4xl">{scale.name} Scoring Report</h1>
            <p className="mt-1.5 text-sm text-muted">
              {scale.fullName} · {scale.items.length} items · {report.date}
            </p>
          </div>
          <p className="text-right text-xs text-muted">
            Report ID
            <span className="block font-mono text-sm text-text">{report.reportId || "—"}</span>
          </p>
        </section>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-control border border-border bg-border sm:grid-cols-4">
          {meta.map(([k, v]) => (
            <div key={k} className="bg-raised px-4 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-muted">{k}</dt>
              <dd className="mt-0.5 truncate text-sm font-medium text-text">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-6 grid gap-6 rounded-control border border-border p-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Total score</p>
            <p className="mt-1 font-serif text-6xl leading-none tabular-nums text-text">
              {s.total}
              <span className="ml-1 font-mono text-base text-muted">/ {s.max}</span>
            </p>
            <p className="mt-2 text-xs text-muted">
              {s.answered} of {s.count} items completed
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">{s.subscores ? "Highest subscale level" : "Symptom level"}</p>
            <SeverityPill tone={s.band.tone} className="mt-1.5 text-sm">
              {s.bandLabel}
            </SeverityPill>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {interpret(scale.name, scale.higherIsBetter, s.total, s.max, s.bandLabel, s.criticalFlag)}
            </p>
          </div>
        </section>

        {s.subscores && (
          <section className="mt-6">
            <div className="grid gap-3 sm:grid-cols-3">
              {s.subscores.map((sub) => (
                <div key={sub.id} className="rounded-control border border-border p-4">
                  <p className="text-sm font-medium text-text">{sub.name}</p>
                  <p className="mt-1 font-serif text-3xl tabular-nums text-text">
                    {sub.score}
                    <span className="ml-1 font-mono text-xs text-muted">/ 42</span>
                  </p>
                  <SeverityPill tone={sub.band.tone} className="mt-2">
                    {sub.band.label}
                  </SeverityPill>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Each subscale score is doubled to match the DASS-42.</p>
          </section>
        )}

        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <figure className="rounded-control border border-border p-5">
            <figcaption className="mb-4 text-[11px] uppercase tracking-wide text-muted">Score position</figcaption>
            <ScoreBands scale={scale} score={s} />
          </figure>
          <figure className="rounded-control border border-border p-5">
            <figcaption className="mb-4 flex justify-between text-[11px] uppercase tracking-wide text-muted">
              <span>Response distribution</span>
              <span className="font-mono normal-case">{s.count} items</span>
            </figcaption>
            <Distribution scale={scale} score={s} />
          </figure>
        </section>

        {s.criticalFlag && scale.critical && (
          <section className="mt-6 rounded-control border border-sev-severe-accent/40 bg-sev-severe-bg p-4">
            <p className="text-sm font-semibold text-sev-severe">{scale.critical.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-sev-severe">{scale.critical.message}</p>
          </section>
        )}

        {showAnalysis && a && (
          <section className="mt-8 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl text-text">AI-assisted clinical analysis</h2>
              <span className="rounded-chip bg-sev-minimal-bg px-2 py-0.5 text-xs font-medium text-sev-minimal">Reviewed by psychologist</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{a.summary}</p>
            <h3 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted">Key findings &amp; evidence</h3>
            <FindingCards findings={a.keyFindings} />
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Functional impact</h4>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{a.functionalImpact}</p>
              </div>
              <ListBlock title="Risk considerations" items={a.riskConsiderations} />
              <ListBlock title="Follow-up questions" items={a.followUpQuestions} />
              <ListBlock title="Possible next steps" items={a.suggestedNextSteps} />
            </div>
            <p className="mt-5 rounded-control bg-raised px-3 py-2 text-xs leading-relaxed text-muted">
              <span className="font-semibold">Data limitations: </span>
              {a.uncertainty}
            </p>
          </section>
        )}

        {report.clinicianNote?.trim() && (
          <section className="mt-8 border-t border-border pt-6">
            <h2 className="font-serif text-xl text-text">Clinician notes</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{report.clinicianNote}</p>
          </section>
        )}

        {report.homeopathyHistory && Object.values(report.homeopathyHistory).some((v) => v?.trim()) && (
          <section className="mt-8 border-t border-border pt-6">
            <h2 className="font-serif text-xl text-text">Homeopathy medical history</h2>
            <div className="mt-3 space-y-4 text-sm leading-relaxed text-ink-soft">
              {renderHomeopathyHistory(report.homeopathyHistory)}
            </div>
          </section>
        )}

        <section className="mt-8 border-t border-border pt-6">
          <h2 className="font-serif text-xl text-text">Item responses</h2>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {scale.options.map((o) => (
              <span key={o.value}>
                <span className="font-mono">{o.value}</span> = {o.label}
              </span>
            ))}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-text text-xs text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">Item</th>
                  <th className="py-2 pr-3 font-medium">Content</th>
                  <th className="py-2 pr-3 font-medium">Answer</th>
                  <th className="py-2 text-right font-medium">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {scale.items.map((item, i) => {
                  const v = report.responses[i];
                  const opt = scale.options.find((o) => o.value === v);
                  const flagged = scale.critical?.index === i && (v ?? 0) > 0;
                  return (
                    <tr key={i} className={flagged ? "bg-sev-severe-bg" : ""}>
                      <td className="py-2 pr-3 align-top font-mono text-xs text-muted">{i + 1}</td>
                      <td className="py-2 pr-3 align-top text-text">{item.text}</td>
                      <td className="py-2 pr-3 align-top text-ink-soft">{opt?.label ?? "—"}</td>
                      <td className="py-2 text-right align-top font-mono">{v ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-text">
                <tr>
                  <td colSpan={3} className="py-2 font-medium text-text">
                    Total{scale.multiplier > 1 ? ` (raw ${s.raw} × ${scale.multiplier}${s.subscores ? " per subscale" : ""})` : ""}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold">{s.total}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="mt-8 rounded-control bg-raised p-4 text-xs leading-relaxed text-ink-soft">
          <h2 className="font-semibold text-text">How to use this report</h2>
          <p className="mt-1">
            This report summarises responses to a validated screening instrument. Scores indicate symptom severity and
            are not a diagnosis. Interpret them together with clinical interview, history and collateral information.
            Reference: {scale.citation}
          </p>
        </section>

        <footer className="mt-6 border-t border-border pt-3 text-center text-[11px] text-muted">
          Produced by Mindora · for use after psychologist review · {scale.name}
        </footer>
      </article>
    </div>
  );
}
