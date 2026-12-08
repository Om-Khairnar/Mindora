"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";

const field =
  "mt-1.5 h-9 w-full rounded-control border border-control bg-surface px-3 text-sm text-text outline-none transition-shadow focus:border-brand focus:ring-3 focus:ring-brand/15";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, signInWithOAuth } = useAuth();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const displayName = String(data.get("displayName") ?? "").trim();

    if (!email || !password) {
      setError("Enter both email and password.");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        if (!displayName) {
          setError("Enter your display name.");
          setLoading(false);
          return;
        }
        // Use server action for signup to ensure organization is created
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, displayName }),
        });
        const result = await res.json();
        if (result.error) {
          throw new Error(result.error);
        }
        // Signup successful, redirect to app
        router.push("/app");
        router.refresh();
      } else {
        await signIn(email, password);
        const redirect = searchParams.get("redirect") || "/app";
        router.push(redirect);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
      {!isSignUp && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => signInWithOAuth("google")}
            disabled={loading}
            className="flex-1 h-9 rounded-control border border-control bg-surface text-sm text-text hover:bg-raised disabled:opacity-50"
          >
            <svg className="w-5 h-5 mr-2 inline" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Google
          </button>
          <button
            type="button"
            onClick={() => signInWithOAuth("github")}
            disabled={loading}
            className="flex-1 h-9 rounded-control border border-control bg-surface text-sm text-text hover:bg-raised disabled:opacity-50"
          >
            <svg className="w-5 h-5 mr-2 inline" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
            </svg>
            GitHub
          </button>
        </div>
      )}

      <label className="block text-xs font-medium text-ink-soft">
        Email
        <input
          name="email"
          type="email"
          autoComplete={isSignUp ? "email" : "username"}
          className={field}
          onChange={() => setError("")}
          disabled={loading}
        />
      </label>
      <label className="block text-xs font-medium text-ink-soft">
        Password
        <input
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          className={field}
          onChange={() => setError("")}
          disabled={loading}
        />
      </label>
      {isSignUp && (
        <label className="block text-xs font-medium text-ink-soft">
          Display Name
          <input
            name="displayName"
            autoComplete="name"
            className={field}
            onChange={() => setError("")}
            disabled={loading}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-xs text-sev-severe">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="h-9 w-full rounded-control bg-primary text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
      >
        {loading ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-xs text-muted">
        {isSignUp ? "Already have an account? " : "Don't have an account? "}
        <button
          type="button"
          onClick={() => { setIsSignUp(!isSignUp); setError(""); }}
          className="underline hover:text-text"
        >
          {isSignUp ? "Sign in" : "Create account"}
        </button>
      </p>
      <p className="text-center text-xs text-muted">
        Demo mode: any email/password works. No email confirmation required.
      </p>
    </form>
  );
}