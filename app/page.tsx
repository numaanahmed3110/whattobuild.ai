"use client";

import { useState } from "react";
import { useConversation } from "@/hooks/useConversation";
import { Header } from "@/components/ui/Header";
import { MessageList } from "@/components/chat/MessageList";
import { Composer } from "@/components/chat/Composer";
import { ProfilePanel } from "@/components/profile/ProfilePanel";
import { ReportView } from "@/components/report/ReportView";

export default function Home() {
  const {
    session,
    view,
    phase,
    streamingText,
    extracting,
    error,
    canGenerateReport,
    sendMessage,
    generateReport,
    reset,
    setView,
    dismissError,
  } = useConversation();

  const [profileOpen, setProfileOpen] = useState(false);

  // Pre-hydration placeholder (session loads in a mount effect).
  if (!session) {
    return (
      <main className="grid min-h-[100dvh] place-items-center">
        <div className="h-2 w-2 animate-blink rounded-full bg-muted" />
      </main>
    );
  }

  const generating = phase === "generating_report";
  const streaming = phase === "streaming";
  const showReport = view === "report" && session.report;

  return (
    <main className="flex h-[100dvh] flex-col">
      <Header
        stage={session.stage}
        showProfileButton={view === "chat"}
        onOpenProfile={() => setProfileOpen(true)}
      />

      {showReport ? (
        <ReportView
          report={session.report!}
          onBackToChat={() => setView("chat")}
          onReset={reset}
        />
      ) : (
        <>
          <MessageList
            messages={session.messages}
            streamingText={streamingText}
            isStreaming={streaming}
          />

          {canGenerateReport && (
            <div className="border-t border-border bg-surface/60 px-4 py-2.5">
              <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Enough to work with — generate your problem & opportunity report.
                </p>
                <button
                  onClick={generateReport}
                  disabled={generating}
                  className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {generating ? "Analyzing…" : "Generate report"}
                </button>
              </div>
            </div>
          )}

          {extracting && !canGenerateReport && (
            <div className="px-4 pt-1 text-center text-[11px] text-muted">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-blink rounded-full bg-muted align-middle" />
              updating your profile…
            </div>
          )}

          <Composer onSend={sendMessage} disabled={streaming || generating} />
        </>
      )}

      {profileOpen && (
        <ProfilePanel profile={session.profile} onClose={() => setProfileOpen(false)} />
      )}

      {error && (
        <div className="fixed inset-x-0 bottom-24 z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-full bg-red-600 px-4 py-2 text-sm text-white shadow-lg">
            <span>{error}</span>
            <button onClick={dismissError} aria-label="Dismiss" className="opacity-80 hover:opacity-100">
              ✕
            </button>
          </div>
        </div>
      )}

      {generating && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface px-8 py-6 shadow-xl">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 animate-blink rounded-full bg-accent [animation-delay:0ms]" />
              <span className="h-2.5 w-2.5 animate-blink rounded-full bg-accent [animation-delay:200ms]" />
              <span className="h-2.5 w-2.5 animate-blink rounded-full bg-accent [animation-delay:400ms]" />
            </div>
            <p className="text-sm text-muted">Scoring opportunities & writing your report…</p>
          </div>
        </div>
      )}
    </main>
  );
}
