import Link from "next/link";

export function Logo({ href = "/", tagline = true, className = "" }: { href?: string; tagline?: boolean; className?: string }) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-2 ${className}`} aria-label="Mindora home">
      <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
        <circle cx="10" cy="10" r="8.5" fill="none" stroke="var(--color-brand)" strokeWidth="1.5" />
        <path d="M5.5 11.5c1.4-3 3.1-3 4.5 0s3.1 3 4.5 0" fill="none" stroke="var(--color-brand)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="font-serif text-[17px] leading-none tracking-tight text-text">Mindora</span>
      {tagline && <small className="hidden text-xs text-muted sm:inline">Clinical scoring</small>}
    </Link>
  );
}
