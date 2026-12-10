import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { createScreenshotSignedUrl } from "@/services/storage.service";
import { useLanguage } from "@/contexts/LanguageContext";
import { queryKeys } from "@/lib/query-keys";
import type { Audit } from "@/types/audit";
import type { AuditRunDeps } from "./types";

interface UseProjectUrlParamsArgs {
  id: string | undefined;
  auditsData: Audit[];
  setSelectedAudit: AuditRunDeps["setSelectedAudit"];
  setSelectedAuditSignedUrl: AuditRunDeps["setSelectedAuditSignedUrl"];
}

/** URL-param side effects of the project page: OAuth return (`?integration=`) and audit deep-link (`?audit=`). */
export function useProjectUrlParams({
  id,
  auditsData,
  setSelectedAudit,
  setSelectedAuditSignedUrl,
}: UseProjectUrlParamsArgs) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const deepLinkAuditApplied = useRef(false);

  // Handle OAuth return (Drive/Notion connect from edit dialog)
  useEffect(() => {
    const integration = searchParams.get("integration");
    const status = searchParams.get("status");
    if ((integration === "google_drive" || integration === "notion") && status === "success") {
      toast.success(t("integrationConnectSuccess"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.integrations.status() });
      try { sessionStorage.removeItem("oauth_return"); } catch { /* ignore */ }
      const next = new URLSearchParams(searchParams);
      next.delete("integration");
      next.delete("status");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, queryClient, t]);

  // Deep-link: open a specific audit when URL has ?audit=:auditId (e.g. from Figma plugin "View full report")
  useEffect(() => {
    const auditId = searchParams.get("audit");
    if (!auditId || !id || deepLinkAuditApplied.current) return;
    const audit = auditsData.find((a) => a.id === auditId);
    if (!audit) return;
    deepLinkAuditApplied.current = true;
    setSelectedAudit(audit);
    const pathOrUrl = audit.screenshot_url;
    if (!pathOrUrl) {
      setSelectedAuditSignedUrl("/placeholder.svg");
      return;
    }
    if (pathOrUrl.startsWith("http")) {
      setSelectedAuditSignedUrl(pathOrUrl);
      return;
    }
    void createScreenshotSignedUrl(pathOrUrl, 3600).then((signed) => {
      setSelectedAuditSignedUrl(signed ?? "/placeholder.svg");
    });
    // setSelectedAudit / setSelectedAuditSignedUrl are stable useState setters passed in from the page.
  }, [id, searchParams, auditsData, setSelectedAudit, setSelectedAuditSignedUrl]);
}
