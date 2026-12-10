import type { IssueFeedbackStance } from "@/hooks/use-audits";

// Computed marker position (percentage-based for CSS)
export interface MarkerPosition {
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
}

export type AuditDetailTab = "ux" | "synth" | "design_system";

export type IssueFeedbackStanceType = IssueFeedbackStance;

export type IssueFeedbackDraft = {
  stance: IssueFeedbackStanceType | null;
  reason: string | null;
};
