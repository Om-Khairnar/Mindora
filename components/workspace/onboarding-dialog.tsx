"use client";

import { Modal } from "@/components/modal";

const STEPS = [
  "Paste a clinical note to extract suggested answers, or press Client self-test to hand the device over.",
  "Verify each answer; the score and band update live.",
  "Optionally run the AI analysis, review it, then generate the report.",
];

export function OnboardingDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="tour-title">
      <h2 id="tour-title" className="font-serif text-2xl text-text">
        Welcome to Mindora
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        An assessment takes three steps: enter a note or let the client self-test, verify every item, then generate a
        printable scoring report. AI analysis is optional and everything it produces is reviewed by you.
      </p>
      <ol className="mt-6 space-y-3">
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-3 text-sm text-text">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand font-mono text-[11px] text-white">{i + 1}</span>
            <span className="pt-0.5 leading-relaxed">{s}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onClose} autoFocus className="mt-7 h-10 w-full rounded-control bg-primary text-sm font-medium text-white">
        Get started
      </button>
    </Modal>
  );
}
