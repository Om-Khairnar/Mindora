"use client";

import { useMemo, useRef, useState } from "react";
import { SeverityPill, TrendChart } from "@/components/charts";
import { SCALES, getScale } from "@/lib/scales";
import { scoreResponses, type AssessmentRecord } from "@/lib/scoring";

type Props = {
  records: AssessmentRecord[];
  onView: (record: AssessmentRecord) => void;
  onNew: () => void;
  onDelete: (ids: string[]) => Promise<void>;
  onImport: (records: AssessmentRecord[]) => Promise<number>;
};

const btn = "h-9 rounded-control border border-control bg-surface px-3.5 text-sm text-text hover:bg-raised disabled:opacity-40";

export function RecordsView({ records, onView, onNew, onDelete, onImport }: Props) {
  const [filter, setFilter] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const cases = useMemo(() => [...new Set(records.map((r) => r.caseId || "Unassigned"))].sort(), [records]);
  const active = filter && cases.includes(filter) ? filter : null;
  const visible = active ? records.filter((r) => (r.caseId || "Unassigned") === active) : records;
  const trendScales = SCALES.filter((s) => visible.some((r) => r.scaleId === s.id));

  function exportJson() {
    const blob = new Blob([JSON.stringify(visible, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mindora-records.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(file: File) {
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error();
      const added = await onImport(data);
      setMessage(`Imported ${added} new record${added === 1 ? "" : "s"}.`);
    } catch {
      setMessage("That file isn't a valid Mindora records export.");
    }
  }

  async function deleteAll() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 4000);
      return;
    }
    await onDelete(visible.map((r) => r.id));
    setConfirmDelete(false);
    setFilter(null);
    setMessage(`Deleted ${visible.length} record${visible.length === 1 ? "" : "s"}.`);
  }

  const deleteLabel = active ? `Delete ${active} records` : "Delete all";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-text">Scoring records</h1>
          <p className="mt-1 text-sm text-muted">
            {records.length} record{records.length === 1 ? "" : "s"} stored.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportJson} disabled={!visible.length} className={btn}>
            Export records JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className={btn}>
            Import JSON
          </button>
          <button
            type="button"
            onClick={deleteAll}
            disabled={!visible.length}
            className={`${btn} ${confirmDelete ? "border-sev-severe-accent! bg-sev-severe-bg! text-sev-severe!" : ""}`}
          >
            {confirmDelete ? "Confirm delete" : deleteLabel}
          </button>
          <button type="button" onClick={onNew} className="h-9 rounded-control bg-primary px-3.5 text-sm font-medium text-white hover:bg-primary/90">
            New assessment
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {message && (
        <p role="status" className="text-sm text-brand">
          {message}
        </p>
      )}

      {records.length === 0 ? (
        <div className="rounded-card border border-dashed border-control bg-surface px-6 py-16 text-center">
          <p className="font-serif text-2xl text-text">No records yet</p>
          <p className="mt-2 text-sm text-muted">Saved reports and completed client self-tests will appear here.</p>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Filter by case" className="flex flex-wrap gap-1.5">
            {[null, ...cases].map((c) => {
              const on = active === c;
              return (
                <button
                  key={c ?? "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(c)}
                  className={`h-8 rounded-full px-3.5 text-sm transition-colors ${on ? "bg-primary text-white" : "border border-border bg-surface text-ink-soft hover:bg-raised"}`}
                >
                  {c ?? "All cases"}
                </button>
              );
            })}
          </div>

          <section aria-labelledby="trend-title" className="rounded-card border border-border bg-surface p-5">
            <h2 id="trend-title" className="text-sm font-semibold text-text">
              Score trend{active ? ` · ${active}` : ""}
            </h2>
            <div className={`mt-4 grid gap-6 ${trendScales.length > 1 ? "md:grid-cols-2" : ""}`}>
              {trendScales.map((scale) => {
                const pts = visible.filter((r) => r.scaleId === scale.id).map((r) => ({ date: r.date, total: r.total, savedAt: r.savedAt }));
                return (
                  <figure key={scale.id}>
                    <figcaption className="mb-1 flex justify-between text-xs text-muted">
                      <span className="font-medium text-ink-soft">{scale.name}</span>
                      <span>
                        {pts.length} record{pts.length === 1 ? "" : "s"}
                      </span>
                    </figcaption>
                    <TrendChart scale={scale} points={pts} />
                  </figure>
                );
              })}
            </div>
            {!active && cases.length > 1 && <p className="mt-3 text-xs text-muted">Select a case to see a single client&apos;s trajectory.</p>}
          </section>

          <div className="overflow-hidden rounded-card border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-raised text-xs text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Case / report</th>
                  <th className="px-5 py-2.5 font-medium">Scale</th>
                  <th className="px-5 py-2.5 font-medium">Score</th>
                  <th className="px-5 py-2.5 text-right font-medium max-[1020px]:hidden">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {visible.map((r) => {
                  const scale = getScale(r.scaleId);
                  const s = scoreResponses(scale, r.responses);
                  return (
                    <tr key={r.id} className="group cursor-pointer hover:bg-raised" onClick={() => onView(r)}>
                      <td className="px-5 py-3">
                        <span className="block font-medium text-text">
                          {r.caseName || "Untitled case"} <span className="font-mono text-xs font-normal text-muted">· {r.caseId || "—"}</span>
                        </span>
                        <span className="mt-0.5 block font-mono text-xs text-muted">
                          {r.date} · {r.reportId}
                          {r.source === "self-test" && <span className="ml-2 rounded-chip bg-brand/8 px-1 font-sans text-brand">Self-test</span>}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-ink-soft">{scale.name}</td>
                      <td className="px-5 py-3">
                        <span className="font-mono text-text">
                          {r.total}
                          <span className="text-muted">/{scale.max}</span>
                        </span>
                        <SeverityPill tone={s.band.tone} className="ml-2">
                          {s.bandLabel}
                        </SeverityPill>
                      </td>
                      <td className="px-5 py-3 text-right max-[1020px]:hidden">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onView(r);
                          }}
                          className="h-8 rounded-control border border-control px-3 text-xs text-text hover:bg-surface"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}