import type { Dispatch, SetStateAction } from "react";
import type { Project } from "@/hooks/use-project";
import type { Audit, UploadPersona } from "@/types/audit";
import type { useCreateAudit } from "@/hooks/use-audits";
import type { useAnalyzeScreenshot } from "@/hooks/use-analyze-screenshot";
import type { useMyOrganization } from "@/hooks/use-organizations";

export type AuditSortOption = "date-desc" | "date-asc" | "score-desc" | "score-asc";

export type ProjectOrg = ReturnType<typeof useMyOrganization>["data"];

/** When opening modal for re-audit: type, screen goal, and optional user data from the audit we're re-auditing from */
export interface ReAuditContext {
  type: "single" | "flow" | "prototype";
  screenContext: string;
  userData?: string;
  synthPersonaIds?: string[];
}

type Setter<T> = Dispatch<SetStateAction<T>>;

/** Page state and queries the audit-run handlers read and write. Owned by `pages/Project.tsx`. */
export interface AuditRunDeps {
  id: string | undefined;
  project: Project | null;
  personas: UploadPersona[];
  additionalContext: string | undefined;
  createAudit: ReturnType<typeof useCreateAudit>;
  analyzeScreenshotFn: ReturnType<typeof useAnalyzeScreenshot>["analyzeScreenshot"];
  setAnalyzing: ReturnType<typeof useAnalyzeScreenshot>["setAnalyzing"];
  getSignedUrl: (path: string) => string;
  followUpAuditId: string | null;
  setFollowUpAuditId: Setter<string | null>;
  setUploading: Setter<boolean>;
  setUploadModalOpen: Setter<boolean>;
  setDroppedFile: Setter<File | null>;
  setIsSynthPending: Setter<boolean>;
  setSelectedAudit: Setter<Audit | null>;
  setSelectedAuditSignedUrl: Setter<string | null>;
  setPendingRetry: Setter<(() => void) | null>;
  setTrialExhaustedOpen: Setter<boolean>;
  setLastFigmaAuditId: Setter<string | null>;
  setReauditChoiceOpen: Setter<boolean>;
  setAuditForReaudit: Setter<Audit | null>;
}
