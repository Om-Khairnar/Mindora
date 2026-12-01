import Link from "next/link";
import { Logo } from "@/components/logo";
import { SCALES } from "@/lib/scales";

const STEPS = [
  {
    title: "Enter or self-test",
    body: "Paste a clinical note to extract suggested answers for each item, or hand the device to the client for guided self-administration.",
  },
  {
    title: "Psychologist verifies",
    body: "Every suggestion carries note evidence and a confidence level. Confirm or change each item, with live scores against clinical cutoffs.",
  },
  {
    title: "AI-assisted report",
    body: "AI organises key findings, functional impact and risk considerations with evidence. Nothing enters the report until you have reviewed it.",
  },
];

const PILLARS = [
  {
    title: "Clinician in the loop",
    body: "Suggestions are never final. Every score, finding and sentence in the report is confirmed by the psychologist.",
  },
  {
    title: "Traceable evidence",
    body: "Each extracted answer links back to the sentence in the note it came from, so the reasoning is auditable.",
  },
  {
    title: "Demo-stage notice",
    body: "This is a local demo. Data stays in your browser — do not enter identifiable real case information.",
  },
];

function SignInCta({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <Link
        href="/login"
        className="inline-flex h-11 items-center rounded-control bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand-deep"
      >
        Sign in to the platform
      </Link>
      <p className="mt-3 text-xs text-muted">For qualified psychologists · accounts issued by your administrator</p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 w-full max-w-[1256px] items-center justify-between px-6">
          <Logo />
          <Link href="/login" className="rounded-control border border-control px-3.5 py-1.5 text-sm text-text hover:bg-raised">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-[1256px] gap-12 px-6 pb-20 pt-16 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:pt-24">
          <div>
            <p className="mb-5 text-sm font-medium text-brand">Mindora Scoring Platform</p>
            <h1 className="max-w-2xl font-serif text-5xl leading-[1.05] tracking-tight text-text sm:text-6xl">
              Score validated scales with evidence you can audit.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              A scale-scoring workspace for psychologists in Hong Kong. Enter a clinical note or hand the device to the
              client, verify every item, then let AI help assemble an auditable scoring report.
            </p>
            <SignInCta className="mt-9" />
          </div>

          <figure aria-hidden className="hidden self-end rounded-card border border-border bg-raised p-5 md:block">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>PHQ-9 · Live scoring</span>
              <span className="font-mono">9 / 9</span>
            </div>
            <div className="mt-4 flex items-end gap-3">
              <span className="font-serif text-6xl leading-none text-text">12</span>
              <span className="mb-1 font-mono text-sm text-muted">/ 27</span>
              <span className="mb-1.5 ml-auto rounded-chip bg-sev-moderate-bg px-2 py-0.5 text-xs font-medium text-sev-moderate">Moderate</span>
            </div>
            <div className="mt-5 flex h-2 gap-px overflow-hidden rounded-full">
              <span className="w-[15%] bg-sev-minimal-accent opacity-35" />
              <span className="w-[18%] bg-sev-mild-accent opacity-35" />
              <span className="w-[18%] bg-sev-moderate-accent" />
              <span className="w-[18%] bg-sev-high-accent opacity-35" />
              <span className="flex-1 bg-sev-severe-accent opacity-35" />
            </div>
            <div className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex items-start justify-between gap-4">
                <span className="text-ink-soft">1 · Little interest or pleasure</span>
                <span className="shrink-0 rounded-chip bg-surface px-1.5 font-mono text-xs text-brand ring-1 ring-border">Suggested 90%</span>
              </div>
              <p className="border-l-2 border-chart-3 pl-3 text-xs italic text-muted">“…little interest in daily activities nearly every day.”</p>
            </div>
          </figure>
        </section>

        <section className="border-y border-border bg-ground">
          <div className="mx-auto w-full max-w-[1256px] px-6 py-20">
            <h2 className="font-serif text-3xl text-text">From data to report in three steps</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-card border border-border bg-surface p-6">
                  <span className="grid size-7 place-items-center rounded-full bg-brand font-mono text-xs text-white">{i + 1}</span>
                  <h3 className="mt-5 text-base font-semibold text-text">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1256px] px-6 py-20">
          <h2 className="font-serif text-3xl text-text">Four screening workhorses</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SCALES.map((s) => (
              <li key={s.id} className="flex flex-col rounded-card border border-border p-5">
                <span className="text-lg font-semibold text-text">{s.name}</span>
                <span className="mt-1 text-sm text-muted">{s.fullName}</span>
                <span className="mt-6 font-mono text-sm text-ink-soft">
                  {s.items.length} items · 0–{s.max}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted">Verify the validated version for your region and language before clinical use.</p>
        </section>

        <section className="border-t border-border bg-ground">
          <div className="mx-auto w-full max-w-[1256px] px-6 py-20">
            <h2 className="font-serif text-3xl text-text">Why you can trust it</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3">
              {PILLARS.map((p) => (
                <div key={p.title} className="border-t-2 border-brand pt-5">
                  <h3 className="text-base font-semibold text-text">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-brand-deep text-white">
          <div className="mx-auto flex w-full max-w-[1256px] flex-wrap items-center justify-between gap-6 px-6 py-16">
            <h2 className="font-serif text-3xl">Ready to begin</h2>
            <Link href="/login" className="inline-flex h-11 items-center rounded-control bg-white px-5 text-sm font-medium text-brand-deep hover:bg-white/90">
              Sign in to the platform
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1256px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-muted">
          <span>© {2026} Mindora</span>
          <Link href="/refer" className="hover:text-text">
            Have a self-test code?
          </Link>
        </div>
      </footer>
    </div>
  );
}
