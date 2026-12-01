"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { QuestionRunner } from "@/components/question-runner";
import { CODE_VALID_DAYS, decodeInvite, expiresAt, type InviteCode } from "@/lib/codes";
import { getScale } from "@/lib/scales";
import { todayIso } from "@/lib/scoring";
import { makeRecord, recordStore } from "@/lib/store";

type Stage = { kind: "enter" } | { kind: "confirm"; invite: InviteCode } | { kind: "run"; invite: InviteCode } | { kind: "done" };

export function ReferFlow() {
  const params = useSearchParams();
  const [code, setCode] = useState(() => params.get("code") ?? "");
  const [error, setError] = useState("");
  const [stage, setStage] = useState<Stage>({ kind: "enter" });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = decodeInvite(code);
    if (!result.ok) {
      setError(
        result.reason === "expired"
          ? `This code has expired. Codes are valid for ${CODE_VALID_DAYS} days — ask your psychologist for a new one.`
          : "That code isn’t valid. Check it with your psychologist and try again.",
      );
      return;
    }
    setError("");
    setStage({ kind: "confirm", invite: result.invite });
  }

  function finish(invite: InviteCode, responses: number[]) {
    recordStore.add(
      makeRecord(
        {
          caseName: invite.c,
          caseId: invite.i,
          psychologist: invite.d,
          date: todayIso(),
          scaleId: invite.s,
          responses,
          suggestions: {},
          note: "",
          clinicianNote: "",
          analysis: null,
          analysisReviewed: false,
          reportId: "",
        },
        "self-test",
      ),
    );
    setStage({ kind: "done" });
  }

  if (stage.kind === "run") {
    const scale = getScale(stage.invite.s);
    return (
      <div className="flex flex-1 flex-col">
        <QuestionRunner
          scale={scale}
          exitLabel="Back"
          finishLabel="Submit"
          onExit={() => setStage({ kind: "confirm", invite: stage.invite })}
          onFinish={(r) => finish(stage.invite, r)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-14 w-full max-w-[1256px] items-center justify-between px-6">
        <Logo tagline={false} />
        <span className="text-xs text-muted">Client self-test</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-20">
        <div className="w-full max-w-md rounded-card border border-border bg-surface px-7 py-8 shadow-sm">
          {stage.kind === "enter" && (
            <form onSubmit={submit} noValidate>
              <h1 className="font-serif text-2xl text-text">Self-test invitation</h1>
              <p className="mt-2 text-sm text-muted">Enter the self-test code your psychologist gave you.</p>
              <label htmlFor="code" className="mt-6 block text-xs font-medium text-ink-soft">
                Access code
              </label>
              <textarea
                id="code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError("");
                }}
                rows={3}
                spellCheck={false}
                autoComplete="off"
                placeholder="N1.…"
                aria-invalid={!!error}
                aria-describedby={error ? "code-error" : undefined}
                className="mt-1.5 w-full resize-none rounded-control border border-control bg-surface p-3 font-mono text-xs text-text outline-none focus:border-brand focus:ring-3 focus:ring-brand/15"
              />
              {error && (
                <p id="code-error" role="alert" className="mt-2 text-xs text-sev-severe">
                  {error}
                </p>
              )}
              <button type="submit" disabled={!code.trim()} className="mt-5 h-9 w-full rounded-control bg-primary text-sm font-medium text-white disabled:opacity-30">
                Begin
              </button>
            </form>
          )}

          {stage.kind === "confirm" &&
            (() => {
              const { invite } = stage;
              const scale = getScale(invite.s);
              const rows: [string, string][] = [
                ["Name", invite.c || "—"],
                ["Case ID", invite.i || "—"],
                ["Psychologist", invite.d || "—"],
                ["Scale", `${scale.name} · ${scale.items.length} items`],
              ];
              return (
                <div>
                  <h1 className="font-serif text-2xl text-text">Before you begin</h1>
                  <dl className="mt-6 divide-y divide-rule border-y border-rule text-sm">
                    {rows.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-2.5">
                        <dt className="text-muted">{k}</dt>
                        <dd className="text-right font-medium text-text">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 text-sm leading-relaxed text-ink-soft">{scale.selfRecall}</p>
                  <p className="mt-3 text-xs text-muted">
                    This code is valid for {CODE_VALID_DAYS} days (until {expiresAt(invite).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}).
                  </p>
                  <div className="mt-6 flex gap-2">
                    <button type="button" onClick={() => setStage({ kind: "run", invite })} className="h-9 flex-1 rounded-control bg-primary text-sm font-medium text-white">
                      Start self-test
                    </button>
                    <button type="button" onClick={() => setStage({ kind: "enter" })} className="h-9 rounded-control border border-control px-4 text-sm text-text hover:bg-raised">
                      Back
                    </button>
                  </div>
                </div>
              );
            })()}

          {stage.kind === "done" && (
            <div>
              <h1 className="font-serif text-2xl text-text">Thank you</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Your answers have been submitted to your psychologist. You can close this page now — they will go
                through the results with you.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
