"use client";

import type { FinalReport } from "@/lib/types";
import { OpportunityCard } from "./OpportunityCard";
import { reportToText } from "@/lib/report-export";

export function ReportView({
  report,
  onBackToChat,
  onReset,
}: {
  report: FinalReport;
  onBackToChat: () => void;
  onReset: () => void;
}) {
  const download = () => {
    const blob = new Blob([reportToText(report)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "whattobuild-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="scroll-area flex-1 overflow-y-auto px-4 py-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Who you are
          </h2>
          <p className="text-[15px] leading-relaxed text-fg">{report.profileSummary}</p>
        </section>

        {report.opportunities.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">Opportunities worth exploring</h2>
            <div className="flex flex-col gap-3">
              {report.opportunities.map((o) => (
                <OpportunityCard key={o.id} opportunity={o} />
              ))}
            </div>
          </section>
        )}

        {report.problemClusters.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">Problem clusters</h2>
            <div className="flex flex-col gap-3">
              {report.problemClusters.map((c, i) => (
                <div key={i} className="rounded-2xl border border-border bg-surface p-4">
                  <h3 className="mb-1.5 text-sm font-semibold">{c.cluster}</h3>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm text-fg/90">
                    {c.problems.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {report.validationSuggestions.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">How to validate next</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-fg/90">
              {report.validationSuggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </section>
        )}

        <div className="flex flex-wrap gap-2 border-t border-border pt-5">
          <button
            onClick={download}
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            Download report
          </button>
          <button
            onClick={onBackToChat}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium transition hover:bg-surface"
          >
            Back to conversation
          </button>
          <button
            onClick={onReset}
            className="rounded-full px-4 py-2 text-sm font-medium text-muted transition hover:bg-surface"
          >
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
