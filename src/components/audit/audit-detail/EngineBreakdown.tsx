import { ShieldCheck } from "lucide-react";
import { AccessibilityCard } from "@/components/audit/AccessibilityCard";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AiReport } from "@/types/audit";
import type { EngineDef } from "./engine-config";
import EngineCard from "./EngineCard";
import type { IssueCardSharedProps } from "./IssueCard";
import PrototypeInsightSections from "./PrototypeInsightSections";

interface EngineBreakdownProps extends IssueCardSharedProps {
  aiReport: AiReport;
  engines: EngineDef[];
  expandedEngine: string | null;
  toggleEngine: (id: string) => void;
  isAutoMode: boolean;
}

/** "Detailed Breakdown": engine cards, prototype/session insight sections, accessibility. */
export default function EngineBreakdown({ aiReport, engines, expandedEngine, toggleEngine, isAutoMode, ...issueProps }: EngineBreakdownProps) {
  const { t } = useLanguage();
  const { allIssues, issueRefs, handleIssueCardClick, isPrototypeMode } = issueProps;

  // Detailed Analysis Engines
  return (
    <div className="space-y-4" data-tour="issue-feedback">
      <p className="text-xs text-muted-foreground rounded-lg bg-muted/30 border border-border/50 px-3 py-2">
        {t("issueFeedbackReauditNote")}
      </p>
      <h2 className="text-lg font-semibold">Detailed Breakdown</h2>


      {engines.map((engine) => (
        <EngineCard
          key={engine.id}
          engine={engine}
          aiReport={aiReport}
          expandedEngine={expandedEngine}
          toggleEngine={toggleEngine}
          {...issueProps}
        />
      ))}

      <PrototypeInsightSections
        aiReport={aiReport}
        isPrototypeMode={isPrototypeMode}
        isAutoMode={isAutoMode}
        expandedEngine={expandedEngine}
        toggleEngine={toggleEngine}
      />

      {aiReport.accessibility ? (
        <AccessibilityCard
          accessibility={aiReport.accessibility}
          expanded={expandedEngine === "accessibility"}
          onToggle={() => toggleEngine("accessibility")}
          registerIssueRef={(id, el) => {
            if (el) issueRefs.current.set(id, el);
            else issueRefs.current.delete(id);
          }}
          onViolationClick={handleIssueCardClick}
          violationMarkers={new Map(
            allIssues
              .filter(i => i.id.startsWith("accessibility-") && i.markerIndex !== null)
              .map(i => [i.id, i.markerIndex as number])
          )}
        />
      ) : (
        <div
          className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 flex items-center gap-4"
          style={{ borderLeftWidth: 4, borderLeftColor: "hsl(var(--muted-foreground))" }}
        >
          <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-[hsl(var(--surface-2))]">
            <ShieldCheck className="h-5 w-5 text-[hsl(var(--muted-foreground))]" aria-hidden />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold">Accessibility</h3>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              No data for this audit. Run a new audit to see WCAG 2.1 AA results.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
