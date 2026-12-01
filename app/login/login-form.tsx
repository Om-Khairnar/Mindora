"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "@/lib/store";

const field =
  "mt-1.5 h-9 w-full rounded-control border border-control bg-surface px-3 text-sm text-text outline-none transition-shadow focus:border-brand focus:ring-3 focus:ring-brand/15";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const username = String(data.get("username") ?? "").trim();
    if (!username || !String(data.get("password") ?? "")) {
      setError("Enter both your username and password.");
      return;
    }
    // Local demo: no credential check yet. The username becomes the session's psychologist name.
    signIn(username);
    router.push("/app");
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
      <label className="block text-xs font-medium text-ink-soft">
        Username
        <input name="username" autoComplete="username" className={field} onChange={() => setError("")} />
      </label>
      <label className="block text-xs font-medium text-ink-soft">
        Password
        <input name="password" type="password" autoComplete="current-password" className={field} onChange={() => setError("")} />
      </label>
      {error && (
        <p role="alert" className="text-xs text-sev-severe">
          {error}
        </p>
      )}
      <button type="submit" className="h-9 w-full rounded-control bg-primary text-sm font-medium text-white hover:bg-primary/90">
        Sign in
      </button>
    </form>
  );
}
