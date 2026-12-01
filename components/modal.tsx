"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: React.ReactNode;
};

/** Native <dialog> with focus trapping, Esc and backdrop-click to close. */
export function Modal({ open, onClose, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby={labelledBy}
      className="no-print m-auto w-[min(92vw,30rem)] rounded-card border border-border bg-surface p-0 text-text shadow-2xl"
    >
      {open && <div className="p-6 sm:p-7">{children}</div>}
    </dialog>
  );
}
