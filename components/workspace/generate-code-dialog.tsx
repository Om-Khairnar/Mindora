"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { CODE_VALID_DAYS } from "@/lib/codes";

export function GenerateCodeDialog({ code, onClose }: { code: string | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
  }

  function close() {
    setCopied(false);
    onClose();
  }

  return (
    <Modal open={!!code} onClose={close} labelledBy="code-title">
      <h2 id="code-title" className="font-serif text-2xl text-text">
        Self-test code created
      </h2>
      <p className="mt-4 break-all rounded-control border border-border bg-raised p-3 font-mono text-xs leading-relaxed text-text select-all">{code}</p>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">
        The client opens <span className="font-mono">/refer</span> and enters this code to start. Valid for {CODE_VALID_DAYS} days.
        The completed record appears in your Scoring Records (same browser).
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={close} className="h-9 rounded-control border border-control px-4 text-sm text-text hover:bg-raised">
          Close
        </button>
        <button type="button" onClick={copy} className="h-9 min-w-20 rounded-control bg-primary px-4 text-sm font-medium text-white">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </Modal>
  );
}
