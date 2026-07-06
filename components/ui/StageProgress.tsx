import type { Stage } from "@/lib/types";
import { STAGES, STAGE_LABELS } from "@/lib/types";

// Slim progress rail showing where the interview is in the 9-stage machine.
export function StageProgress({ stage }: { stage: Stage }) {
  const currentIdx = STAGES.indexOf(stage);

  return (
    <div className="flex items-center gap-1.5" aria-label={`Stage: ${STAGE_LABELS[stage]}`}>
      <span className="hidden text-xs font-medium text-muted sm:inline">
        {STAGE_LABELS[stage]}
      </span>
      <div className="flex items-center gap-1">
        {STAGES.map((s, i) => (
          <span
            key={s}
            title={STAGE_LABELS[s]}
            className={[
              "h-1.5 rounded-full transition-all",
              i < currentIdx
                ? "w-3 bg-accent/60"
                : i === currentIdx
                  ? "w-5 bg-accent"
                  : "w-3 bg-border",
            ].join(" ")}
          />
        ))}
      </div>
    </div>
  );
}
