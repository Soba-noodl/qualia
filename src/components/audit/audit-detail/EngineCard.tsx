import { ChevronDown, ChevronUp } from "lucide-react";
import { scoreToTailwindColor } from "@/lib/score-colors";
import type { AiReport } from "@/types/audit";
import { getEngineStatus, getStatusBg, getSubScore, type EngineDef } from "./engine-config";
import IssueCard, { type IssueCardSharedProps } from "./IssueCard";

interface EngineCardProps extends IssueCardSharedProps {
  engine: EngineDef;
  aiReport: AiReport;
  expandedEngine: string | null;
  toggleEngine: (id: string) => void;
}

/** Collapsible engine row in the Detailed Breakdown; lists its findings when expanded. */
export default function EngineCard({ engine, aiReport, expandedEngine, toggleEngine, ...issueProps }: EngineCardProps) {
  const getScoreColor = scoreToTailwindColor;
  const status = getEngineStatus(engine.findings);
  const engineScore = getSubScore(aiReport, engine.id, engine.findings);

  return (
    <div
      className={`glass rounded-xl overflow-hidden border transition-all ${getStatusBg(status)}`}
    >
      {/* eslint-disable-next-line react/forbid-elements, jsx-a11y/control-has-associated-label -- DS-PRIMITIVE-001 + accessible name: nested <h3>{engine.title}</h3> + score readout provides the name; jsx-a11y can't trace dynamic text through engine.title */}
      <button
        onClick={() => toggleEngine(engine.id)}
        aria-expanded={expandedEngine === engine.id}
        className="w-full p-5 flex items-center gap-4 text-left hover:bg-surface-1/50 transition-colors"
      >
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            status === "good"
              ? "bg-green-500/20"
              : status === "warning"
              ? "bg-amber-500/20"
              : "bg-red-500/20"
          }`}
        >
          <engine.icon
            className={`h-5 w-5 ${
              status === "good"
                ? "text-green-400"
                : status === "warning"
                ? "text-amber-400"
                : "text-red-400"
            }`}
          />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold">{engine.title}</h3>
          <p className="text-sm text-muted-foreground">
            {engine.description}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`text-2xl font-bold ${getScoreColor(engineScore)}`}>
            {engineScore}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {engine.findings.length} {engine.findings.length === 1 ? "issue" : "issues"}
            </span>
            {expandedEngine === engine.id ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
        </div>
      </button>

      {expandedEngine === engine.id && engine.findings.length > 0 && (
        <div className="px-5 pb-5 space-y-3 border-t border-border/50 pt-4">
          {engine.findings.map((finding, idx) => (
            <IssueCard key={idx} engineId={engine.id} finding={finding} idx={idx} {...issueProps} />
          ))}
        </div>
      )}

      {expandedEngine === engine.id && engine.findings.length === 0 && (
        <div className="px-5 pb-5 border-t border-border/50 pt-4">
          <p className="text-sm text-green-400 text-center py-4">
            ✓ No issues found in this category
          </p>
        </div>
      )}
    </div>
  );
}
