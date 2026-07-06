"use client";

import type { Profile, ProfileCategory } from "@/lib/types";
import { PROFILE_CATEGORIES } from "@/lib/types";

const CATEGORY_LABELS: Record<ProfileCategory, string> = {
  identity: "Identity",
  responsibilities: "Responsibilities",
  behaviors: "Behaviors",
  emotions: "Emotions",
  goals: "Goals",
  communities: "Communities",
  problemClusters: "Problem clusters",
  founderFit: "Founder fit",
};

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
      <div
        className="h-full rounded-full bg-accent transition-all"
        style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}
      />
    </div>
  );
}

function scalars(obj: Record<string, string | undefined>): string[] {
  return Object.entries(obj)
    .filter(([, v]) => typeof v === "string" && v.trim())
    .map(([k, v]) => `${k}: ${v}`);
}

function buckets(obj: Record<string, string[]>): string[] {
  return Object.values(obj).flat().filter(Boolean);
}

function categoryItems(profile: Profile, c: ProfileCategory): string[] {
  switch (c) {
    case "identity":
      return scalars(profile.identity);
    case "responsibilities":
      return profile.responsibilities;
    case "behaviors":
      return buckets(profile.behaviors);
    case "emotions":
      return buckets(profile.emotions);
    case "goals":
      return buckets(profile.goals);
    case "communities":
      return profile.communities;
    case "problemClusters":
      return profile.problemClusters;
    case "founderFit":
      return scalars(profile.founderFit);
  }
}

export function ProfilePanel({
  profile,
  onClose,
}: {
  profile: Profile;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex justify-end">
      <button
        aria-label="Close profile"
        className="flex-1 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="scroll-area w-[88%] max-w-sm overflow-y-auto border-l border-border bg-bg p-5 shadow-xl animate-fade-in">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">What I've learned so far</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-muted hover:bg-surface"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="mb-4 text-xs text-muted">
          Built live from our conversation. Nothing here is stored — it disappears
          when you close the tab.
        </p>

        <div className="flex flex-col gap-4">
          {PROFILE_CATEGORIES.map((c) => {
            const items = categoryItems(profile, c);
            const confidence = profile.confidence[c] ?? 0;
            return (
              <section key={c}>
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {CATEGORY_LABELS[c]}
                  </h3>
                  <ConfidenceBar value={confidence} />
                </div>
                {items.length ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {items.map((item, i) => (
                      <li
                        key={i}
                        className="rounded-full bg-surface px-2.5 py-1 text-xs text-fg ring-1 ring-border"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted/70">—</p>
                )}
              </section>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
