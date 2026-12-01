import { SeverityPill } from "@/components/charts";
import { SCALES } from "@/lib/scales";

export function LibraryView() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-text">Scale library</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Scoring rules, severity cutoffs and references for each instrument. Verify the validated version for your
          region and language before clinical use.
        </p>
      </div>

      <nav aria-label="Scales" className="flex flex-wrap gap-1.5">
        {SCALES.map((s) => (
          <a key={s.id} href={`#lib-${s.id}`} className="h-8 rounded-full border border-border bg-surface px-3.5 text-sm leading-8 text-ink-soft hover:bg-raised">
            {s.name}
          </a>
        ))}
      </nav>

      {SCALES.map((s) => (
        <article key={s.id} id={`lib-${s.id}`} className="scroll-mt-20 rounded-card border border-border bg-surface">
          <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-rule px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-text">{s.name}</h2>
              <p className="text-sm text-muted">{s.fullName}</p>
            </div>
            <p className="font-mono text-xs text-muted">
              {s.items.length} items · 0–{s.options[s.options.length - 1].value} per item · total 0–{s.max}
            </p>
          </header>

          <div className="grid gap-8 p-6 lg:grid-cols-2">
            <div className="space-y-6">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Recall prompt</h3>
                <p className="mt-2 text-sm text-ink-soft">{s.recall}</p>
              </section>
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Answer options</h3>
                <ul className="mt-2 grid grid-cols-2 gap-1 text-sm text-ink-soft">
                  {s.options.map((o) => (
                    <li key={o.value}>
                      <span className="mr-2 font-mono text-muted">{o.value}</span>
                      {o.label}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Scoring rules</h3>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-soft">
                  {s.rules.map((r) => (
                    <li key={r} className="flex gap-2">
                      <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-brand" />
                      {r}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="space-y-6">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Severity cutoffs</h3>
                {s.subscales ? (
                  <table className="mt-2 w-full text-sm">
                    <thead className="border-b border-border text-xs text-muted">
                      <tr>
                        <th className="py-2 text-left font-medium">Band</th>
                        {s.subscales.map((sub) => (
                          <th key={sub.id} className="py-2 text-right font-medium">
                            {sub.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule">
                      {s.subscales[0].bands.map((b, i) => (
                        <tr key={b.label}>
                          <td className="py-2">
                            <SeverityPill tone={b.tone}>{b.label}</SeverityPill>
                          </td>
                          {s.subscales!.map((sub) => (
                            <td key={sub.id} className="py-2 text-right font-mono text-ink-soft">
                              {sub.bands[i].min}–{sub.bands[i].max}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="mt-2 w-full text-sm">
                    <tbody className="divide-y divide-rule border-y border-rule">
                      {s.bands.map((b) => (
                        <tr key={b.label}>
                          <td className="w-28 py-2 font-mono text-ink-soft">
                            {b.min}–{b.max}
                          </td>
                          <td className="py-2">
                            <SeverityPill tone={b.tone}>{b.label}</SeverityPill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Reference</h3>
                <p className="mt-2 text-sm italic leading-relaxed text-ink-soft">{s.citation}</p>
                <a href={s.reference} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block break-all text-sm text-chart-3 underline-offset-2 hover:underline">
                  {s.reference.replace(/^https?:\/\//, "")} ↗
                </a>
              </section>
            </div>
          </div>

          <details className="group border-t border-rule">
            <summary className="cursor-pointer list-none px-6 py-3 text-sm text-ink-soft hover:bg-raised">
              <span className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>
              All {s.items.length} items
            </summary>
            <ol className="divide-y divide-rule border-t border-rule text-sm">
              {s.items.map((item, i) => (
                <li key={i} className="flex gap-3 px-6 py-2">
                  <span className="w-5 shrink-0 font-mono text-xs text-muted">{i + 1}</span>
                  <span className="flex-1 text-text">{item.text}</span>
                  {item.subscale && <span className="text-xs capitalize text-muted">{item.subscale}</span>}
                </li>
              ))}
            </ol>
          </details>
        </article>
      ))}
    </div>
  );
}
