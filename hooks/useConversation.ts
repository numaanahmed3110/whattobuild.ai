"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ExtractionResult,
  Opportunity,
  Session,
} from "@/lib/types";
import { genId } from "@/lib/id";
import { createSession } from "@/lib/session/factory";
import { clearSession, loadSession, saveSession } from "@/lib/session/store";
import { mergeProfileDelta } from "@/lib/engine/profile";
import { aggregateProblems } from "@/lib/engine/problems";
import { nextStage, readyForReport } from "@/lib/engine/conversation";

export type View = "chat" | "report";
export type Phase = "idle" | "streaming" | "generating_report";

export interface UseConversation {
  session: Session | null;
  view: View;
  phase: Phase;
  streamingText: string;
  extracting: boolean;
  error: string | null;
  canGenerateReport: boolean;
  sendMessage: (text: string) => void;
  generateReport: () => Promise<void>;
  reset: () => void;
  setView: (v: View) => void;
  dismissError: () => void;
}

export function useConversation(): UseConversation {
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<View>("chat");
  const [phase, setPhase] = useState<Phase>("idle");
  const [streamingText, setStreamingText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Latest session for async callbacks that would otherwise close over stale state.
  const sessionRef = useRef<Session | null>(null);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const persist = useCallback((next: Session) => {
    setSession(next);
    saveSession(next);
  }, []);

  // Hydrate from sessionStorage (or start fresh) on mount.
  useEffect(() => {
    const existing = loadSession();
    const initial = existing ?? createSession();
    setSession(initial);
    if (!existing) saveSession(initial);
    if (existing?.report) setView("report");
  }, []);

  // Background: distill the completed exchange into profile/problems/stage.
  // Best-effort and off the critical path — failures don't disrupt the chat.
  const runExtraction = useCallback(
    async (base: Session, message: string, reply: string) => {
      setExtracting(true);
      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session: base, message, reply }),
        });
        if (!res.ok) return;
        const { extraction } = (await res.json()) as { extraction: ExtractionResult };

        const cur = sessionRef.current;
        if (!cur) return;
        const profile = mergeProfileDelta(cur.profile, extraction.profileDelta);
        const problems = aggregateProblems(cur.problems, extraction.problemSignals);
        const stage = nextStage(cur.stage, profile, cur.turnsInStage, extraction.suggestedStage);
        const turnsInStage = stage === cur.stage ? cur.turnsInStage + 1 : 0;
        persist({ ...cur, profile, problems, stage, turnsInStage });
      } catch {
        // silent — extraction is best-effort
      } finally {
        setExtracting(false);
      }
    },
    [persist],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      const base = sessionRef.current;
      if (!trimmed || !base || phase !== "idle") return;

      setError(null);
      setPhase("streaming");
      setStreamingText("");

      // Show the user's message immediately; send the pre-message session to the
      // API (the prompt builder appends `message` itself, avoiding duplication).
      const withUser: Session = {
        ...base,
        messages: [...base.messages, { id: genId("msg"), role: "user", content: trimmed }],
      };
      persist(withUser);

      void (async () => {
        let reply = "";
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session: base, message: trimmed }),
          });
          if (!res.ok || !res.body) throw new Error(await readError(res));

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            reply += decoder.decode(value, { stream: true });
            setStreamingText(reply);
          }
        } catch (e) {
          setPhase("idle");
          setStreamingText("");
          setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
          return;
        }

        const cur = sessionRef.current ?? withUser;
        const finalReply = reply.trim() || "Tell me more about that.";
        persist({
          ...cur,
          messages: [...cur.messages, { id: genId("msg"), role: "assistant", content: finalReply }],
        });
        setStreamingText("");
        setPhase("idle");

        // Kick off structured extraction in the background (does not block input).
        void runExtraction(base, trimmed, finalReply);
      })();
    },
    [persist, phase, runExtraction],
  );

  const generateReport = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || phase !== "idle") return;

    setError(null);
    setPhase("generating_report");
    try {
      const oppRes = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problems: current.problems, profile: current.profile }),
      });
      if (!oppRes.ok) throw new Error(await readError(oppRes));
      const { opportunities } = (await oppRes.json()) as { opportunities: Opportunity[] };

      const withOpps: Session = { ...current, opportunities };
      persist(withOpps);

      const repRes = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: withOpps }),
      });
      if (!repRes.ok) throw new Error(await readError(repRes));
      const { finalReport } = (await repRes.json()) as { finalReport: Session["report"] };

      persist({ ...sessionRef.current!, opportunities, report: finalReport });
      setView("report");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate the report.");
    } finally {
      setPhase("idle");
    }
  }, [persist, phase]);

  const reset = useCallback(() => {
    clearSession();
    const fresh = createSession();
    persist(fresh);
    setView("chat");
    setError(null);
    setStreamingText("");
    setPhase("idle");
  }, [persist]);

  return {
    session,
    view,
    phase,
    streamingText,
    extracting,
    error,
    // Unlock the report early for agency: as soon as there are a couple of real
    // problems, OR once the interview reaches the focus phase with at least one.
    canGenerateReport:
      !!session &&
      (session.problems.length >= 2 ||
        (readyForReport(session.stage) && session.problems.length >= 1)),
    sendMessage,
    generateReport,
    reset,
    setView,
    dismissError: () => setError(null),
  };
}

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? `Request failed (${res.status}).`;
  } catch {
    return `Request failed (${res.status}).`;
  }
}
