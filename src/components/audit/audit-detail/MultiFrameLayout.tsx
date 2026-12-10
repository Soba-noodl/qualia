import type { Dispatch, ReactNode, SetStateAction } from "react";
import { Info } from "lucide-react";
import AuditContextCard from "@/components/audit/AuditContextCard";
import AutoCrawlThumbnailStrip from "@/components/audit/AutoCrawlThumbnailStrip";
import AutoCrawlDesignSystem from "@/components/audit/AutoCrawlDesignSystem";
import SynthUserSection from "@/components/audit/SynthUserSection";
import AddSynthCard from "@/components/audit/AddSynthCard";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { isScreenshotExpired } from "@/lib/screenshot-retention";
import type { AiReport } from "@/types/audit";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import type { buildAuditIssues } from "./build-audit-issues";
import type { AuditDetailTab } from "./types";
import SynthPendingCard from "./SynthPendingCard";

interface MultiFrameLayoutProps {
  audit: AuditDetailProps["audit"];
  aiReport: AiReport;
  projectContext: AuditDetailProps["projectContext"];
  personas: AuditDetailProps["personas"];
  isPrototypeMode: boolean;
  flowIssues: ReturnType<typeof buildAuditIssues>["flowIssues"];
  selectedThumbnailIndex: number | null;
  setSelectedThumbnailIndex: (index: number | null) => void;
  hoveredIssueId: string | null;
  highlightedIssueId: string | null;
  handleMarkerClick: (issueId: string) => void;
  isSynthPending?: boolean;
  onRunSynth?: AuditDetailProps["onRunSynth"];
  synthRetryIds: string[] | null;
  setSynthRetryIds: (ids: string[] | null) => void;
  activeTab: AuditDetailTab;
  setActiveTab: Dispatch<SetStateAction<AuditDetailTab>>;
  analysisContent: ReactNode;
  feedbackCard: ReactNode;
}

/** Auto-crawl / prototype layout: thumbnail strip left, tabbed analysis (UX | Design System | Synth) right. */
export default function MultiFrameLayout({
  audit,
  aiReport,
  projectContext,
  personas,
  isPrototypeMode,
  flowIssues,
  selectedThumbnailIndex,
  setSelectedThumbnailIndex,
  hoveredIssueId,
  highlightedIssueId,
  handleMarkerClick,
  isSynthPending,
  onRunSynth,
  synthRetryIds,
  setSynthRetryIds,
  activeTab,
  setActiveTab,
  analysisContent,
  feedbackCard,
}: MultiFrameLayoutProps) {
  const { t } = useLanguage();

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      {/* Left — Thumbnail strip + context */}
      <div className="lg:col-span-2">
        <div className="lg:sticky lg:top-8 space-y-4 h-fit">
          <AutoCrawlThumbnailStrip
            images={audit.flow_images ?? []}
            issues={flowIssues}
            selectedIndex={selectedThumbnailIndex}
            onSelectImage={setSelectedThumbnailIndex}
            hoveredIssueId={hoveredIssueId}
            highlightedIssueId={highlightedIssueId}
            onMarkerClick={handleMarkerClick}
            isExpired={isScreenshotExpired(audit.created_at)}
            expiredTitle={t("screenshotExpiredTitle")}
            expiredTooltip={t("screenshotExpiredTooltip")}
          />
          <AuditContextCard
            screenGoal={audit.screen_context || null}
            isFlowAudit={!isPrototypeMode}
            isPrototypeMode={isPrototypeMode}
            userData={audit.user_data ?? null}
            mission={projectContext.mission}
            personas={personas}
            selectedPersonaNames={audit.selected_personas?.map(p => p.name)}
            constraints={projectContext.constraints}
            contextImages={null}
          />
        </div>
      </div>

      {/* Right — Tabs: UX Analysis | Design System */}
      <div className="lg:col-span-3 space-y-6" data-tour="feedback-sidebar">
        {/* Add Synth Card — shown only when synth not yet run/pending */}
        {isPrototypeMode && !aiReport.synth_users && !isSynthPending && onRunSynth && (
          <AddSynthCard
            onRun={async (personaIds) => {
              setSynthRetryIds(personaIds);
              setActiveTab("synth");
              await onRunSynth(personaIds);
            }}
            isRetry={synthRetryIds !== null}
            initialPersonaIds={synthRetryIds ?? []}
          />
        )}

        {/* Tab bar: 2 tabs (UX | DS) by default, 3 tabs when synth in play */}
        <div className="flex gap-1 p-1 rounded-lg bg-surface-1 border border-border w-full">
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented tab-bar pill (flex-1 px-4 py-1.5, active bg-background shadow-sm) inside a bg-surface-1 track; Button variants have no segmented-tab style and h-10 would overflow the p-1 track */}
          <button
            onClick={() => setActiveTab("ux")}
            className={cn(
              "flex-1 px-4 py-1.5 rounded-md text-sm font-medium transition-colors text-center",
              activeTab === "ux"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            UX Analysis
          </button>
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented tab-bar pill (flex-1 px-4 py-1.5, active bg-background shadow-sm) inside a bg-surface-1 track; Button variants have no segmented-tab style and h-10 would overflow the p-1 track */}
          <button
            onClick={() => setActiveTab("design_system")}
            className={cn(
              "flex-1 px-4 py-1.5 rounded-md text-sm font-medium transition-colors text-center",
              activeTab === "design_system"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Design System
          </button>
          {(aiReport.synth_users || isSynthPending) && (
            // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented tab-bar pill with relative pending badge (flex-1 px-4 py-1.5, active bg-background shadow-sm); Button variants have no segmented-tab style and h-10 would overflow the p-1 track
            <button
              onClick={() => setActiveTab("synth")}
              className={cn(
                "flex-1 px-4 py-1.5 rounded-md text-sm font-medium transition-colors text-center relative",
                activeTab === "synth"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t("synthUserSectionTitle")}
              {isSynthPending && !aiReport.synth_users && (
                <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              )}
            </button>
          )}
        </div>

        {aiReport.synth_inherited && activeTab === "synth" && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-1 border border-border/50 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0" />
            {t("synthInheritedChip")}
          </div>
        )}

        {activeTab === "ux" && analysisContent}

        {activeTab === "design_system" && aiReport.design_system && (
          <AutoCrawlDesignSystem designSystem={aiReport.design_system} />
        )}
        {activeTab === "design_system" && !aiReport.design_system && (
          <div className="glass rounded-xl border border-border px-6 py-10 text-center text-sm text-muted-foreground">
            Design system analysis not available for this report.
          </div>
        )}

        {activeTab === "synth" && isSynthPending && !aiReport.synth_users && (
          <SynthPendingCard />
        )}
        {activeTab === "synth" && aiReport.synth_users && (
          <SynthUserSection synthUsers={aiReport.synth_users} />
        )}

        {activeTab === "ux" && feedbackCard}
      </div>
    </div>
  );
}
