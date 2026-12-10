import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Info } from "lucide-react";
import { type IssueRectOverlay } from "@/components/audit/ImageAnnotator";
import { resolveLayerIds } from "@/lib/resolve-layer-ids";
import UserDataNudge from "@/components/audit/UserDataNudge";
import ContextDocNudge from "@/components/audit/ContextDocNudge";
import { AuditProvenanceRow } from "@/components/audit/AuditProvenanceRow";
import { useResultsTour } from "@/hooks/use-product-tour";
import { TourBridge } from "@/components/shared/TourBridge";
import {
  useUpdateAuditFeedback,
  useAuditIssueFeedback,
  useUpsertAuditIssueFeedback,
  type IssueFeedbackStance,
} from "@/hooks/use-audits";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import type { AiReport, FlowTransition, FlowAnalysis, Finding, AccessibilityBlock, SynthUserResult, SynthUsersBlock, CrossSession, DesignSystemBlock, PrototypeCompleteness, BoundingBox } from "@/types/audit";
import { ExportPresetModal } from "@/components/audit/ExportPresetModal";
import { useQueryClient } from "@tanstack/react-query";
import { PluginCTABanner } from "@/components/audit/PluginCTABanner";
import { ISSUE_HIGHLIGHT_CLEAR_MS, SCROLL_HIGHLIGHT_CLEAR_MS } from "@/components/audit/audit-detail/constants";
import type { IssueFeedbackDraft } from "@/components/audit/audit-detail/types";
import { buildAuditIssues } from "@/components/audit/audit-detail/build-audit-issues";
import { buildEngines } from "@/components/audit/audit-detail/engine-config";
import { useReauditExplanation } from "@/components/audit/audit-detail/use-reaudit-explanation";
import { useAuditExport } from "@/components/audit/audit-detail/use-audit-export";
import AuditDetailHeader from "@/components/audit/audit-detail/AuditDetailHeader";
import ReauditSection from "@/components/audit/audit-detail/ReauditSection";
import ScoreOverview from "@/components/audit/audit-detail/ScoreOverview";
import EngineBreakdown from "@/components/audit/audit-detail/EngineBreakdown";
import FeedbackCard from "@/components/audit/audit-detail/FeedbackCard";
import MultiFrameLayout from "@/components/audit/audit-detail/MultiFrameLayout";
import FlowLayout from "@/components/audit/audit-detail/FlowLayout";
import SingleScreenLayout from "@/components/audit/audit-detail/SingleScreenLayout";

interface Persona {
  id: string;
  name: string;
  description: string;
}

// Computed marker position (percentage-based for CSS)
interface MarkerPosition {
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
}

export interface AuditDetailProps {
  audit: {
    id: string;
    screenshot_url: string;
    /** Storage path (before signing) for same-screen comparison; if set, use this for isFeedbackOnlyReaudit */
    screenshot_storage_path?: string;
    flow_images?: string[] | null;
    context_images?: string[] | null;
    created_at: string;
    screen_context?: string | null;
    user_data?: string | null;
    feedback_rating?: number | null;
    feedback_comment?: string | null;
    follow_up_audit_id?: string | null;
    reaudit_explanation?: string | null;
    selected_personas?: Array<{ name: string; description: string }> | null;
    ai_provider?: string | null;
    /**
     * T-079: per-frame node maps captured by the plugin. Aligned 1:1 with
     * the exported images. Used to resolve `layer_ids` from the LLM response
     * into pixel rectangles. Null for webapp audits and pre-T-079 plugin runs.
     */
    node_maps?: Array<Array<{ id: string; name: string; type: string; bounds: [number, number, number, number] }>> | null;
    /** T-079: scale factor used by the plugin's exportAsync (e.g. 2 / 1.25 / 1). */
    export_scale?: number | null;
  };
  aiReport: AiReport;
  projectContext: {
    name: string;
    mission: string;
    persona: string;
    constraints: string | null;
    language?: string;
  };
  personas: Persona[];
  projectId: string;
  onClose: () => void;
  userId?: string;
  onReAuditRequest?: () => void;
  /** When provided, re-audit boxes show a link to open the previous audit (same modal, switch to that audit) */
  onOpenAuditId?: (auditId: string) => void;
  previousAudit?: { id: string; overall_score: number | null; screenshot_url?: string | null; flow_images?: string[] | null; ai_report?: { score: number; one_big_thing?: string } | null } | null;
  /** The most recent re-audit of this audit, if any. Shown as a "View latest re-audit" link. */
  latestReaudit?: { id: string } | null;
  /** Synth analysis is still running in the background */
  isSynthPending?: boolean;
  /** When provided, prototype audits show an Add Synth Card; called when user runs post-hoc synth */
  onRunSynth?: (personaIds: string[]) => Promise<void>;
  /** When true, show a one-time nudge to install the Figma plugin (used after auditing via Figma URL from web app) */
  showPluginCTA?: boolean;
}

const AuditDetail = ({ audit, aiReport, projectContext, personas, projectId, onClose, userId, onReAuditRequest, onOpenAuditId, previousAudit, latestReaudit, isSynthPending, onRunSynth, showPluginCTA }: AuditDetailProps) => {
  const { t, language } = useLanguage();
  const { session, user } = useAuth();
  const queryClient = useQueryClient();
  const [expandedEngine, setExpandedEngine] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"ux" | "synth" | "design_system">("ux");
  const [synthRetryIds, setSynthRetryIds] = useState<string[] | null>(null);

  // Reset retry state when navigating to a different audit so the AddSynthCard
  // starts fresh ("Add", not "Retry") for each audit.
  useEffect(() => {
    setSynthRetryIds(null);
  }, [audit.id]);

  // If the synth tab disappears (e.g. failed run cleared pending without writing synth_users),
  // fall back to the UX tab so the right column doesn't render blank.
  useEffect(() => {
    if (activeTab === "synth" && !aiReport.synth_users && !isSynthPending) {
      setActiveTab("ux");
    }
  }, [activeTab, aiReport.synth_users, isSynthPending]);

  const [hoveredIssueId, setHoveredIssueId] = useState<string | null>(null);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(null);
  const [currentFlowSlideIndex, setCurrentFlowSlideIndex] = useState(0);
  const [feedbackRating, setFeedbackRating] = useState<number | null>(audit.feedback_rating ?? null);
  const [feedbackComment, setFeedbackComment] = useState(audit.feedback_comment ?? "");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(!!audit.feedback_rating);
  const issueRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const { startTour, destroyTour } = useResultsTour();
  const updateFeedback = useUpdateAuditFeedback(projectId);
  const { data: issueFeedbackList = [] } = useAuditIssueFeedback(audit.id);
  const previousAuditId = audit.follow_up_audit_id ?? undefined;
  const { data: previousFeedbackList = [] } = useAuditIssueFeedback(previousAuditId);
  const upsertIssueFeedback = useUpsertAuditIssueFeedback();

  const [feedbackDraft, setFeedbackDraft] = useState<Record<string, IssueFeedbackDraft>>({});
  const [previousFeedbackExpanded, setPreviousFeedbackExpanded] = useState(false);

  useEffect(() => {
    setFeedbackDraft({});
  }, [audit.id]);

  const issueFeedbackByKey = useMemo(() => {
    const map = new Map<string, { stance: IssueFeedbackStance; reason: string | null }>();
    for (const row of issueFeedbackList) {
      const key = `${row.engine_id}-${row.issue_index}`;
      map.set(key, { stance: row.stance as IssueFeedbackStance, reason: row.reason });
    }
    return map;
  }, [issueFeedbackList]);

  // Determine render mode — auto-crawl takes priority over flow
  const isPrototypeMode = aiReport.analysis_mode === "prototype";
  const isAutoMode = aiReport.analysis_mode === "auto";
  const isFlowMode = !isAutoMode && !isPrototypeMode && !!(audit.flow_images && audit.flow_images.length > 1);

  // T-076: Pin-drift workaround — pins only work reliably on Gemini (trained on 0-1000 bbox format).
  // Null provider = legacy audit (pre-BYOK, platform Gemini key), treat as Gemini.
  const isPinProvider = !audit.ai_provider || audit.ai_provider === "gemini";

  const [selectedThumbnailIndex, setSelectedThumbnailIndex] = useState<number | null>(null);

  // Start results tour when component mounts
  useEffect(() => {
    startTour();
    return () => destroyTour();
  }, [startTour, destroyTour]);

  // Build flat list of all issues with unique IDs for marker sync
  // Only localized issues (with valid location) get numbered markers
  const { allIssues, localizedIssues, flowIssues } = useMemo(
    () =>
      buildAuditIssues(
        {
          engines: aiReport.engines,
          accessibility: aiReport.accessibility,
          prototype_completeness: aiReport.prototype_completeness,
          cross_frame: aiReport.cross_frame,
        },
        { isFlowMode, isAutoMode, isPrototypeMode },
      ),
    [aiReport.engines, aiReport.accessibility, aiReport.prototype_completeness, aiReport.cross_frame, isFlowMode, isAutoMode, isPrototypeMode],
  );

  /**
   * T-079: per-issue rectangle overlays for the SINGLE-screen renderer.
   *
   * Walks `localizedIssues` and tries `resolveLayerIds(issue.layer_ids, ...)`.
   * Falls back to nothing (so the existing center-marker continues to render
   * from `box_2d` via `MarkerOverlay`). Flow / prototype renderers use the
   * carousel + a separate path that we deliberately don't touch in this PR;
   * T-078 (grid overlay) handles those.
   */
  const singleScreenRectOverlays = useMemo<IssueRectOverlay[]>(() => {
    if (isFlowMode || isAutoMode || isPrototypeMode) return [];
    const nodeMap = Array.isArray(audit.node_maps) && audit.node_maps.length > 0
      ? audit.node_maps[0]
      : null;
    const exportScale = typeof audit.export_scale === "number" ? audit.export_scale : null;
    if (!nodeMap || !exportScale) return [];
    const overlays: IssueRectOverlay[] = [];
    for (const issue of localizedIssues) {
      const rect = resolveLayerIds(issue.layer_ids, nodeMap, exportScale);
      if (!rect) continue;
      overlays.push({ issueId: issue.id, rect });
    }
    return overlays;
  }, [audit.node_maps, audit.export_scale, isFlowMode, isAutoMode, isPrototypeMode, localizedIssues]);

  // Scroll to issue card when marker is clicked
  const handleMarkerClick = useCallback((issueId: string) => {
    // Switch to UX tab if currently on synth tab so the issue is visible
    setActiveTab("ux");

    // First expand the engine section (engineId for "accessibility-contrast-0" is "accessibility")
    const engineId = issueId.split("-")[0];
    setExpandedEngine(engineId);

    // In flow/prototype mode, if this issue has an imageIndex, navigate carousel/thumbnail to that step
    const issue = allIssues.find((i) => i.id === issueId);
    if (issue?.imageIndex != null) {
      if (isFlowMode) setCurrentFlowSlideIndex(issue.imageIndex);
      else if (isPrototypeMode) setSelectedThumbnailIndex(issue.imageIndex);
    }
    
    // Then scroll after a brief delay for the section to expand
    setTimeout(() => {
      const ref = issueRefs.current.get(issueId);
      if (ref) {
        ref.scrollIntoView({ behavior: "smooth", block: "center" });
        
        // Trigger highlight animation
        setHighlightedIssueId(issueId);
        
        // Remove highlight after animation completes
        setTimeout(() => {
          setHighlightedIssueId(null);
        }, SCROLL_HIGHLIGHT_CLEAR_MS);
      }
    }, 150);
  }, [allIssues, isFlowMode, isPrototypeMode]);

  // Handle clicking on an issue card - navigate carousel/thumbnail to that image and highlight marker
  const handleIssueCardClick = useCallback((issueId: string) => {
    if (!isFlowMode && !isPrototypeMode) return;

    // Find the issue to get its imageIndex
    const issue = allIssues.find(i => i.id === issueId);
    if (!issue || issue.imageIndex === null || issue.imageIndex === undefined) return;

    // Navigate to the correct frame/slide
    if (isFlowMode) setCurrentFlowSlideIndex(issue.imageIndex);
    else if (isPrototypeMode) setSelectedThumbnailIndex(issue.imageIndex);

    // Highlight the marker on that frame
    setHighlightedIssueId(issueId);

    // Remove highlight after animation
    setTimeout(() => {
      setHighlightedIssueId(null);
    }, ISSUE_HIGHLIGHT_CLEAR_MS);
  }, [isFlowMode, isPrototypeMode, allIssues]);

  const { reAuditExplanation, reAuditExplanationLoading, reAuditDelta, isFeedbackOnlyReaudit } = useReauditExplanation({
    audit,
    previousAudit,
    aiReport,
    session,
    language,
    projectId,
    queryClient,
  });

  const exportState = useAuditExport({
    audit,
    aiReport,
    projectContext,
    previousAudit,
    isFlowMode,
    isPrototypeMode,
    localizedIssues,
    reAuditExplanation,
    language,
    t,
  });
  const { exportingPdf, exportModalOpen, setExportModalOpen, handleExportPptx } = exportState;

  const engines = buildEngines(aiReport, { isFlowMode, isAutoMode, isPrototypeMode });

  const toggleEngine = (id: string) => {
    setExpandedEngine(expandedEngine === id ? null : id);
  };

  // Inline JSX so parent re-renders (e.g. on feedback draft keystroke) don't remount and reset scroll
  const analysisContent = (
    <div className="space-y-6">
      {/* T-077: non-Gemini providers don't get visual highlights yet (grid-overlay
          technique pending). Banner sets expectations; pins are Gemini-only for now. */}
      {!isPinProvider && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-foreground/80">
          <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden />
          <span>{t("nonGeminiPinBanner")}</span>
        </div>
      )}
      <ReauditSection
        audit={audit}
        previousAudit={previousAudit}
        latestReaudit={latestReaudit}
        onOpenAuditId={onOpenAuditId}
        reAuditDelta={reAuditDelta}
        isFeedbackOnlyReaudit={isFeedbackOnlyReaudit}
        reAuditExplanation={reAuditExplanation}
        reAuditExplanationLoading={reAuditExplanationLoading}
        previousFeedbackList={previousFeedbackList}
        previousFeedbackExpanded={previousFeedbackExpanded}
        setPreviousFeedbackExpanded={setPreviousFeedbackExpanded}
      />

      <UserDataNudge userData={audit.user_data} />
      <ContextDocNudge projectId={projectId} />

      <ScoreOverview
        aiReport={aiReport}
        engines={engines}
        isAutoMode={isAutoMode}
        isPrototypeMode={isPrototypeMode}
        isFlowMode={isFlowMode}
      />

      <EngineBreakdown
        aiReport={aiReport}
        engines={engines}
        expandedEngine={expandedEngine}
        toggleEngine={toggleEngine}
        isAutoMode={isAutoMode}
        auditId={audit.id}
        allIssues={allIssues}
        hoveredIssueId={hoveredIssueId}
        setHoveredIssueId={setHoveredIssueId}
        highlightedIssueId={highlightedIssueId}
        isFlowMode={isFlowMode}
        isPrototypeMode={isPrototypeMode}
        issueRefs={issueRefs}
        handleIssueCardClick={handleIssueCardClick}
        feedbackDraft={feedbackDraft}
        setFeedbackDraft={setFeedbackDraft}
        issueFeedbackByKey={issueFeedbackByKey}
        upsertIssueFeedback={upsertIssueFeedback}
      />
    </div>
  );

  const feedbackCard = (
                  <FeedbackCard
                    auditId={audit.id}
                    feedbackRating={feedbackRating}
                    setFeedbackRating={setFeedbackRating}
                    feedbackComment={feedbackComment}
                    setFeedbackComment={setFeedbackComment}
                    feedbackSubmitted={feedbackSubmitted}
                    setFeedbackSubmitted={setFeedbackSubmitted}
                    updateFeedback={updateFeedback}
                  />
  );

  return (
    <>
      {/* Happy path bridge */}
      <TourBridge
        bridgeName="after_results"
        targetSelector='[data-tour="export-button"]'
        label="Export your findings to share with your team"
        position="bottom"
      />
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm overflow-y-auto">
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <AuditDetailHeader
            audit={audit}
            aiReport={aiReport}
            isAutoMode={isAutoMode}
            isPrototypeMode={isPrototypeMode}
            isFlowMode={isFlowMode}
            exportState={exportState}
            onReAuditRequest={onReAuditRequest}
            onClose={onClose}
          />

          <div className="mb-6">
            <AuditProvenanceRow auditId={audit.id} />
          </div>

          {/* CTA C: one-time nudge after auditing via Figma URL from web app */}
          {showPluginCTA && (
            <PluginCTABanner
              variant="inline"
              storageKey="plugin_cta_audit_result_dismissed"
              className="mb-4"
            />
          )}

          {/* Layout depends on mode */}
          {(isAutoMode || isPrototypeMode) ? (
            <MultiFrameLayout
              audit={audit}
              aiReport={aiReport}
              projectContext={projectContext}
              personas={personas}
              isPrototypeMode={isPrototypeMode}
              flowIssues={flowIssues}
              selectedThumbnailIndex={selectedThumbnailIndex}
              setSelectedThumbnailIndex={setSelectedThumbnailIndex}
              hoveredIssueId={hoveredIssueId}
              highlightedIssueId={highlightedIssueId}
              handleMarkerClick={handleMarkerClick}
              isSynthPending={isSynthPending}
              onRunSynth={onRunSynth}
              synthRetryIds={synthRetryIds}
              setSynthRetryIds={setSynthRetryIds}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              analysisContent={analysisContent}
              feedbackCard={feedbackCard}
            />
          ) : isFlowMode ? (
            /* FLOW MODE: 2-Column Layout with Carousel */
            <FlowLayout
              audit={audit}
              aiReport={aiReport}
              projectContext={projectContext}
              personas={personas}
              hoveredIssueId={hoveredIssueId}
              setHoveredIssueId={setHoveredIssueId}
              handleMarkerClick={handleMarkerClick}
              isSynthPending={isSynthPending}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              analysisContent={analysisContent}
              feedbackCard={feedbackCard}
              isFlowMode={isFlowMode}
              flowIssues={flowIssues}
              currentFlowSlideIndex={currentFlowSlideIndex}
              setCurrentFlowSlideIndex={setCurrentFlowSlideIndex}
              highlightedIssueId={highlightedIssueId}
            />
          ) : (
            /* SINGLE SCREEN MODE: 2-Column Layout */
            <SingleScreenLayout
              audit={audit}
              aiReport={aiReport}
              projectContext={projectContext}
              personas={personas}
              hoveredIssueId={hoveredIssueId}
              setHoveredIssueId={setHoveredIssueId}
              handleMarkerClick={handleMarkerClick}
              isSynthPending={isSynthPending}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              analysisContent={analysisContent}
              feedbackCard={feedbackCard}
              isPinProvider={isPinProvider}
              localizedIssues={localizedIssues}
              singleScreenRectOverlays={singleScreenRectOverlays}
            />
          )}
        </div>
      </div>
    </div>

    <ExportPresetModal
      open={exportModalOpen}
      onOpenChange={setExportModalOpen}
      onExport={handleExportPptx}
      loading={exportingPdf}
    />
    </>
  );
};

export default AuditDetail;
