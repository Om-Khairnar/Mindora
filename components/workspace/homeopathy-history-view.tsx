"use client";

import { Card } from "./ai-card";
import { type Draft } from "@/lib/scoring";
import { type HomeopathyHistory } from "@/lib/scoring";

const textarea =
  "mt-1.5 w-full rounded-control border border-control bg-surface p-3 text-sm text-text outline-none transition-shadow focus:border-brand focus:ring-3 focus:ring-brand/15 resize-y";

export function HomeopathyHistoryView({ draft, onChange }: { draft: Draft; onChange: (patch: Partial<Draft>) => void }) {
  const h = draft.homeopathyHistory ?? {};

  function update(field: keyof HomeopathyHistory, value: string) {
    onChange({ homeopathyHistory: { ...h, [field]: value } });
  }

  const fields: { key: keyof HomeopathyHistory; label: string; placeholder: string; rows?: number }[] = [
    { key: "chiefComplaint", label: "Chief complaint / Presenting symptoms", placeholder: "Main reason for consultation..." },
    { key: "historyOfPresentIllness", label: "History of present illness", placeholder: "Onset, duration, progression, character of symptoms...", rows: 4 },
    { key: "pastMedicalHistory", label: "Past medical history", placeholder: "Major illnesses, surgeries, hospitalizations...", rows: 3 },
    { key: "familyHistory", label: "Family history", placeholder: "Hereditary conditions, family illnesses...", rows: 3 },
    { key: "personalHistory", label: "Personal history", placeholder: "Birth, development, occupation, lifestyle, habits...", rows: 3 },
    { key: "previousHomeopathicTreatment", label: "Previous homeopathic treatment", placeholder: "Remedies taken, potencies, response, duration...", rows: 3 },
    { key: "allergies", label: "Allergies / Drug reactions", placeholder: "Known allergies, adverse drug reactions...", rows: 2 },
    { key: "currentMedications", label: "Current medications", placeholder: "All current medications including supplements...", rows: 2 },
    { key: "physicalExamination", label: "General physical examination", placeholder: "Vitals, relevant physical findings...", rows: 3 },
    { key: "mentalEmotionalState", label: "Mental / emotional state", placeholder: "Mood, affect, temperament, fears, dreams...", rows: 3 },
    { key: "modalities", label: "Modalities (aggravation / amelioration)", placeholder: "What makes symptoms better or worse (time, weather, position, food, etc.)...", rows: 3 },
    { key: "otherNotes", label: "Other relevant notes", placeholder: "Any additional information...", rows: 2 },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-text">Homeopathy medical history</h1>
        <p className="mt-1 text-sm text-muted">Record the complete homeopathic case history for this patient.</p>
      </div>

      <Card id="homeopathy-history" title="Case history" aside={<span className="rounded-chip bg-sev-mild-bg px-1.5 py-0.5 text-[11px] text-sev-mild">Optional</span>}>
        <div className="space-y-4">
          {fields.map((f) => (
            <label key={f.key} className="block text-xs font-medium text-ink-soft">
              {f.label}
              <textarea
                value={h[f.key] ?? ""}
                onChange={(e) => update(f.key, e.target.value)}
                rows={f.rows ?? 2}
                placeholder={f.placeholder}
                className={textarea}
              />
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
}