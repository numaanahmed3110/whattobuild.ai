import type { Session } from "@/lib/types";
import { STAGES } from "@/lib/types";

// Session-only persistence (plan A1): the whole Session lives in the browser
// and is dropped when the tab closes. sessionStorage — NOT localStorage — is
// deliberate: it satisfies "no persistent personal storage" while surviving a
// refresh within the same tab.
const KEY = "wtb.session.v1";

export function loadSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.id || !Array.isArray(parsed.messages)) return null;
    // Discard sessions saved under an older stage scheme so the stage machine
    // doesn't operate on an unknown stage.
    if (!STAGES.includes(parsed.stage)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Ignore quota / serialization failures — state stays in memory regardless.
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // no-op
  }
}
