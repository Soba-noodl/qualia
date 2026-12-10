import { useState, useCallback } from "react";
import type { useLanguage } from "@/contexts/LanguageContext";
import { useIntegrationStatus } from "@/hooks/use-integrations";
import { createScreenshotSignedUrl, createScreenshotSignedUrls } from "@/services/storage.service";
import { invokeReframeExport } from "@/services/integration.service";
import { exportAuditPptx, type ExportPreset, type ExecutiveReframedContent } from "@/lib/export-audit-pptx";
import { exportAuditAi } from "@/lib/export-audit-ai";
import { formatDate } from "@/lib/date-format";
import { toast } from "@/components/ui/sonner";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import type { IssueItem } from "./build-audit-issues";
import { PROMPT_COPIED_TOAST_MS } from "./constants";

interface UseAuditExportArgs {
  audit: AuditDetailProps["audit"];
  aiReport: AiReport;
  projectContext: AuditDetailProps["projectContext"];
  previousAudit: AuditDetailProps["previousAudit"];
  isFlowMode: boolean;
  isPrototypeMode: boolean;
  localizedIssues: IssueItem[];
  reAuditExplanation: string | null;
  language: ReturnType<typeof useLanguage>["language"];
  t: ReturnType<typeof useLanguage>["t"];
}

/** Export menu state and handlers: PPTX, Markdown, and the "Export to Claude" prompt. */
export function useAuditExport({ audit, aiReport, projectContext, previousAudit, isFlowMode, isPrototypeMode, localizedIssues, reAuditExplanation, language, t }: UseAuditExportArgs) {
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [claudeDialogOpen, setClaudeDialogOpen] = useState(false);
  const [mcpSetupOpen, setMcpSetupOpen] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const { data: integrationStatus } = useIntegrationStatus();
  const mcpConnected = !!integrationStatus?.mcp;

  const handleExportPptx = useCallback(async (preset: ExportPreset) => {
    setExportingPdf(true);
    try {
      const fetchBlob = async (url: string): Promise<Blob | null> => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return null;
          return await resp.blob();
        } catch (e) {
          // Export proceeds with missing image rather than aborting — surface in dev console
          console.warn("[AuditDetail.exportPptx] failed to fetch image blob:", e);
          return null;
        }
      };

      // Resolve signed URLs
      let screenshotBlob: Blob | null = null;
      let flowImageBlobs: (Blob | null)[] = [];
      let contextImageBlobs: (Blob | null)[] = [];

      if ((isFlowMode || isPrototypeMode) && audit.flow_images && audit.flow_images.length > 0) {
        const signedUrls = await createScreenshotSignedUrls(audit.flow_images);
        flowImageBlobs = await Promise.all(signedUrls.map(fetchBlob));
      } else {
        const signedUrl = await createScreenshotSignedUrl(audit.screenshot_url);
        if (signedUrl) screenshotBlob = await fetchBlob(signedUrl);
      }

      if (audit.context_images && audit.context_images.length > 0) {
        const signedUrls = await createScreenshotSignedUrls(audit.context_images);
        contextImageBlobs = await Promise.all(signedUrls.map(fetchBlob));
      }

      const dateStr = formatDate(audit.created_at);
      const scoreDelta = previousAudit?.overall_score != null
        ? aiReport.score - previousAudit.overall_score
        : null;

      // Build localized issues for screenshot pin legend
      const mappedLocalizedIssues = localizedIssues.map(li => ({
        markerIndex: li.markerIndex,
        x: li.location.x,
        y: li.location.y,
        imageIndex: li.imageIndex ?? null,
        issue: li.issue,
        engineId: li.engineId,
      }));

      // For executive preset: call reframe-export to get AI-reframed content
      let executiveContent: ExecutiveReframedContent | null = null;
      if (preset === "executive") {
        try {
          const allFindings = [
            ...aiReport.engines.system_logic.map(f => ({ issue: f.issue, why_it_matters: f.why_it_matters, engine: "system_logic" })),
            ...aiReport.engines.heuristic.map(f => ({ issue: f.issue, why_it_matters: f.why_it_matters, engine: "heuristic" })),
            ...aiReport.engines.cognitive.map(f => ({ issue: f.issue, why_it_matters: f.why_it_matters, engine: "cognitive" })),
            ...aiReport.engines.interaction.map(f => ({ issue: f.issue, why_it_matters: f.why_it_matters, engine: "interaction" })),
          ];

          const accessibility = aiReport.accessibility;
          const accessibilitySummary = accessibility
            ? (() => {
                const cf = accessibility.contrast_failures?.length ?? 0;
                const ov = accessibility.other_violations?.length ?? 0;
                const lvl = accessibility.wcag_level;
                if (cf === 0 && ov === 0) return `WCAG ${lvl}: Passed`;
                if (cf > 0) return `WCAG ${lvl}: ${cf + ov} violation(s)`;
                return `WCAG ${lvl}: ${ov} issue(s) flagged — manual review needed`;
              })()
            : null;

          const { data, error } = await invokeReframeExport({
            audit_id: audit.id,
            score: aiReport.score,
            one_big_thing: aiReport.one_big_thing,
            findings: allFindings,
            accessibility_summary: accessibilitySummary,
            synth_summary: aiReport.synth_users?.critical_finding ?? null,
            language: projectContext.language ?? language,
          });
          if (error) {
            // Extract the actual response body from FunctionsHttpError
            const body = await (error as { context?: Response }).context?.text?.().catch(() => "") ?? "";
            console.error("[reframe-export] error:", error.message, "| body:", body.slice(0, 300));
          } else {
            executiveContent = data;
          }
        } catch (e) {
          console.error("[reframe-export] catch:", e);
        }
      }

      await exportAuditPptx({
        aiReport,
        projectContext,
        date: dateStr,
        isFlow: !!(isFlowMode || isPrototypeMode),
        isPrototype: !!isPrototypeMode,
        preset,
        screenGoal: audit.screen_context,
        reauditScoreDelta: scoreDelta,
        reauditExplanation: reAuditExplanation,
        screenshotBlob,
        flowImageBlobs,
        contextImageBlobs,
        localizedIssues: mappedLocalizedIssues,
        executiveContent,
        uiLang: language as "en" | "it",
      });

      setExportModalOpen(false);
    } catch (err) {
      console.error("PPTX export failed:", err);
      toast.error(t("exportReportTitle"), { description: "Could not generate the PPTX." });
    } finally {
      setExportingPdf(false);
    }
  }, [audit, aiReport, projectContext, isFlowMode, isPrototypeMode, localizedIssues, language, reAuditExplanation, previousAudit, t]);

  const handleExportAi = useCallback(() => {
    // screen_context sometimes holds a URL (Figma prototype URL for prototype/flow audits).
    // Never render a URL as "Screen goal" — only show it as prototypeUrl for prototype audits.
    const screenContextIsUrl = !!audit.screen_context && /^https?:\/\//.test(audit.screen_context);
    exportAuditAi({
      aiReport,
      projectContext,
      date: formatDate(audit.created_at),
      isFlow: !!isFlowMode,
      isPrototype: !!isPrototypeMode,
      screenCount: audit.flow_images?.length ?? 1,
      personas: audit.selected_personas ?? [],
      screenGoal: screenContextIsUrl ? null : audit.screen_context,
      prototypeUrl: (isPrototypeMode && screenContextIsUrl) ? audit.screen_context : null,
    });
  }, [audit, aiReport, projectContext, isFlowMode, isPrototypeMode]);

  const exportPrompt = `Fetch my Qualia audit ${audit.id} for ${projectContext.name}. Summarize the findings and ask me which screens or issues to focus on. Once I pick, load those screenshots — then use Qualia's suggestions from the audit (not your own analysis) to produce before/after visual fixes. Your job is to faithfully implement what Qualia already diagnosed. Do not add your own recommendations.`;
  const copyExportPrompt = () => {
    void navigator.clipboard.writeText(exportPrompt);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), PROMPT_COPIED_TOAST_MS);
  };

  return {
    exportingPdf,
    exportModalOpen,
    setExportModalOpen,
    claudeDialogOpen,
    setClaudeDialogOpen,
    mcpSetupOpen,
    setMcpSetupOpen,
    promptCopied,
    mcpConnected,
    handleExportPptx,
    handleExportAi,
    exportPrompt,
    copyExportPrompt,
  };
}
