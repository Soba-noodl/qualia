import { useMemo } from "react";
import type { Audit } from "@/types/audit";
import type { AuditSortOption } from "./types";

// Sort audits based on selected criteria
export function useSortedAudits(auditsData: Audit[], sortBy: AuditSortOption) {
  return useMemo(() => {
    const sorted = [...auditsData];
    switch (sortBy) {
      case "date-desc":
        return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      case "date-asc":
        return sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      case "score-desc":
        return sorted.sort((a, b) => {
          const scoreA = a.overall_score ?? a.ai_report?.score ?? -1;
          const scoreB = b.overall_score ?? b.ai_report?.score ?? -1;
          return scoreB - scoreA;
        });
      case "score-asc":
        return sorted.sort((a, b) => {
          const scoreA = a.overall_score ?? a.ai_report?.score ?? 101;
          const scoreB = b.overall_score ?? b.ai_report?.score ?? 101;
          return scoreA - scoreB;
        });
      default:
        return sorted;
    }
  }, [auditsData, sortBy]);
}
