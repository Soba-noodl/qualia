import { Lightbulb } from "lucide-react";
import ScoreCard from "@/components/audit/ScoreCard";
import { scoreToTailwindColor } from "@/lib/score-colors";
import { stripCoordinateFromReportText } from "@/lib/strip-report-coordinate-text";
import type { AiReport } from "@/types/audit";
import { getSubScore, type EngineDef } from "./engine-config";

interface ScoreOverviewProps {
  aiReport: AiReport;
  engines: EngineDef[];
  isAutoMode: boolean;
  isPrototypeMode: boolean;
  isFlowMode: boolean;
}

/** Overall ScoreCard with mini engine scores, followed by the One Big Thing card. */
export default function ScoreOverview({ aiReport, engines, isAutoMode, isPrototypeMode, isFlowMode }: ScoreOverviewProps) {
  const getScoreColor = scoreToTailwindColor;

  return (
    <>
      {/* Overall Score - ScoreCard */}
      <div className="glass rounded-xl p-6 glow-border">
        <div className="flex flex-col md:flex-row items-center gap-6">
          {/* ScoreCard Component */}
          <ScoreCard score={aiReport.score} />

          {/* Mini engine scores */}
          <div className="flex-1 w-full">
            <p className="text-xs text-muted-foreground text-center mb-2">
              Score = Average of 4 dimensions
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {engines.map((engine) => {
                const score = getSubScore(aiReport, engine.id, engine.findings);
                return (
                  <div key={engine.id} className="text-center p-3 rounded-lg bg-surface-1/50 border border-border/30">
                    <engine.icon className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                    <div className={`text-lg font-bold ${getScoreColor(score)}`}>
                      {score}
                    </div>
                    <div className="text-[10px] text-muted-foreground leading-tight">
                      {engine.title.split(" ")[0]}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* One Big Thing - High Leverage Change */}
      <div className="glass rounded-xl p-6 border-2 border-primary/30 glow-purple">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
            <Lightbulb className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h2 className="text-lg font-semibold">One Big Thing</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-foreground">
                {isAutoMode ? "Biggest Systemic Issue" : isPrototypeMode ? "Critical Design Gap" : isFlowMode ? "Biggest Friction Point" : "High Leverage Change"}
              </span>
            </div>
            <p className="text-muted-foreground">
              {stripCoordinateFromReportText(aiReport.one_big_thing)}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
