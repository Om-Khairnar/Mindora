import type { Band, Scale, Tone } from "@/lib/scales";
import { TONE, bandFor, type ScoreResult } from "@/lib/scoring";

export function SeverityPill({ tone, children, className = "" }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-chip px-2 py-0.5 text-xs font-medium ${TONE[tone].bg} ${TONE[tone].text} ${className}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${TONE[tone].dot}`} />
      {children}
    </span>
  );
}

type Ring = { label: string; value: number; max: number; tone: Tone };

/** Concentric progress rings — one for single-score scales, three for DASS-21. */
export function GaugeRings({ rings, size = 132 }: { rings: Ring[]; size?: number }) {
  const stroke = rings.length > 1 ? 9 : 11;
  const gap = 4;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={rings.map((r) => `${r.label} ${r.value} of ${r.max}`).join(", ")}>
      {rings.map((r, i) => {
        const radius = size / 2 - stroke / 2 - i * (stroke + gap);
        const c = 2 * Math.PI * radius;
        const pct = r.max ? Math.min(r.value / r.max, 1) : 0;
        return (
          <g key={r.label} transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-active)" strokeWidth={stroke} />
            {pct > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={TONE[r.tone].accent}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={`${pct * c} ${c}`}
                className="transition-[stroke-dasharray] duration-500"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Segmented threshold bar with a position marker. */
export function ScoreBandBar({ bands, value, label }: { bands: Band[]; value: number; label?: string }) {
  const max = bands[bands.length - 1].max;
  const pct = (v: number) => (v / max) * 100;
  const current = bandFor(bands, value);
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="font-medium text-ink-soft">{label}</span>
          <span className="font-mono text-muted">
            {value} / {max}
          </span>
        </div>
      )}
      <div className="relative">
        <div className="flex h-2 gap-px overflow-hidden rounded-full">
          {bands.map((b) => (
            <div
              key={b.label}
              className={`h-full ${TONE[b.tone].dot} ${b === current ? "" : "opacity-35"}`}
              style={{ width: `${pct(b.max - b.min + (b.min === 0 ? 0 : 1))}%` }}
            />
          ))}
        </div>
        <div
          aria-hidden
          className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-text ring-2 ring-surface transition-[left] duration-500"
          style={{ left: `${Math.min(pct(value), 100)}%` }}
        />
      </div>
      <div className="relative mt-1 h-3 font-mono text-[10px] text-muted">
        {bands.map((b) => (
          <span key={b.label} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: `${pct(b.min)}%` }}>
            {b.min}
          </span>
        ))}
        <span className="absolute right-0">{max}</span>
      </div>
    </div>
  );
}

export function ScoreBands({ scale, score }: { scale: Scale; score: ScoreResult }) {
  if (scale.subscales && score.subscores) {
    return (
      <div className="space-y-4">
        {scale.subscales.map((sub, i) => (
          <ScoreBandBar key={sub.id} bands={sub.bands} value={score.subscores![i].score} label={sub.name} />
        ))}
      </div>
    );
  }
  return <ScoreBandBar bands={scale.bands} value={score.total} />;
}

/** Horizontal frequency bars, one per answer option. */
export function Distribution({ scale, score, compact = false }: { scale: Scale; score: ScoreResult; compact?: boolean }) {
  const peak = Math.max(1, ...score.distribution);
  return (
    <div className="space-y-1.5" role="img" aria-label={`Response distribution: ${scale.options.map((o, i) => `${o.label} ${score.distribution[i]}`).join(", ")}`}>
      {scale.options.map((o, i) => (
        <div key={o.value} className="grid grid-cols-[auto_minmax(0,1fr)_1.5rem] items-center gap-2 text-xs">
          <span className={`font-mono text-muted ${compact ? "w-3" : "w-24 truncate font-sans"}`}>{compact ? o.value : o.short}</span>
          <span className="h-2 rounded-full bg-active">
            <span
              className="block h-full rounded-full bg-chart-1 transition-[width] duration-500"
              style={{ width: `${(score.distribution[i] / peak) * 100}%` }}
            />
          </span>
          <span className="text-right font-mono tabular-nums text-ink-soft">{score.distribution[i]}</span>
        </div>
      ))}
    </div>
  );
}

type Point = { date: string; total: number; savedAt?: string };

/** Score trajectory with dashed cutoff lines. */
export function TrendChart({ scale, points }: { scale: Scale; points: Point[] }) {
  const W = 560;
  const H = 200;
  const pad = { l: 34, r: 20, t: 18, b: 26 };
  const inset = 18;
  const max = scale.max;
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date) || (a.savedAt ?? "").localeCompare(b.savedAt ?? ""));
  const innerW = W - pad.l - pad.r - inset * 2;
  const x = (i: number) => pad.l + inset + (sorted.length <= 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const cutoffs = scale.bands.slice(1);
  const path = sorted.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.total)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${scale.name} score trend`}>
      <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="var(--color-border)" />
      <text x={pad.l - 8} y={y(0) + 3} textAnchor="end" className="fill-muted font-mono text-[9px]">0</text>
      <text x={pad.l - 8} y={y(max) + 3} textAnchor="end" className="fill-muted font-mono text-[9px]">{max}</text>
      {cutoffs.map((b) => (
        <g key={b.label}>
          <line x1={pad.l} x2={W - pad.r} y1={y(b.min)} y2={y(b.min)} stroke={TONE[b.tone].accent} strokeDasharray="4 4" strokeOpacity={0.6} />
          <text x={pad.l - 8} y={y(b.min) + 3} textAnchor="end" className="fill-muted font-mono text-[9px]">{b.min}</text>
          <text x={W - pad.r} y={y(b.min) - 4} textAnchor="end" className="fill-muted text-[9px]">{b.label}</text>
        </g>
      ))}
      {sorted.length > 1 && <path d={path} fill="none" stroke="var(--color-chart-3)" strokeWidth={2} strokeLinejoin="round" />}
      {sorted.map((p, i) => (
        <g key={`${p.date}-${i}`}>
          <circle cx={x(i)} cy={y(p.total)} r={4} fill="var(--color-surface)" stroke="var(--color-chart-3)" strokeWidth={2} />
          <text x={x(i)} y={y(p.total) - 9} textAnchor="middle" className="fill-text font-mono text-[10px]">{p.total}</text>
          <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted font-mono text-[9px]">{p.date.slice(5)}</text>
        </g>
      ))}
    </svg>
  );
}
