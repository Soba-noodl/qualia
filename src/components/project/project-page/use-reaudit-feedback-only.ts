import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { createScreenshotSignedUrl, createScreenshotSignedUrls } from "@/services/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { transformAudit } from "@/hooks/use-audits";
import { updateAuditReport, fetchAuditRow } from "@/services/audit.service";
import { queryKeys } from "@/lib/query-keys";
import { ANALYZE_UI_URL } from "@/lib/api";
import { llmErrorToast, type LlmErrorBody } from "@/lib/llm-error-toast";
import type { Audit, UploadPersona } from "@/types/audit";
import type { AuditRunDeps } from "./types";

/** Re-audit an existing audit with the user's feedback only (same screenshots, no new upload). */
export function useReauditFeedbackOnly(deps: AuditRunDeps) {
  const {
    id,
    project,
    additionalContext,
    createAudit,
    analyzeScreenshotFn,
    setAnalyzing,
    setUploading,
    setIsSynthPending,
    setSelectedAudit,
    setSelectedAuditSignedUrl,
    setReauditChoiceOpen,
    setAuditForReaudit,
  } = deps;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user, session } = useAuth();

  const handleReauditWithFeedbackOnly = async (audit: Audit) => {
    if (!user || !id || !project || !session) return;
    setReauditChoiceOpen(false);
    setAuditForReaudit(null);
    setUploading(true);

    const personasSnapshot = audit.selected_personas ?? [];
    const personaForAnalysis =
      personasSnapshot.length > 0
        ? personasSnapshot.map((p) => `${p.name}: ${p.description}`).join("\n\n")
        : project.persona;

    try {
      const auditData = await createAudit.mutateAsync({
        project_id: id,
        user_id: user.id,
        screenshot_url: audit.screenshot_url,
        selected_personas: personasSnapshot,
        screen_context: audit.screen_context?.trim() || null,
        user_data: audit.user_data?.trim() || null,
        flow_images: audit.flow_images ?? undefined,
        follow_up_audit_id: audit.id,
        reaudit_type: 'feedback_only',
        status: "pending",
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });

      const reauditSynthIds =
        audit.ai_report?.synth_users?.results
          ?.map((r) => r.persona_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
          .slice(0, 3) ?? [];
      const hasReauditSynth = reauditSynthIds.length > 0;

      const isPrototypeReaudit =
        audit.ai_report?.analysis_mode === "prototype" || audit.source === "prototype-crawl";

      const isFlow =
        audit.flow_images &&
        Array.isArray(audit.flow_images) &&
        audit.flow_images.length > 1;

      if (isFlow && audit.flow_images?.length) {
        setAnalyzing(auditData.id);
        toast.info(
          isPrototypeReaudit
            ? t("reauditingPrototypeWithFeedback")
            : `Re-auditing ${audit.flow_images.length}-step flow with your feedback...`
        );
        const rawUrls = await createScreenshotSignedUrls(audit.flow_images, 3600);
        const imageUrls = rawUrls.filter((u) => u && !u.includes("placeholder"));
        if (imageUrls.length === 0) {
          toast.error("Screenshots unavailable — cannot re-audit. The flow images may be missing or inaccessible.");
          setAnalyzing(null);
          setUploading(false);
          return;
        }
        if (hasReauditSynth) setIsSynthPending(true);
        const flowReauditTimeoutMs = hasReauditSynth ? 150_000 : 90_000;
        const flowReauditController = new AbortController();
        const flowReauditTimeoutId = setTimeout(() => flowReauditController.abort(), flowReauditTimeoutMs);
        let response: Response;
        try {
          response = await fetch(ANALYZE_UI_URL, {
            method: "POST",
            signal: flowReauditController.signal,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              audit_id: auditData.id,
              images: imageUrls,
              project_mission:
                project.scope === "section" && project.global_mission?.trim()
                  ? `Product: ${project.global_mission.trim()}\n\nThis section: ${project.mission}`
                  : project.mission,
              project_persona: personaForAnalysis,
              project_constraints: project.constraints,
              project_language: project.language || "English",
              screen_context: audit.screen_context?.trim() || null,
              user_data: audit.user_data?.trim() || undefined,
              project_additional_context: additionalContext || undefined,
              ...(hasReauditSynth ? { synth_persona_ids: reauditSynthIds } : {}),
            }),
          });
        } finally {
          clearTimeout(flowReauditTimeoutId);
        }
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          if (errorData && typeof errorData === "object" && errorData.error) {
            llmErrorToast(errorData as LlmErrorBody, t, navigate);
            return;
          }
          if (response.status === 429) {
            llmErrorToast({ error: "rate_limit" }, t, navigate);
            return;
          }
          throw new Error(errorData.error || "Re-audit failed");
        }
        await response.json();
        toast.success("Re-audit complete!");
      } else {
        toast.info("Re-auditing with your feedback...");
        const pathOrUrl = audit.screenshot_url;
        let signedUrl: string | null = null;
        if (pathOrUrl?.startsWith("http")) {
          signedUrl = pathOrUrl;
        } else if (pathOrUrl) {
          signedUrl = await createScreenshotSignedUrl(pathOrUrl, 3600);
        }
        if (!signedUrl) {
          toast.error("Screenshot unavailable — cannot re-audit. The image may be missing or inaccessible.");
          setUploading(false);
          return;
        }
        const uploadPersonas: UploadPersona[] = personasSnapshot.map((p) => ({
          id: p.name,
          name: p.name,
          description: p.description,
        }));
        if (hasReauditSynth) setIsSynthPending(true);
        const analyzeResult = await analyzeScreenshotFn(
          auditData.id,
          signedUrl,
          uploadPersonas,
          audit.screen_context ?? undefined,
          undefined,
          additionalContext || undefined,
          undefined,
          undefined,
          audit.user_data ?? undefined,
          hasReauditSynth ? reauditSynthIds : undefined
        );
        if (!analyzeResult.success) {
          if (analyzeResult.errorKey) {
            if (analyzeResult.llmError) {
              llmErrorToast(analyzeResult.llmError as LlmErrorBody, t, navigate);
            } else {
              toast.error(analyzeResult.errorMessage ?? t(analyzeResult.errorKey));
            }
          }
          return;
        }
        toast.success("Re-audit complete!");
      }

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });

      const { data: freshAudit } = await fetchAuditRow(auditData.id);

      if (freshAudit?.ai_report) {
        const freshRow: Record<string, unknown> = freshAudit;
        // Inherit synth_users from original audit when we did not re-run synth in this request
        const originalSynth = audit.ai_report?.synth_users;
        if (originalSynth && !hasReauditSynth) {
          const mergedReport = {
            ...(freshAudit.ai_report as Record<string, unknown>),
            synth_users: originalSynth,
            synth_inherited: true,
          };
          await updateAuditReport(auditData.id, mergedReport);
          freshRow.ai_report = mergedReport;
        }

        const transformedAudit = transformAudit(freshRow);
        const displayUrl =
          isFlow && audit.flow_images?.length
            ? (await createScreenshotSignedUrl(audit.flow_images[0], 3600)) ?? null
            : await createScreenshotSignedUrl(audit.screenshot_url, 3600);
        setSelectedAuditSignedUrl(displayUrl);
        setSelectedAudit(transformedAudit);
      }
    } catch (error) {
      console.error("Re-audit error:", error);
      toast.error(error instanceof Error ? error.message : "Re-audit failed");
    } finally {
      setUploading(false);
      setAnalyzing(null);
      setIsSynthPending(false);
    }
  };

  return { handleReauditWithFeedbackOnly };
}
