import type { Dispatch, ReactNode, SetStateAction } from "react";
import AuditContextCard from "@/components/audit/AuditContextCard";
import FlowImageCarousel from "@/components/audit/FlowImageCarousel";
import { useLanguage } from "@/contexts/LanguageContext";
import { isScreenshotExpired } from "@/lib/screenshot-retention";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import type { buildAuditIssues } from "./build-audit-issues";
import type { AuditDetailTab } from "./types";
import SynthTabbedColumn from "./SynthTabbedColumn";

interface FlowLayoutProps {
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
  isFlowMode: boolean;
  flowIssues: ReturnType<typeof buildAuditIssues>["flowIssues"];
  currentFlowSlideIndex: number;
  setCurrentFlowSlideIndex: (index: number) => void;
  highlightedIssueId: string | null;
}

/** Flow layout: image carousel + context left, analysis right. */
export default function FlowLayout({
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
  isFlowMode,
  flowIssues,
  currentFlowSlideIndex,
  setCurrentFlowSlideIndex,
  highlightedIssueId,
}: FlowLayoutProps) {
  const { t } = useLanguage();

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      {/* Left Column - Carousel & Context (Sticky Wrapper) */}
      <div className="lg:col-span-2">
        <div className="lg:sticky lg:top-8 space-y-6 h-fit">
          {/* Flow Image Carousel with Markers */}
          <div data-tour="analyzed-image">
            <FlowImageCarousel
              images={audit.flow_images ?? []}
              projectName={projectContext.name}
              issues={flowIssues}
              currentSlideIndex={currentFlowSlideIndex}
              onSlideChange={setCurrentFlowSlideIndex}
              hoveredIssueId={hoveredIssueId}
              onMarkerHover={setHoveredIssueId}
              onMarkerClick={handleMarkerClick}
              highlightedIssueId={highlightedIssueId}
              isExpired={isScreenshotExpired(audit.created_at)}
              expiredTitle={t("screenshotExpiredTitle")}
              expiredTooltip={t("screenshotExpiredTooltip")}
            />
          </div>

          {/* Context Card */}
          <AuditContextCard
            screenGoal={audit.screen_context || null}
            isFlowAudit={isFlowMode}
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
