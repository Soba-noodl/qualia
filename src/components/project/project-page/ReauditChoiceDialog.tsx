import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RefreshCw, Upload } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Audit } from "@/types/audit";
import type { ReAuditContext } from "./types";

/** Parse legacy stored screen_context (when user_data was embedded) for re-audit pre-fill. */
const parseStoredScreenContext = (stored: string | null | undefined): { screenContext: string; userData: string } => {
  if (!stored || typeof stored !== "string") return { screenContext: "", userData: "" };
  const marker = "\n\nUser data:\n";
  const idx = stored.indexOf(marker);
  if (idx === -1) return { screenContext: stored.trim(), userData: "" };
  return {
    screenContext: stored.slice(0, idx).trim(),
    userData: stored.slice(idx + marker.length).trim(),
  };
};

interface ReauditChoiceDialogProps {
  open: boolean;
  auditForReaudit: Audit | null;
  uploading: boolean;
  onClose: () => void;
  onFeedbackOnly: (audit: Audit) => void;
  onReauditWithChanges: (context: ReAuditContext, followUpAuditId: string) => void;
}

/** Re-audit choice modal: feedback-only re-run vs. upload changed screens. */
export function ReauditChoiceDialog({
  open,
  auditForReaudit,
  uploading,
  onClose,
  onFeedbackOnly,
  onReauditWithChanges,
}: ReauditChoiceDialogProps) {
  const { t } = useLanguage();

  return (
    <Dialog open={open} onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}>
      <DialogContent className="sm:max-w-md glass border-border max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-base">{t("reauditChoiceTitle")}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-1 flex-col min-h-0 pt-2">
          <div className="space-y-2 overflow-y-auto min-h-0 flex-1 pr-1">
            <Button
              variant="outline"
              className="w-full justify-start h-auto min-h-12 py-3 px-3 flex items-start gap-2 text-left normal-case"
              onClick={() => auditForReaudit && onFeedbackOnly(auditForReaudit)}
              disabled={uploading || !auditForReaudit}
            >
              <RefreshCw className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="font-medium text-sm break-words whitespace-normal">
                  {t("reauditWithFeedbackOnly")}
                </p>
                <p className="text-xs text-muted-foreground font-normal break-words whitespace-normal leading-snug mt-0.5">
                  {t("reauditWithFeedbackOnlyDesc")}
                </p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start h-auto min-h-12 py-3 px-3 flex items-start gap-2 text-left normal-case"
              onClick={() => {
                if (!auditForReaudit) return;
                const isPrototype =
                  auditForReaudit.ai_report?.analysis_mode === "prototype" ||
                  auditForReaudit.source === "prototype-crawl";
                const isFlow =
                  !isPrototype &&
                  auditForReaudit.flow_images &&
                  Array.isArray(auditForReaudit.flow_images) &&
                  auditForReaudit.flow_images.length > 1;
                const parsed = parseStoredScreenContext(auditForReaudit.screen_context ?? "");
                const screenContext =
                  auditForReaudit.user_data != null
                    ? (auditForReaudit.screen_context ?? "").trim()
                    : parsed.screenContext;
                const userData = (auditForReaudit.user_data ?? parsed.userData)?.trim() ?? "";
                const synthIds = auditForReaudit.ai_report?.synth_users?.results?.map((r) => r.persona_id) ?? [];
                onReauditWithChanges(
                  {
                    type: isPrototype ? "prototype" : isFlow ? "flow" : "single",
                    screenContext,
                    ...(userData ? { userData } : {}),
                    ...(synthIds.length > 0 ? { synthPersonaIds: synthIds } : {}),
                  },
                  auditForReaudit.id
                );
              }}
              disabled={!auditForReaudit}
            >
              <Upload className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="font-medium text-sm break-words whitespace-normal">
                  {t("reauditAfterChangesToMockup")}
                </p>
                <p className="text-xs text-muted-foreground font-normal break-words whitespace-normal leading-snug mt-0.5">
                  {t("reauditAfterChangesDesc")}
                </p>
              </div>
            </Button>
          </div>
          <div className="flex justify-end pt-3 flex-shrink-0 border-t border-border/50 mt-3">
            <Button
              variant="ghost"
              onClick={() => {
                onClose();
              }}
            >
              {t("cancel")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
