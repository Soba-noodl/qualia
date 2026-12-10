import type { Dispatch, ReactNode, SetStateAction } from "react";
import AuditContextCard from "@/components/audit/AuditContextCard";
import ImageAnnotator, { type IssueRectOverlay } from "@/components/audit/ImageAnnotator";
import { useLanguage } from "@/contexts/LanguageContext";
import { isScreenshotExpired } from "@/lib/screenshot-retention";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import type { buildAuditIssues } from "./build-audit-issues";
import type { AuditDetailTab } from "./types";
import SynthTabbedColumn from "./SynthTabbedColumn";

interface SingleScreenLayoutProps {
  audit: AuditDetailProps["audit"];
  aiReport: AiReport;
  projectContext: AuditDetailProps["projectContext"];
  personas: AuditDetailProps["personas"];
  hoveredIssueId: string | null;
  setHoveredIssueId: (issueId: string | null) => void;
  handleMarkerClick: (issueId: string) => void;
  isSynthPending?: boolean;
  activeTab: AuditDetailTab;
  setActiveTab: Dispatch<SetStateAction<AuditDetailTab>>;
  analysisContent: ReactNode;
  feedbackCard: ReactNode;
  isPinProvider: boolean;
  localizedIssues: ReturnType<typeof buildAuditIssues>["localizedIssues"];
  singleScreenRectOverlays: IssueRectOverlay[];
}

/** Single-screen layout: annotated screenshot + context left, analysis right. */
export default function SingleScreenLayout({
  audit,
  aiReport,
  projectContext,
  personas,
  hoveredIssueId,
  setHoveredIssueId,
  handleMarkerClick,
  isSynthPending,
  activeTab,
  setActiveTab,
  analysisContent,
  feedbackCard,
  isPinProvider,
  localizedIssues,
  singleScreenRectOverlays,
}: SingleScreenLayoutProps) {
  const { t } = useLanguage();

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      {/* Left Column - Visual & Context (Sticky Wrapper) */}
      <div className="lg:col-span-2">
        <div className="lg:sticky lg:top-8 space-y-6 h-fit">
          {/* Screenshot Preview with Markers */}
          <div data-tour="analyzed-image">
            {isPinProvider && (
              <ImageAnnotator
                imageUrl={audit.screenshot_url}
                issues={localizedIssues}
                hoveredIssueId={hoveredIssueId}
                onMarkerHover={setHoveredIssueId}
                onMarkerClick={handleMarkerClick}
                projectName={projectContext.name}
                loadErrorLabel={t("screenshotLoadError")}
                isExpired={isScreenshotExpired(audit.created_at)}
                expiredTitle={t("screenshotExpiredTitle")}
                expiredTooltip={t("screenshotExpiredTooltip")}
                // T-079: precise pin rectangles when the plugin shipped node maps.
                // Empty array (default) means the audit predates T-079 or came
                // from the webapp — center markers fall back to box_2d.
                rectOverlays={singleScreenRectOverlays}
              />
            )}
            {!isPinProvider && (
              <ImageAnnotator
                imageUrl={audit.screenshot_url}
                issues={[]}
                hoveredIssueId={null}
                onMarkerHover={() => undefined}
                onMarkerClick={() => undefined}
                projectName={projectContext.name}
                loadErrorLabel={t("screenshotLoadError")}
                isExpired={isScreenshotExpired(audit.created_at)}
                expiredTitle={t("screenshotExpiredTitle")}
                expiredTooltip={t("screenshotExpiredTooltip")}
                // T-079: even non-pin providers benefit from layer-id-based
                // overlays when the plugin shipped node maps.
                rectOverlays={singleScreenRectOverlays}
              />
            )}
          </div>

          {/* Context Card */}
          <AuditContextCard
            screenGoal={audit.screen_context || null}
            isFlowAudit={false}
            userData={audit.user_data ?? null}
            mission={projectContext.mission}
            personas={personas}
            selectedPersonaNames={audit.selected_personas?.map(p => p.name)}
            constraints={projectContext.constraints}
            contextImages={audit.context_images}
          />
        </div>
      </div>

      {/* Right Column - Analysis */}
      <SynthTabbedColumn
        aiReport={aiReport}
        isSynthPending={isSynthPending}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        analysisContent={analysisContent}
        feedbackCard={feedbackCard}
      />
    </div>
  );
}
