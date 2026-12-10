import { useState, useMemo, useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import type { useAuth } from "@/contexts/AuthContext";
import type { useLanguage } from "@/contexts/LanguageContext";
import { EXPLAIN_REAUDIT_DELTA_URL, GENERATE_FEEDBACK_RESPONSE_URL } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { updateAuditReauditExplanation } from "@/services/audit.service";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import { sanitizeExplanation } from "./sanitize-explanation";

interface UseReauditExplanationArgs {
  audit: AuditDetailProps["audit"];
  previousAudit: AuditDetailProps["previousAudit"];
  aiReport: AiReport;
  session: ReturnType<typeof useAuth>["session"];
  language: ReturnType<typeof useLanguage>["language"];
  projectId: string;
  queryClient: QueryClient;
}

/** Re-audit score delta plus the AI explanation (feedback-only response or score-delta explanation). */
export function useReauditExplanation({ audit, previousAudit, aiReport, session, language, projectId, queryClient }: UseReauditExplanationArgs) {
  const [reAuditExplanation, setReAuditExplanation] = useState<string | null>(sanitizeExplanation(audit.reaudit_explanation ?? "") );
  const [reAuditExplanationLoading, setReAuditExplanationLoading] = useState(false);

  // Compute re-audit improvement
  const reAuditDelta = useMemo(() => {
    if (!previousAudit) return null;
    const prevScore = previousAudit.overall_score ?? previousAudit.ai_report?.score ?? null;
    const currScore = aiReport.score;
    if (prevScore === null) return { prevScore: null, currScore, delta: null };
    return { prevScore, currScore, delta: currScore - prevScore };
  }, [previousAudit, aiReport.score]);

  const isFeedbackOnlyReaudit = useMemo(() => {
    if (!previousAudit || audit.follow_up_audit_id !== previousAudit.id) return false;
    const currPath = audit.screenshot_storage_path ?? (audit.screenshot_url?.startsWith("http") ? null : audit.screenshot_url);
    if (currPath && previousAudit.screenshot_url) return currPath === previousAudit.screenshot_url;
    const aFlow = audit.flow_images ?? [];
    const pFlow = previousAudit.flow_images ?? [];
    return aFlow.length > 0 && pFlow.length > 0 && aFlow.length === pFlow.length && aFlow[0] === pFlow[0];
  }, [audit.follow_up_audit_id, audit.screenshot_url, audit.screenshot_storage_path, audit.flow_images, previousAudit]);

  // Fetch AI response to designer feedback (re-audit with feedback only)
  useEffect(() => {
    if (!isFeedbackOnlyReaudit || !session?.access_token) return undefined;
    if (audit.reaudit_explanation) return undefined;

    let cancelled = false;
    setReAuditExplanationLoading(true);

    const fetchFeedbackResponse = async () => {
      try {
        const resp = await fetch(GENERATE_FEEDBACK_RESPONSE_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ auditId: audit.id, language }),
        });
        if (!resp.ok) throw new Error("fetch failed");
        const data = await resp.json();
        const clean = sanitizeExplanation(data.explanation ?? "");
        if (!cancelled && clean) {
          setReAuditExplanation(clean);
          await updateAuditReauditExplanation(audit.id, clean);
          void queryClient.invalidateQueries({ queryKey: queryKeys.audits(projectId) });
        }
      } catch (e) {
        // Background fetch — UI falls back to no explanation. Surface in dev console.
        console.warn("[AuditDetail.fetchFeedbackResponse] background fetch failed:", e);
      } finally {
        if (!cancelled) setReAuditExplanationLoading(false);
      }
    };

    void fetchFeedbackResponse();
    return () => { cancelled = true; };
  }, [isFeedbackOnlyReaudit, session?.access_token, audit.id, audit.reaudit_explanation, language, projectId, queryClient]);

  // Fetch AI explanation for score delta (re-audit after mockup changes)
  useEffect(() => {
    if (isFeedbackOnlyReaudit || !reAuditDelta || reAuditDelta.delta === null || !session?.access_token) return undefined;
    if (audit.reaudit_explanation) return undefined;

    let cancelled = false;
    setReAuditExplanationLoading(true);

    const fetchExplanation = async () => {
      try {
        const resp = await fetch(EXPLAIN_REAUDIT_DELTA_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            previousScore: reAuditDelta.prevScore,
            currentScore: reAuditDelta.currScore,
            delta: reAuditDelta.delta,
            previousSummary: previousAudit?.ai_report?.one_big_thing ?? undefined,
            currentSummary: aiReport.one_big_thing ?? undefined,
            language,
          }),
        });
        if (!resp.ok) throw new Error("fetch failed");
        const data = await resp.json();
        const clean = sanitizeExplanation(data.explanation ?? "");
        if (!cancelled && clean) {
          setReAuditExplanation(clean);
          await updateAuditReauditExplanation(audit.id, clean);
          void queryClient.invalidateQueries({ queryKey: queryKeys.audits(projectId) });
        }
      } catch (e) {
        // Background fetch — explanation is secondary. Surface in dev console.
        console.warn("[AuditDetail.fetchExplanation] background fetch failed:", e);
      } finally {
        if (!cancelled) setReAuditExplanationLoading(false);
      }
    };

    void fetchExplanation();
    return () => { cancelled = true; };
  }, [isFeedbackOnlyReaudit, reAuditDelta, session?.access_token, previousAudit, aiReport.one_big_thing, language, audit.id, audit.reaudit_explanation, projectId, queryClient]);

  return { reAuditExplanation, reAuditExplanationLoading, reAuditDelta, isFeedbackOnlyReaudit };
}
