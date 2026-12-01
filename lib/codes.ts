import { SCALES, type ScaleId } from "./scales";

export const CODE_VALID_DAYS = 14;
const VALID_MS = CODE_VALID_DAYS * 24 * 60 * 60 * 1000;

/** Decoded `N1.` token payload. */
export type InviteCode = {
  /** Scale key. */
  s: ScaleId;
  /** Case name. */
  c: string;
  /** Case ID. */
  i: string;
  /** Psychologist name. */
  d: string;
  /** Created at, epoch ms. */
  t: number;
};

function toBase64Url(json: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(json));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(payload: string): unknown {
  const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
}

export function encodeInvite(data: Omit<InviteCode, "t">, now = Date.now()): string {
  return `N1.${toBase64Url({ ...data, t: now })}`;
}

export type DecodeResult = { ok: true; invite: InviteCode } | { ok: false; reason: "invalid" | "expired" };

export function decodeInvite(code: string, now = Date.now()): DecodeResult {
  const trimmed = code.trim();
  if (!trimmed.startsWith("N1.")) return { ok: false, reason: "invalid" };
  let data: Partial<InviteCode>;
  try {
    data = fromBase64Url(trimmed.slice(3)) as Partial<InviteCode>;
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (
    !data ||
    !SCALES.some((s) => s.id === data.s) ||
    typeof data.t !== "number" ||
    typeof data.c !== "string" ||
    typeof data.i !== "string" ||
    typeof data.d !== "string"
  ) {
    return { ok: false, reason: "invalid" };
  }
  if (now - data.t > VALID_MS || data.t - now > 5 * 60 * 1000) return { ok: false, reason: "expired" };
  return { ok: true, invite: data as InviteCode };
}

export function expiresAt(invite: InviteCode): Date {
  return new Date(invite.t + VALID_MS);
}
