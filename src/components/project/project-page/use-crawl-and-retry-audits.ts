import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { createScreenshotSignedUrl } from "@/services/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { queryKeys } from "@/lib/query-keys";
import { CRAWL_REQUEST_URL, FIGMA_PROTOTYPE_CRAWL_URL } from "@/lib/api";
import type { Audit, UploadPersona } from "@/types/audit";
import type { AutoCrawlPayload } from "@/components/audit/AutoCrawlForm";
import type { PrototypeCrawlPayload } from "@/components/audit/PrototypeCrawlForm";
import type { AuditRunDeps } from "./types";

type AnalyzeWithToasts = (
  auditId: string,
  screenshotUrl: string,
  selectedPersonas?: UploadPersona[],
  screenContext?: string
) => Promise<boolean>;

/** Auto-crawl and prototype-crawl submissions, plus the retry action on a failed audit card. */
export function useCrawlAndRetryAudits(deps: AuditRunDeps, analyzeScreenshot: AnalyzeWithToasts) {
  const { id, project, personas, getSignedUrl, followUpAuditId, setUploading, setUploadModalOpen } = deps;
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user, session } = useAuth();

  const handleAutoAudit = async (payload: AutoCrawlPayload) => {
    if (!user || !id || !project || !session) return;

    setUploading(true);

    try {
      const response = await fetch(CRAWL_REQUEST_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          project_id: id,
          crawl_url: payload.url,
          ...(payload.provider ? { provider: payload.provider } : {}),
          ...(payload.model ? { model: payload.model } : {}),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to start auto-audit");
      }

      const data = await response.json();

      // Single action: GH Actions already triggered, close modal.
      setUploadModalOpen(false);
      toast.success(t("autoAuditCrawling"));
      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      if (user) void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });
    } catch (error) {
      console.error("Auto-audit error:", error);
      const msg = error instanceof Error ? error.message : "Failed to start auto-audit";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handlePrototypeCrawl = async (payload: PrototypeCrawlPayload) => {
    if (!user || !id || !project || !session) return;

    setUploading(true);

    try {
      const selectedPersonas = personas.filter(p => payload.selectedPersonaIds.includes(p.id));
      const personasSnapshot = selectedPersonas.map(p => ({ id: p.id, name: p.name, description: p.description }));
      const personaText = personasSnapshot.length > 0
        ? personasSnapshot.map(p => `${p.name}: ${p.description}`).join("\n\n")
        : "";

      const response = await fetch(FIGMA_PROTOTYPE_CRAWL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          project_id: id,
          figma_url: payload.figmaUrl,
          persona_text: personaText,
          user_data: payload.userData,
          selected_personas: personasSnapshot,
          ...(followUpAuditId ? { follow_up_audit_id: followUpAuditId, reauditType: 'with_changes' } : {}),
          ...(payload.reauditUserNote ? { reauditUserNote: payload.reauditUserNote } : {}),
          ...(payload.provider ? { provider: payload.provider } : {}),
          ...(payload.model ? { model: payload.model } : {}),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Failed to start prototype audit");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setUploadModalOpen(false);
      toast.success(t("prototypeCrawlCrawling"));
      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      if (user) void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });
    } catch (error) {
      console.error("Prototype crawl error:", error);
      const msg = error instanceof Error ? error.message : "Failed to start prototype audit";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleRetryAudit = (audit: Audit) => async (e: React.MouseEvent) => {
    e.stopPropagation();

    // Prototype-crawl audits need a fresh crawl submission, not analyzeScreenshot
    if (audit.source === "prototype-crawl" && audit.screen_context && session) {
      const personasSnapshot = audit.selected_personas ?? [];
      const personaText = personasSnapshot.map(p => `${p.name}: ${p.description}`).join("\n\n");
      try {
        const resp = await fetch(FIGMA_PROTOTYPE_CRAWL_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            project_id: id,
            figma_url: audit.screen_context,
            persona_text: personaText,
            user_data: audit.user_data ?? "",
            selected_personas: personasSnapshot,
          }),
        });
        if (resp.ok) {
          toast.success(t("prototypeCrawlCrawling"));
          await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
        } else {
          const err = await resp.json().catch(() => ({}));
          toast.error(err.error || "Failed to retry prototype audit");
        }
      } catch {
        toast.error("Failed to retry prototype audit");
      }
      return;
    }

    const signedUrl = getSignedUrl(audit.screenshot_url);
    if (signedUrl === "/placeholder.svg") {
      const dataSignedUrl = await createScreenshotSignedUrl(audit.screenshot_url, 3600);
      if (dataSignedUrl) {
        await analyzeScreenshot(
          audit.id,
          dataSignedUrl,
          audit.selected_personas?.map((p) => ({ ...p, id: p.name })) ?? undefined,
          audit.screen_context ?? undefined
        );
        await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      }
    } else {
      await analyzeScreenshot(
        audit.id,
        signedUrl,
        audit.selected_personas?.map((p) => ({ ...p, id: p.name })) ?? undefined,
        audit.screen_context ?? undefined
      );
      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
    }
  };

  return { handleAutoAudit, handlePrototypeCrawl, handleRetryAudit };
}
