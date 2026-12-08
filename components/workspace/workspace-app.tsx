"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { QuestionRunner } from "@/components/question-runner";
import { encodeInvite } from "@/lib/codes";
import { SCALES, getScale, scaleCode, type ScaleId } from "@/lib/scales";
import { emptyResponses, todayIso, type AssessmentRecord, type Draft } from "@/lib/scoring";
import { useAuth } from "@/lib/hooks/useAuth";
import { useAssessments } from "@/lib/hooks/useAssessments";
import { GenerateCodeDialog } from "./generate-code-dialog";
import { HomeopathyHistoryView } from "./homeopathy-history-view";
import { LibraryView } from "./library-view";
import { OnboardingDialog } from "./onboarding-dialog";
import { RecordsView } from "./records-view";
import { ReportView } from "./report-view";
import { WorkspaceView } from "./workspace-view";

type View = "workspace" | "records" | "library" | "homeopathy" | "report";
type ReportTarget = { kind: "draft" } | { kind: "record"; id: string };

const NAV: { id: Exclude<View, "report">; label: string }[] = [
  { id: "workspace", label: "Workspace" },
  { id: "homeopathy", label: "Homeopathy History" },
  { id: "records", label: "Scoring Records" },
  { id: "library", label: "Scale Library" },
];

function newDraft(scaleId: string = SCALES[0].id): Draft {
  return {
    caseName: "Demo case A",
    caseId: "DEMO-001",
    date: todayIso(),
    psychologist: "",
    scaleId,
    responses: emptyResponses(getScale(scaleId)),
    suggestions: {},
    note: "",
    clinicianNote: "",
    analysis: null,
    analysisReviewed: false,
    reportId: "",
    homeopathyHistory: {},
  };
}

function draftToRecord(draft: Draft, source: AssessmentRecord["source"] = "workspace"): Omit<AssessmentRecord, 'id' | 'created_at' | 'updated_at'> {
  // This matches the expected input for addRecord (camelCase - TS types)
  const scale = getScale(draft.scaleId);
  let raw = 0;
  draft.responses.forEach((v) => {
    if (v !== null && v !== undefined) {
      raw += v;
    }
  });

  let total = 0;
  let bandLabel = "";

  if (scale.subscales) {
    const subscores = scale.subscales.map((sub) => {
      const sum = sub.items.reduce((acc, n) => acc + (draft.responses[n - 1] ?? 0), 0);
      const score = sum * scale.multiplier;
      return { score };
    });
    total = subscores.reduce((a, sub) => a + sub.score, 0);
    const highest = subscores.reduce((a, b) => b.score > a.score ? b : a);
    const highestIndex = subscores.indexOf(highest);
    bandLabel = `${scale.subscales[highestIndex].name}: ${highest.score}`;
  } else {
    total = raw * scale.multiplier;
    const band = scale.bands.find(b => total >= b.min && total <= b.max) || scale.bands[scale.bands.length - 1];
    bandLabel = band.label;
  }

  return {
    caseName: draft.caseName,
    caseId: draft.caseId,
    date: draft.date,
    psychologist: draft.psychologist,
    scaleId: draft.scaleId,
    responses: draft.responses,
    suggestions: draft.suggestions,
    note: draft.note,
    clinicianNote: draft.clinicianNote,
    analysis: draft.analysis,
    analysisReviewed: draft.analysisReviewed,
    reportId: draft.reportId || `${scaleCode(scale)}-${Date.now()}`,
    homeopathyHistory: draft.homeopathyHistory,
    total,
    bandLabel,
    source,
    savedAt: new Date().toISOString(),
  };
}

export function WorkspaceApp() {
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();
  const { records, loading: recordsLoading, addRecord, deleteRecords, importRecords } = useAssessments();

  const [view, setView] = useState<View>("workspace");
  const [rawDraft, setRawDraft] = useState<Draft>(() => newDraft());
  const [psychEdited, setPsychEdited] = useState(false);
  const [report, setReport] = useState<ReportTarget>({ kind: "draft" });
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [selfTest, setSelfTest] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  const clinician = user?.email?.split('@')[0] || "Clinician";
  const draft: Draft = psychEdited ? rawDraft : { ...rawDraft, psychologist: clinician };
  const draftSaved = savedSnapshot === JSON.stringify(draft);

  function patch(p: Partial<Draft>) {
    if ("psychologist" in p) setPsychEdited(true);
    setRawDraft((d) => ({ ...d, ...p }));
  }

  function go(next: View) {
    setView(next);
    window.scrollTo({ top: 0 });
  }

  function openDraftReport() {
    if (!rawDraft.reportId) patch({ reportId: `${scaleCode(getScale(draft.scaleId))}-${Date.now()}` });
    setReport({ kind: "draft" });
    go("report");
  }

  async function saveDraft() {
    try {
      const record = draftToRecord(draft, "workspace");
      await addRecord(record);
      setSavedSnapshot(JSON.stringify(draft));
    } catch (e) {
      console.error("Failed to save:", e);
      alert("Failed to save record. Please try again.");
    }
  }

  function startSelfTest() {
    setSelfTest(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  function endSelfTest(responses?: number[]) {
    if (responses) patch({ responses, suggestions: {} });
    setSelfTest(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  async function handleSignOut() {
    await signOut();
    router.push("/login");
  }

  if (authLoading || recordsLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="animate-pulse text-muted">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null; // Middleware will redirect to login
  }

  if (selfTest) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-surface">
        <QuestionRunner scale={getScale(draft.scaleId)} onFinish={(r) => endSelfTest(r)} onExit={() => endSelfTest()} exitLabel="Exit self-test" />
      </div>
    );
  }

  const record: AssessmentRecord | undefined = report.kind === "record" ? records.find((r) => r.id === report.id) : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex min-h-12 w-full max-w-[1256px] flex-wrap items-center gap-x-5 px-6">
          <button type="button" onClick={() => go("workspace")} className="flex h-12 items-center gap-2" aria-label="Mindora — go to workspace">
            <svg aria-hidden viewBox="0 0 20 20" className="size-5">
              <circle cx="10" cy="10" r="8.5" fill="none" stroke="var(--color-brand)" strokeWidth="1.5" />
              <path d="M5.5 11.5c1.4-3 3.1-3 4.5 0s3.1 3 4.5 0" fill="none" stroke="var(--color-brand)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="font-serif text-[17px] text-text">Mindora</span>
          </button>

          <nav aria-label="Main" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto pb-2 min-[820px]:order-none min-[820px]:w-auto min-[820px]:pb-0">
            {NAV.map((n) => {
              const on = view === n.id || (n.id === "records" && view === "report" && report.kind === "record") || (n.id === "workspace" && view === "report" && report.kind === "draft");
              return (
                <button
                  key={n.id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => go(n.id)}
                  className={`h-8 shrink-0 rounded-control px-3 text-sm transition-colors ${on ? "bg-active font-medium text-text" : "text-muted hover:bg-raised hover:text-text"}`}
                >
                  {n.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden rounded-chip bg-raised px-2 py-1 text-xs text-muted ring-1 ring-border min-[820px]:inline">{clinician}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="h-8 rounded-control px-2.5 text-sm text-muted hover:bg-raised hover:text-text"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              aria-label="Help: replay the introduction"
              title="Help: replay the introduction"
              className="grid size-8 place-items-center rounded-full border border-control text-sm text-ink-soft hover:bg-raised"
            >
              ?
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1256px] flex-1 px-6 py-7">
        {view === "workspace" && (
          <WorkspaceView
            draft={draft}
            onChange={patch}
            onReport={openDraftReport}
            onSelfTest={startSelfTest}
            onGenerateCode={() =>
              setCode(encodeInvite({ s: draft.scaleId as ScaleId, c: draft.caseName.trim(), i: draft.caseId.trim(), d: draft.psychologist.trim() }))
            }
            onReset={() => {
              setRawDraft(newDraft(draft.scaleId));
              setPsychEdited(false);
              setSavedSnapshot(null);
            }}
          />
        )}

        {view === "records" && (
          <RecordsView
            records={records}
            onNew={() => go("workspace")}
            onView={(r) => {
              setReport({ kind: "record", id: r.id });
              go("report");
            }}
            onDelete={async (ids) => {
              await deleteRecords(ids);
            }}
            onImport={async (incoming) => {
              const count = await importRecords(incoming);
              alert(`Imported ${count} new records`);
              return count;
            }}
          />
        )}

        {view === "library" && <LibraryView />}

        {view === "homeopathy" && <HomeopathyHistoryView draft={draft} onChange={patch} />}

        {view === "report" &&
          (report.kind === "draft" ? (
            <ReportView report={draft} saved={draftSaved} onSave={saveDraft} onBack={() => go("workspace")} backLabel="Back to edit" />
          ) : record ? (
            <ReportView report={record} saved onBack={() => go("records")} backLabel="Back to records" />
          ) : (
            <div className="rounded-card border border-dashed border-control bg-surface px-6 py-16 text-center">
              <p className="font-serif text-2xl text-text">This record no longer exists</p>
              <button type="button" onClick={() => go("records")} className="mt-4 h-9 rounded-control bg-primary px-4 text-sm text-white">
                Back to records
              </button>
            </div>
          ))}
      </main>

      <footer className="no-print border-t border-border">
        <p className="mx-auto w-full max-w-[1256px] px-6 py-4 text-xs text-muted">
          Data stored in your Supabase project. Do not enter identifiable real case data.
        </p>
      </footer>

      <GenerateCodeDialog code={code} onClose={() => setCode(null)} />
      <OnboardingDialog
        open={tourOpen}
        onClose={() => {
          setTourOpen(false);
        }}
      />
    </div>
  );
}