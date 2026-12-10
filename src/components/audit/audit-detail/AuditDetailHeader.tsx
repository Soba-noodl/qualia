import { X, RefreshCw } from "lucide-react";
import { LogoIcon } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDateTime } from "@/lib/date-format";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import ExportMenu from "./ExportMenu";
import type { useAuditExport } from "./use-audit-export";

interface AuditDetailHeaderProps {
  audit: AuditDetailProps["audit"];
  aiReport: AiReport;
  isAutoMode: boolean;
  isPrototypeMode: boolean;
  isFlowMode: boolean;
  exportState: ReturnType<typeof useAuditExport>;
  onReAuditRequest: AuditDetailProps["onReAuditRequest"];
  onClose: () => void;
}

/** Report title, date/frame count, export menu, re-audit and close buttons. */
export default function AuditDetailHeader({ audit, aiReport, isAutoMode, isPrototypeMode, isFlowMode, exportState, onReAuditRequest, onClose }: AuditDetailHeaderProps) {
  const { t } = useLanguage();

  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <LogoIcon className="h-6 w-6" />
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-semibold">
              {isAutoMode ? "Auto-Audit Report" : isPrototypeMode ? "Prototype Report" : isFlowMode ? "Flow Analysis Report" : "Audit Report"}
            </h1>
            {aiReport?.deep_figma_ui && (
              // q-disable-next-line DS-COLOR-001 (intentional brand violet for premium "Deep Figma UI Analysis" badge — distinguishes paid feature, not a semantic state)
              // eslint-disable-next-line qualia-compliance/ds-color-001-no-raw-palette -- intentional premium badge: violet distinguishes paid Deep Figma UI Analysis feature
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-violet-500/10 border border-violet-500/30 text-violet-200">
                Deep Figma UI Analysis
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(audit.created_at)}
            {isAutoMode && ` • ${audit.flow_images?.length ?? 0} screens`}
            {isPrototypeMode && ` • ${audit.flow_images?.length ?? 0} frames`}
            {isFlowMode && ` • ${audit.flow_images?.length} steps`}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ExportMenu exportState={exportState} />
        {onReAuditRequest && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onReAuditRequest();
                onClose();
              }}
              className="gap-2"
              data-tour="reaudit-button"
            >
              <RefreshCw className="h-4 w-4" />
              {t("reAuditButton")}
            </Button>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="hover:bg-surface-2"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
