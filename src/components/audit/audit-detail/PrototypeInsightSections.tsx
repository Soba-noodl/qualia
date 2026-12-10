import { Workflow, ChevronDown, ChevronUp } from "lucide-react";
import type { AiReport } from "@/types/audit";

interface PrototypeInsightSectionsProps {
  aiReport: AiReport;
  isPrototypeMode: boolean;
  isAutoMode: boolean;
  expandedEngine: string | null;
  toggleEngine: (id: string) => void;
}

/** Fallback narrative sections: Prototype Completeness and Frame Coherence (prototype), Session Insights (auto). */
export default function PrototypeInsightSections({ aiReport, isPrototypeMode, isAutoMode, expandedEngine, toggleEngine }: PrototypeInsightSectionsProps) {
  return (
    <>
      {/* Session Insights — auto-crawl only */}
      {/* Prototype Completeness — prototype mode only */}
      {isPrototypeMode && aiReport.prototype_completeness?.dead_ends && !aiReport.prototype_completeness.findings?.length && (() => {
        const pc = aiReport.prototype_completeness;
        if (!pc) return null;
        const fields = [
          { label: "Dead Ends", value: pc.dead_ends },
          { label: "Orphan Screens", value: pc.orphan_screens },
          { label: "Missing Flows", value: pc.missing_flows },
          { label: "Coverage", value: pc.coverage_assessment },
        ];
        return (
          <div className="glass rounded-xl border border-border overflow-hidden">
            {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width px-5 py-4 collapsible Prototype Completeness section with icon+heading+desc; Button primitive (h-10 rounded-md) would conflict */}
            <button
              type="button"
              onClick={() => toggleEngine("prototype_completeness")}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-1/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Workflow className="h-4 w-4 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">Prototype Completeness</p>
                  <p className="text-xs text-muted-foreground">Flow coverage, dead ends, and missing journeys</p>
                </div>
              </div>
              {expandedEngine === "prototype_completeness" ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
            {expandedEngine === "prototype_completeness" && (
              <div className="border-t border-border/50 divide-y divide-border/30">
                {fields.map(({ label, value }) => (
                  <div key={label} className="px-5 py-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">{label}</p>
                    <p className="text-sm text-foreground/90 leading-relaxed">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Frame Coherence — prototype mode only */}
      {isPrototypeMode && (aiReport.cross_frame?.transitions ?? aiReport.cross_session) && !aiReport.cross_frame?.findings?.length && (() => {
        const cf = aiReport.cross_frame ?? aiReport.cross_session;
        if (!cf) return null;
        const fields = [
          { label: "Transitions", value: cf.transitions },
          { label: "Consistency", value: cf.consistency },
          { label: "Missing Flows", value: cf.missing_states },
          { label: "Peak & End", value: cf.peak_end },
        ];
        return (
          <div className="glass rounded-xl border border-border overflow-hidden">
            {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width px-5 py-4 collapsible Frame Coherence section with icon+heading+desc; Button primitive (h-10 rounded-md) would conflict */}
            <button
              type="button"
              onClick={() => toggleEngine("cross_frame")}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-1/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Workflow className="h-4 w-4 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">Frame Coherence</p>
                  <p className="text-xs text-muted-foreground">Cross-frame patterns and consistency evaluation</p>
                </div>
              </div>
              {expandedEngine === "cross_frame" ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
            {expandedEngine === "cross_frame" && (
              <div className="border-t border-border/50 divide-y divide-border/30">
                {fields.map(({ label, value }) => (
                  <div key={label} className="px-5 py-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">{label}</p>
                    <p className="text-sm text-foreground/90 leading-relaxed">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Session Insights — auto mode only */}
      {isAutoMode && aiReport.cross_session && (() => {
        const cs = aiReport.cross_session;
        const fields = [
          { label: "Transitions", value: cs.transitions },
          { label: "Consistency", value: cs.consistency },
          { label: "Missing States", value: cs.missing_states },
          { label: "Peak & End", value: cs.peak_end },
        ];
        return (
          <div className="glass rounded-xl border border-border overflow-hidden">
            {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width px-5 py-4 collapsible Session Insights section with icon+heading+desc; Button primitive (h-10 rounded-md) would conflict */}
            <button
              type="button"
              onClick={() => toggleEngine("cross_session")}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-1/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Workflow className="h-4 w-4 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">Session Insights</p>
                  <p className="text-xs text-muted-foreground">Cross-screen patterns and flow evaluation</p>
                </div>
              </div>
              {expandedEngine === "cross_session" ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
            {expandedEngine === "cross_session" && (
              <div className="border-t border-border/50 divide-y divide-border/30">
                {fields.map(({ label, value }) => (
                  <div key={label} className="px-5 py-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">{label}</p>
                    <p className="text-sm text-foreground/90 leading-relaxed">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </>
  );
}
