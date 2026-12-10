import type { Dispatch, SetStateAction } from "react";
import { ChevronDown, ChevronUp, RefreshCw, TrendingUp, TrendingDown, Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { stripCoordinateFromReportText } from "@/lib/strip-report-coordinate-text";
import type { useAuditIssueFeedback } from "@/hooks/use-audits";
import type { AuditDetailProps } from "@/components/audit/AuditDetail";
import type { useReauditExplanation } from "./use-reaudit-explanation";

interface ReauditSectionProps {
  audit: AuditDetailProps["audit"];
  previousAudit: AuditDetailProps["previousAudit"];
  latestReaudit: AuditDetailProps["latestReaudit"];
  onOpenAuditId: AuditDetailProps["onOpenAuditId"];
  reAuditDelta: ReturnType<typeof useReauditExplanation>["reAuditDelta"];
  isFeedbackOnlyReaudit: boolean;
  reAuditExplanation: string | null;
  reAuditExplanationLoading: boolean;
  previousFeedbackList: NonNullable<ReturnType<typeof useAuditIssueFeedback>["data"]>;
  previousFeedbackExpanded: boolean;
  setPreviousFeedbackExpanded: Dispatch<SetStateAction<boolean>>;
}

/** Re-audit blocks: previous feedback (collapsible), latest re-audit link, feedback response / score delta. */
export default function ReauditSection({
  audit,
  previousAudit,
  latestReaudit,
  onOpenAuditId,
  reAuditDelta,
  isFeedbackOnlyReaudit,
  reAuditExplanation,
  reAuditExplanationLoading,
  previousFeedbackList,
  previousFeedbackExpanded,
  setPreviousFeedbackExpanded,
}: ReauditSectionProps) {
  const { t } = useLanguage();

  const previousReportEngines = (previousAudit as { ai_report?: { engines?: Record<string, Array<{ issue?: string }>> } } | null)?.ai_report?.engines;

  const getStanceLabel = (stance: string) => {
    switch (stance) {
      case "agree": return t("issueFeedbackStanceAgree");
      case "disagree": return t("issueFeedbackStanceDisagree");
      case "already_fixed": return t("issueFeedbackStanceAlreadyFixed");
      case "not_relevant": return t("issueFeedbackStanceNotRelevant");
      default: return stance;
    }
  };

  return (
    <>
      {/* Your previous feedback (re-audit only): collapsible */}
      {reAuditDelta && previousFeedbackList.length > 0 && (
        <div className="glass rounded-xl border border-border overflow-hidden">
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width px-4 py-3 collapsible section header with text+chevron nested label+count children; Button primitive (h-10 rounded-md) would conflict */}
          <button
            type="button"
            onClick={() => setPreviousFeedbackExpanded((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-1/50 transition-colors"
          >
            <span className="text-sm font-medium text-foreground">{t("previousFeedbackTitle")}</span>
            <span className="text-xs text-muted-foreground shrink-0 min-w-0 truncate">
              {previousFeedbackList.length === 1
                ? t("previousFeedbackSummaryOne")
                : t("previousFeedbackSummary").replace("{count}", String(previousFeedbackList.length))}
            </span>
            <span className="text-xs text-primary font-medium shrink-0 flex items-center gap-1">
              {previousFeedbackExpanded ? t("previousFeedbackHide") : t("previousFeedbackShow")}
              {previousFeedbackExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </button>
          {previousFeedbackExpanded && (
            <div className="px-4 pb-4 pt-0 space-y-2 border-t border-border/50">
              {previousFeedbackList.map((row) => {
                const finding = previousReportEngines?.[row.engine_id]?.[row.issue_index];
                const rawIssue = finding?.issue ? stripCoordinateFromReportText(finding.issue) : "";
                return (
                  <div
                    key={`${row.engine_id}-${row.issue_index}`}
                    className="text-xs rounded-md bg-muted/40 border border-border/50 px-3 py-2 space-y-0.5"
                  >
                    {rawIssue && <p className="text-muted-foreground whitespace-pre-wrap break-words">{rawIssue}</p>}
                    <p className="font-medium text-foreground">
                      {getStanceLabel(row.stance)}
                      {row.reason?.trim() && (
                        <span className="font-normal text-muted-foreground"> — {row.reason.trim()}</span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Parent audit: link to its latest re-audit */}
      {latestReaudit && onOpenAuditId && !audit.follow_up_audit_id && (
        <div className="glass rounded-xl p-4 border border-border">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-primary shrink-0" />
            <p className="text-sm font-medium text-foreground flex-1 min-w-0">{t("reAuditLabel")}</p>
            {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: inline text link in the re-audit banner row (text-xs text-primary underline-offset-2 hover:underline, no box); Button variant=link adds h-10 px-4 py-2 text-sm and would grow the row */}
            <button
              type="button"
              onClick={() => onOpenAuditId(latestReaudit.id)}
              className="text-xs text-primary font-medium underline-offset-2 hover:underline shrink-0"
            >
              {t("viewLatestReaudit")}
            </button>
          </div>
        </div>
      )}

      {/* Re-audit: feedback-only → AI response to feedback; after mockup changes → score delta + explanation */}
      {isFeedbackOnlyReaudit && (
        <div className="glass rounded-xl p-4 border border-border space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <RefreshCw className="h-5 w-5 text-primary shrink-0" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <p className="text-sm font-medium text-foreground">{t("reauditResponseToFeedbackTitle")}</p>
              {reAuditDelta && reAuditDelta.delta !== null && (
                <span className="text-sm text-muted-foreground">
                  · {t("reAuditPrevious")}: {reAuditDelta.prevScore} → {t("reAuditNow")}: {reAuditDelta.currScore}
                  {" "}
                  <span className={reAuditDelta.delta >= 0 ? "text-green-400 font-semibold" : "text-red-400 font-semibold"}>
                    ({reAuditDelta.delta > 0 ? "+" : ""}{reAuditDelta.delta})
                  </span>
                </span>
              )}
            </div>
            {previousAudit && onOpenAuditId && (
              // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: inline text link pushed right with ml-auto (text-xs text-primary hover:underline, no box); Button variant=link adds h-10 px-4 py-2 text-sm and would grow the delta row
              <button
                type="button"
                onClick={() => onOpenAuditId(previousAudit.id)}
                className="text-xs text-primary font-medium underline-offset-2 hover:underline ml-auto shrink-0"
              >
                {t("viewPreviousAudit")}
              </button>
            )}
          </div>
          <div className="pl-8">
            {reAuditExplanationLoading ? (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t("reauditResponseToFeedbackLoading")}
              </p>
            ) : reAuditExplanation ? (
              <p className="text-sm text-muted-foreground leading-relaxed">
                {reAuditExplanation}
              </p>
            ) : null}
          </div>
        </div>
      )}
      {reAuditDelta && !isFeedbackOnlyReaudit && (
        <div className="glass rounded-xl p-4 border border-border space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {reAuditDelta.delta !== null ? (
              <>
                {reAuditDelta.delta >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-green-400 shrink-0" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-red-400 shrink-0" />
                )}
                <p className="text-sm text-muted-foreground min-w-0">
                  <span className="font-medium text-foreground">{t("reAuditLabel")}</span>
                  {" · "}
                  {t("reAuditPrevious")}: {reAuditDelta.prevScore} → {t("reAuditNow")}: {reAuditDelta.currScore}
                  {" "}
                  <span className={reAuditDelta.delta >= 0 ? "text-green-400 font-semibold" : "text-red-400 font-semibold"}>
                    ({reAuditDelta.delta > 0 ? "+" : ""}{reAuditDelta.delta})
                  </span>
                </p>
              </>
            ) : (
              <>
                <RefreshCw className="h-5 w-5 text-primary shrink-0" />
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{t("reAuditLabel")}</span>
                </p>
              </>
            )}
            {previousAudit && onOpenAuditId && (
              // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: inline text link pushed right with ml-auto (text-xs text-primary hover:underline, no box); Button variant=link adds h-10 px-4 py-2 text-sm and would grow the feedback row
              <button
                type="button"
                onClick={() => onOpenAuditId(previousAudit.id)}
                className="text-xs text-primary font-medium underline-offset-2 hover:underline ml-auto shrink-0"
              >
                {t("viewPreviousAudit")}
              </button>
            )}
          </div>
          {reAuditDelta.delta !== null && (
            <div className="pl-8">
              {reAuditExplanationLoading ? (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t("reAuditExplanationLoading")}
                </p>
              ) : reAuditExplanation ? (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {reAuditExplanation}
                </p>
              ) : null}
            </div>
          )}
        </div>
      )}
    </>
  );
}
