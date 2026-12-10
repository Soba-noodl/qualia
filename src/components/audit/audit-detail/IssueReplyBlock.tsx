import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { FEEDBACK_SAVED_TOAST_MS } from "./constants";
import type { IssueFeedbackStanceType } from "./types";

export default function IssueReplyBlock({
  displayStance,
  displayReason,
  onStanceChange,
  onReasonChange,
  onReasonBlur,
  t,
}: {
  displayStance: IssueFeedbackStanceType | null;
  displayReason: string;
  onStanceChange: (stance: IssueFeedbackStanceType | null, currentReason: string | null) => void;
  onReasonChange: (reason: string) => void;
  onReasonBlur: (trimmedReason: string | null) => void;
  t: (key: string) => string;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (!showSaved) return undefined;
    const id = window.setTimeout(() => setShowSaved(false), FEEDBACK_SAVED_TOAST_MS);
    return () => clearTimeout(id);
  }, [showSaved]);

  const handleStance = (stance: IssueFeedbackStanceType) => {
    const next = displayStance === stance ? null : stance;
    const reason = displayReason.trim() || null;
    onStanceChange(next, reason);
  };

  const hasContent = displayReason.trim().length > 0;

  const handleReasonBlur = () => {
    const trimmed = displayReason.trim() || null;
    onReasonBlur(trimmed);
    if (trimmed) setShowSaved(true);
    setIsFocused(false);
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- propagation fence: the onClick/onMouseDown handlers only stopPropagation to prevent the parent issue card from closing while interacting with feedback inputs; not a real interactive surface
    <div
      className="relative z-10 mt-3 pt-3 border-t border-border/40 space-y-2"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
    >
      <p className="text-xs font-medium text-muted-foreground">{t("issueFeedbackYourResponse")}</p>
      <div className="flex flex-wrap gap-1.5">
        {(["agree", "disagree", "already_fixed", "not_relevant"] as const).map((stance) => (
          // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: feedback stance button with per-stance conditional bg-primary/20 border and text color; Button variant ergonomics don't map cleanly to the 4-stance inline chip row
          <button
            key={stance}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStance(stance);
            }}
            className={cn(
              "text-xs px-2.5 py-1.5 rounded-md border transition-colors",
              displayStance === stance
                ? "bg-primary/20 border-primary/50 text-primary"
                : "bg-surface-1 border-border text-muted-foreground hover:text-foreground hover:border-border/80"
            )}
          >
            {t(stance === "agree" ? "issueFeedbackStanceAgree" : stance === "disagree" ? "issueFeedbackStanceDisagree" : stance === "already_fixed" ? "issueFeedbackStanceAlreadyFixed" : "issueFeedbackStanceNotRelevant")}
          </button>
        ))}
      </div>
      <div className="space-y-1">
        {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-004: reply box with state-driven border/bg (focused/has-content) at text-xs px-2.5 min-h-[60px]; <Textarea> base text-sm px-3 min-h-[80px] and focus-visible ring would override the compact per-state styling */}
        <textarea
          aria-label={t("issueFeedbackYourResponse")}
          className={cn(
            "w-full min-h-[60px] px-2.5 py-2 rounded-md border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 resize-none transition-colors",
            isFocused && "border-primary/50 bg-primary/10 focus:ring-primary/50",
            hasContent && !isFocused && "border-primary/20 bg-primary/5",
            !hasContent && !isFocused && "bg-background border-border focus:ring-primary/50"
          )}
          placeholder={t("issueFeedbackReasonPlaceholder")}
          value={displayReason}
          onChange={(e) => onReasonChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={handleReasonBlur}
          maxLength={300}
        />
        {showSaved && (
          <p className="text-[10px] text-primary font-medium animate-in fade-in">
            {t("issueFeedbackReasonSaved")}
          </p>
        )}
      </div>
    </div>
  );
}
