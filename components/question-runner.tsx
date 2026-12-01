"use client";

import { useEffect, useState } from "react";
import type { Scale } from "@/lib/scales";
import type { Responses } from "@/lib/scoring";

type Props = {
  scale: Scale;
  initial?: Responses;
  onFinish: (responses: number[]) => void;
  onExit?: () => void;
  exitLabel?: string;
  finishLabel?: string;
};

/** Distraction-free, one-question-at-a-time administration. */
export function QuestionRunner({ scale, initial, onFinish, onExit, exitLabel = "Exit", finishLabel = "Finish" }: Props) {
  const [responses, setResponses] = useState<Responses>(() => initial ?? scale.items.map(() => null));
  const [index, setIndex] = useState(() => {
    const open = (initial ?? []).findIndex((r) => r === null);
    return open === -1 ? 0 : open;
  });

  const total = scale.items.length;
  const answered = responses.filter((r) => r !== null).length;
  const remaining = total - answered;
  const allDone = remaining === 0;

  function choose(value: number) {
    const next = [...responses];
    next[index] = value;
    setResponses(next);
    if (index < total - 1) window.setTimeout(() => setIndex((i) => Math.min(i + 1, total - 1)), 160);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      const n = Number(e.key);
      if (e.key.length === 1 && Number.isInteger(n) && scale.options.some((o) => o.value === n)) {
        e.preventDefault();
        choose(n);
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "ArrowRight" && responses[index] !== null) {
        setIndex((i) => Math.min(i + 1, total - 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex min-h-full flex-1 flex-col bg-surface">
      <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <span className="text-sm font-medium text-ink-soft">{scale.name}</span>
        {onExit && (
          <button type="button" onClick={onExit} className="rounded-control px-3 py-1.5 text-sm text-muted hover:bg-raised hover:text-text">
            {exitLabel}
          </button>
        )}
      </header>

      <div className="px-5 sm:px-8">
        <div className="mb-2 flex justify-between font-mono text-xs text-muted">
          <span>
            {index + 1} / {total}
          </span>
          <span>{remaining === 0 ? "All answered" : `${remaining} remaining`}</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-active" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}>
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-10">
        <p className="text-sm text-muted">{scale.selfRecall}</p>
        <h2 key={index} className="mt-4 font-serif text-2xl leading-snug text-text sm:text-3xl" aria-live="polite">
          {scale.items[index].text}
        </h2>
        <fieldset className="mt-8">
          <legend className="sr-only">{scale.items[index].text}</legend>
          <div className="grid gap-2">
            {scale.options.map((opt) => {
              const on = responses[index] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-14 cursor-pointer items-center justify-between rounded-card border px-5 text-base transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand ${
                    on ? "border-brand bg-brand text-white" : "border-border bg-surface hover:border-control hover:bg-raised"
                  }`}
                >
                  <input type="radio" name={`q-${index}`} checked={on} onChange={() => choose(opt.value)} className="sr-only" />
                  <span>{opt.label}</span>
                  <span className={`font-mono text-sm ${on ? "text-white/70" : "text-muted"}`}>{opt.value}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </main>

      <footer className="flex items-center justify-between gap-4 border-t border-rule px-5 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(i - 1, 0))}
          disabled={index === 0}
          className="rounded-control px-4 py-2 text-sm text-ink-soft hover:bg-raised disabled:opacity-30"
        >
          ← Previous
        </button>
        {allDone ? (
          <button type="button" onClick={() => onFinish(responses as number[])} className="rounded-control bg-primary px-5 py-2 text-sm font-medium text-white">
            {finishLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(i + 1, total - 1))}
            disabled={responses[index] === null || index === total - 1}
            className="rounded-control px-4 py-2 text-sm text-ink-soft hover:bg-raised disabled:opacity-30"
          >
            Next →
          </button>
        )}
      </footer>
    </div>
  );
}
