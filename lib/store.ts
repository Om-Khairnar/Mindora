"use client";

import { useSyncExternalStore } from "react";
import { getScale, scaleCode, type ScaleId } from "./scales";
import { scoreResponses, type AssessmentRecord, type Draft } from "./scoring";

const RECORDS_KEY = "mindora.records.v2";
const SEEDED_KEY = "mindora.seeded.v1";
const SESSION_KEY = "mindora.session.v1";
const TOUR_KEY = "mindora.tour.v1";

export const DEFAULT_PSYCHOLOGIST = "Dr. Chan";

/* ---------- tiny external-store helper ---------- */

function createStore<T>(readFn: () => T, serverValue: T) {
  let cache: { value: T } | null = null;
  const listeners = new Set<() => void>();
  const get = () => (cache ??= { value: readFn() }).value;
  const notify = () => {
    cache = null;
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = () => notify();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };
  const use = () => useSyncExternalStore(subscribe, get, () => serverValue);
  return { get, notify, use };
}

/* ---------- records ---------- */

export function makeRecord(
  draft: Draft,
  source: AssessmentRecord["source"],
  now = Date.now(),
): AssessmentRecord {
  const scale = getScale(draft.scaleId);
  const s = scoreResponses(scale, draft.responses);
  return {
    ...draft,
    reportId: draft.reportId || `${scaleCode(scale)}-${now}`,
    id: crypto.randomUUID(),
    total: s.total,
    bandLabel: s.bandLabel,
    savedAt: new Date(now).toISOString(),
    source,
  };
}

function seed(): AssessmentRecord[] {
  const now = Date.now();
  const day = 86400000;
  const iso = (offsetDays: number) => new Date(now - offsetDays * day).toISOString().slice(0, 10);
  const base = {
    caseName: "Demo case A",
    caseId: "DEMO-001",
    psychologist: DEFAULT_PSYCHOLOGIST,
    suggestions: {},
    note: "",
    clinicianNote: "",
    analysis: null,
    analysisReviewed: false,
    reportId: "",
  };
  const mk = (scaleId: ScaleId, responses: number[], offset: number, i: number) =>
    makeRecord({ ...base, scaleId, responses, date: iso(offset) }, "workspace", now - offset * day + i);
  return [
    mk("phq9", [1, 1, 1, 1, 0, 0, 1, 0, 0], 0, 3),
    mk("gad7", [2, 2, 1, 1, 0, 1, 0], 14, 2),
    mk("phq9", [2, 2, 1, 2, 1, 1, 2, 0, 0], 14, 1),
    mk("phq9", [3, 2, 2, 2, 1, 1, 3, 1, 0], 28, 0),
  ];
}

function readRecords(): AssessmentRecord[] {
  try {
    if (!localStorage.getItem(SEEDED_KEY)) {
      localStorage.setItem(SEEDED_KEY, "1");
      if (!localStorage.getItem(RECORDS_KEY)) localStorage.setItem(RECORDS_KEY, JSON.stringify(seed()));
    }
    const raw = localStorage.getItem(RECORDS_KEY);
    return raw ? (JSON.parse(raw) as AssessmentRecord[]) : [];
  } catch {
    return [];
  }
}

const EMPTY: AssessmentRecord[] = [];
const records = createStore(readRecords, EMPTY);

function writeRecords(next: AssessmentRecord[]) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  records.notify();
}

export const useRecords = records.use;

export const recordStore = {
  add(record: AssessmentRecord) {
    writeRecords([record, ...records.get()]);
  },
  remove(ids: string[]) {
    const set = new Set(ids);
    writeRecords(records.get().filter((r) => !set.has(r.id)));
  },
  /** Merges by id; returns the number of new records added. */
  import(incoming: unknown[]): number {
    const current = records.get();
    const known = new Set(current.map((r) => r.id));
    const fresh = incoming.filter(
      (r): r is AssessmentRecord =>
        !!r &&
        typeof r === "object" &&
        typeof (r as AssessmentRecord).id === "string" &&
        typeof (r as AssessmentRecord).scaleId === "string" &&
        Array.isArray((r as AssessmentRecord).responses) &&
        !known.has((r as AssessmentRecord).id),
    );
    writeRecords([...fresh, ...current]);
    return fresh.length;
  },
};

/* ---------- session (local demo, no real auth) ---------- */

const session = createStore<string | null>(() => localStorage.getItem(SESSION_KEY), null);
export const useSessionName = session.use;

export function signIn(name: string) {
  localStorage.setItem(SESSION_KEY, name);
  session.notify();
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
  session.notify();
}

/* ---------- onboarding ---------- */

const tour = createStore(() => localStorage.getItem(TOUR_KEY) === "1", true);
export const useTourSeen = tour.use;

export function markTourSeen() {
  localStorage.setItem(TOUR_KEY, "1");
  tour.notify();
}
