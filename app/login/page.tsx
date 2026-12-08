import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[380px]">
        <div className="rounded-card border border-border bg-surface px-7 py-8 shadow-sm">
          <h1 className="font-serif text-2xl text-text">Mindora</h1>
          <p className="mt-5 text-sm font-semibold text-text">Sign in</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Enter your username and password to use the clinical scoring workspace.
          </p>
          <Suspense fallback={<div className="animate-pulse h-64" />}>
            <LoginForm />
          </Suspense>
        </div>
        <div className="mt-5 flex items-center justify-between px-1 text-xs text-muted">
          <span>Local demo</span>
          <Link href="/" className="hover:text-text">
            ← Back
          </Link>
          <Link href="/refer" className="hover:text-text">
            Self-test code
          </Link>
        </div>
      </div>
    </main>
  );
}
