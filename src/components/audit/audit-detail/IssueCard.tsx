import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { BookOpen, Lightbulb } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { getMarkerColor } from "@/lib/marker-colors";
import { stripCoordinateFromReportText } from "@/lib/strip-report-coordinate-text";
import { getPrincipleDescription } from "@/lib/ux-taxonomy";
import type { IssueFeedbackStance, useUpsertAuditIssueFeedback } from "@/hooks/use-audits";
import type { Finding } from "@/types/audit";
import type { IssueItem } from "./build-audit-issues";
import type { IssueFeedbackDraft } from "./types";
import IssueReplyBlock from "./IssueReplyBlock";

/** Props every issue card in the breakdown shares (passed through EngineBreakdown → EngineCard). */
export interface IssueCardSharedProps {
  auditId: string;
  allIssues: IssueItem[];
  hoveredIssueId: string | null;
  setHoveredIssueId: (issueId: string | null) => void;
  highlightedIssueId: string | null;
  isFlowMode: boolean;
  isPrototypeMode: boolean;
  issueRefs: MutableRefObject<Map<string, HTMLDivElement>>;
  handleIssueCardClick: (issueId: string) => void;
  feedbackDraft: Record<string, IssueFeedbackDraft>;
  setFeedbackDraft: Dispatch<SetStateAction<Record<string, IssueFeedbackDraft>>>;
  issueFeedbackByKey: Map<string, { stance: IssueFeedbackStance; reason: string | null }>;
  upsertIssueFeedback: ReturnType<typeof useUpsertAuditIssueFeedback>;
}

interface IssueCardProps extends IssueCardSharedProps {
  engineId: string;
  finding: Finding;
  idx: number;
}

/** One finding inside an expanded engine: marker badge, issue text, principle, suggestion, and the reply block. */
export default function IssueCard({
  engineId,
  finding,
  idx,
  auditId,
  allIssues,
  hoveredIssueId,
  setHoveredIssueId,
  highlightedIssueId,
  isFlowMode,
  isPrototypeMode,
  issueRefs,
  handleIssueCardClick,
  feedbackDraft,
  setFeedbackDraft,
  issueFeedbackByKey,
  upsertIssueFeedback,
}: IssueCardProps) {
  const { t } = useLanguage();
  const issueId = `${engineId}-${idx}`;
  const issueData = allIssues.find((i) => i.id === issueId);
  const isHovered = hoveredIssueId === issueId;


  const isHighlighted = highlightedIssueId === issueId;
  const isGeneral = issueData?.isGeneral ?? true;
  const markerIndex = typeof issueData?.markerIndex === "number" ? issueData.markerIndex : null;

  // Get imageIndex for flow mode navigation
  const imageIndex = issueData?.imageIndex;
  const hasImageIndex = (isFlowMode || isPrototypeMode) && typeof imageIndex === "number";

  return (
    <div
      id={`issue-${markerIndex ?? `general-${idx}`}`}
      ref={(el) => {
        if (el) issueRefs.current.set(issueId, el);
        else issueRefs.current.delete(issueId);
      }}
      className={cn(
        "p-4 rounded-lg bg-surface-1/50 transition-all duration-200",
        isHovered && !isGeneral && "ring-2 ring-primary/50 bg-primary/10",
        isHighlighted && "animate-highlight-pulse ring-2 ring-primary bg-primary/20"
      )}
    >
      <div className="flex gap-3 items-start">
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- interactiveProps spread below conditionally adds role/tabIndex/onClick/onKeyDown only when !isGeneral; jsx-a11y can't statically resolve the spread */}
      <div
        className={cn(
          "flex items-start gap-3 flex-1 min-w-0",
          !isGeneral && "cursor-pointer hover:bg-surface-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        )}
        onMouseEnter={() => !isGeneral && setHoveredIssueId(issueId)}
        onMouseLeave={() => setHoveredIssueId(null)}
        {...(!isGeneral
          ? {
              role: "button" as const,
              tabIndex: 0,
              onClick: () => handleIssueCardClick(issueId),
              onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleIssueCardClick(issueId);
                }
              },
            }
          : {})}
      >
        {/* Numbered badge for localized issues, lightbulb for general tips */}
        {!isGeneral && markerIndex !== null ? (
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: getMarkerColor(markerIndex) }}
          >
            {markerIndex + 1}
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full flex items-center justify-center bg-amber-500/20 shrink-0">
            <span className="text-sm">💡</span>
          </div>
        )}
        <div className="flex-1 min-w-0">
          {/* Frame indicator for flow/prototype mode */}
          {hasImageIndex && (
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-foreground font-medium">
                {isPrototypeMode ? `Screen ${imageIndex + 1}` : `Step ${imageIndex + 1}`}
              </span>
              <span className="text-[10px] text-muted-foreground">Click to view</span>
            </div>
          )}
          {/* Issue title — same layout for single and flow (title only; no Trigger/Psychology/Risk) */}
          <p className="font-semibold text-sm text-foreground mb-3 leading-relaxed whitespace-pre-line">
            {stripCoordinateFromReportText(finding.issue)}
          </p>
          {/* UX principle: always-visible pill + description */}
          {finding.principle && finding.principle.trim() && (() => {
            const tag = finding.principle.trim();
            const description = getPrincipleDescription(tag);
            return (
              <div className="mb-3 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary/90 bg-primary/10 border border-primary/20 rounded-md px-2.5 py-1.5 break-words">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden />
                  <span>{tag}</span>
                </span>
                {description != null && (
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed border-l-2 border-primary/30 pl-2">
                    {description}
                  </p>
                )}
              </div>
            );
          })()}
          {/* Why it matters */}
          <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
            <span className="font-medium text-amber-400">Why it matters:</span>{" "}
            {stripCoordinateFromReportText(finding.why_it_matters)}
          </p>

          {/* Suggestion box: foreground text for accessibility; primary icon + border for brand */}
          <div className="flex items-start gap-2.5 bg-primary/10 rounded-lg p-3 border border-primary/20">
            <Lightbulb className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden />
            <p className="text-sm text-foreground/85 leading-relaxed">
              {stripCoordinateFromReportText(finding.suggestion)}
            </p>
          </div>
        </div>
      </div>
      {/* T-077 deferred: grid-overlay-based highlight for non-Gemini. */}
      </div>
      {/* Per-issue reply: auto-saves on stance change and reason blur */}
      <IssueReplyBlock
        displayStance={
          feedbackDraft[issueId]?.stance ?? issueFeedbackByKey.get(issueId)?.stance ?? null
        }
        displayReason={
          feedbackDraft[issueId]?.reason ?? issueFeedbackByKey.get(issueId)?.reason ?? ""
        }
        onStanceChange={(stance, currentReason) => {
          setFeedbackDraft((prev) => ({
            ...prev,
            [issueId]: { ...prev[issueId], stance, reason: currentReason ?? prev[issueId]?.reason ?? null },
          }));
          upsertIssueFeedback.mutate({
            auditId: auditId,
            engineId: engineId,
            issueIndex: idx,
            stance,
            reason: currentReason ?? undefined,
          });
        }}
        onReasonChange={(reason) =>
          setFeedbackDraft((prev) => ({
            ...prev,
            [issueId]: {
              ...prev[issueId],
              stance: prev[issueId]?.stance ?? null,
              reason: reason || null,
            },
          }))
        }
        onReasonBlur={(trimmedReason) => {
          const stance =
            feedbackDraft[issueId]?.stance ?? issueFeedbackByKey.get(issueId)?.stance ?? null;
          if (stance) {
            upsertIssueFeedback.mutate({
              auditId: auditId,
              engineId: engineId,
              issueIndex: idx,
              stance,
              reason: trimmedReason ?? undefined,
            });
          }
        }}
        t={t}
      />
    </div>
  );
}
