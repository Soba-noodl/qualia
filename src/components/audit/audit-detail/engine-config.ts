import { Workflow, Compass, Eye, MousePointer2, GitBranch, Layers } from "lucide-react";
import type { AiReport, Finding } from "@/types/audit";

export type EngineDef = { id: string; title: string; icon: React.ComponentType<{ className?: string }>; description: string; findings: Array<Finding> };

export const getEngineStatus = (findings: Array<{ issue: string }>) => {
  if (findings.length === 0) return "good" as const;
  if (findings.length <= 2) return "warning" as const;
  return "critical" as const;
};

export const getStatusBg = (status: "good" | "warning" | "critical") => {
  if (status === "good") return "bg-green-500/10 border-green-500/30";
  if (status === "warning") return "bg-amber-500/10 border-amber-500/30";
  return "bg-red-500/10 border-red-500/30";
};

// Get sub-scores from AI response, with fallback calculation
export const getSubScore = (aiReport: AiReport, engineId: string, findings: Array<{ issue: string }>) => {
  if (aiReport.sub_scores) {
    const scoreKey = `${engineId}_score` as keyof typeof aiReport.sub_scores;
    return aiReport.sub_scores[scoreKey] ?? 0;
  }
  // Fallback for legacy reports without sub_scores
  const baseScore = 100;
  const deduction = Math.min(findings.length * 10, 40);
  return Math.max(baseScore - deduction, 0);
};

export function buildEngines(
  aiReport: AiReport,
  { isFlowMode, isAutoMode, isPrototypeMode }: { isFlowMode: boolean; isAutoMode: boolean; isPrototypeMode: boolean },
): EngineDef[] {
  const engines: EngineDef[] = [
    {
      id: "system_logic",
      title: isAutoMode ? "Product Logic" : isPrototypeMode ? "Flow Logic" : isFlowMode ? "Transition Logic" : "System Logic & Flow",
      icon: Workflow,
      description: isAutoMode ? "Navigation logic, dead ends, missing system feedback" : isPrototypeMode ? "Navigation structure, dead ends, frame-to-frame logic" : isFlowMode ? "Flow coherence, step transitions, logical progression" : "Architecture, logical sequence, state consistency",
      findings: aiReport.engines.system_logic || [],
    },
    {
      id: "heuristic",
      title: isAutoMode ? "Consistency & Navigation" : isPrototypeMode ? "Visual Consistency" : isFlowMode ? "Context Continuity" : "Heuristic & Navigation",
      icon: Compass,
      description: isAutoMode ? "Cross-screen consistency, wayfinding, microcopy quality" : isPrototypeMode ? "Cross-frame consistency, wayfinding, microcopy quality" : isFlowMode ? "Information preservation, consistent navigation" : "Nielsen's heuristics, wayfinding, mental models",
      findings: aiReport.engines.heuristic || [],
    },
    {
      id: "cognitive",
      title: isAutoMode ? "Cognitive Load" : isPrototypeMode ? "Cognitive Load" : isFlowMode ? "Cognitive Flow" : "Cognitive & Visual",
      icon: Eye,
      description: isAutoMode ? "Decision architecture, visual hierarchy, 3-second scan" : isPrototypeMode ? "Decision architecture, visual hierarchy, 3-second scan" : isFlowMode ? "Mental load distribution, complexity balance" : "Visual hierarchy, cognitive load",
      findings: aiReport.engines.cognitive || [],
    },
    {
      id: "interaction",
      title: "Interaction Cost",
      icon: MousePointer2,
      description: isAutoMode ? "False affordances, missing states, interaction friction" : isPrototypeMode ? "False affordances, missing shown states, interaction friction" : isFlowMode ? "Unnecessary steps, consolidation opportunities" : "Fitts's Law, click depth, input friction",
      findings: aiReport.engines.interaction || [],
    },
  ];

  if (isPrototypeMode && aiReport.prototype_completeness?.findings?.length) {
    engines.push({
      id: "prototype_completeness",
      title: "Prototype Completeness",
      icon: GitBranch,
      description: "Flow coverage, dead ends, and missing user journeys",
      findings: aiReport.prototype_completeness.findings as Array<Finding>,
    });
  }
  if (isPrototypeMode && aiReport.cross_frame?.findings?.length) {
    engines.push({
      id: "cross_frame",
      title: "Frame Coherence",
      icon: Layers,
      description: "Cross-frame consistency, transitions, and peak-end evaluation",
      findings: aiReport.cross_frame.findings as Array<Finding>,
    });
  }

  return engines;
}
