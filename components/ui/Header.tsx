"use client";

import type { Stage } from "@/lib/types";
import { StageProgress } from "./StageProgress";

export function Header({
  stage,
  showProfileButton,
  onOpenProfile,
}: {
  stage: Stage;
  showProfileButton: boolean;
  onOpenProfile: () => void;
}) {
  return (
    <header className="border-b border-border bg-bg/80 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm font-bold text-white">
            w
          </span>
          <span className="text-sm font-semibold tracking-tight">whattobuild.ai</span>
        </div>

        <div className="flex items-center gap-3">
          <StageProgress stage={stage} />
          {showProfileButton && (
            <button
              onClick={onOpenProfile}
              aria-label="View profile"
              className="rounded-full p-1.5 text-muted transition hover:bg-surface hover:text-fg"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M5 19c1.2-3.2 4-4.8 7-4.8s5.8 1.6 7 4.8"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
