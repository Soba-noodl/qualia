import { Star, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { useUpdateAuditFeedback } from "@/hooks/use-audits";

interface FeedbackCardProps {
  auditId: string;
  feedbackRating: number | null;
  setFeedbackRating: (v: number | null) => void;
  feedbackComment: string;
  setFeedbackComment: (v: string) => void;
  feedbackSubmitted: boolean;
  setFeedbackSubmitted: (v: boolean) => void;
  updateFeedback: ReturnType<typeof useUpdateAuditFeedback>;
}

export default function FeedbackCard({
  auditId,
  feedbackRating,
  setFeedbackRating,
  feedbackComment,
  setFeedbackComment,
  feedbackSubmitted,
  setFeedbackSubmitted,
  updateFeedback,
}: FeedbackCardProps) {
  const { t } = useLanguage();

  const handleSubmit = () => {
    if (feedbackRating === null) return;
    updateFeedback.mutate(
      { auditId, feedback_rating: feedbackRating, feedback_comment: feedbackComment || undefined },
      { onSuccess: () => setFeedbackSubmitted(true) }
    );
  };

  if (feedbackSubmitted) {
    return (
      <div className="glass rounded-xl p-5 border border-border space-y-4">
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Star className="h-4 w-4 text-primary fill-primary" />
          {t("feedbackThanks")}
        </p>
        {feedbackRating !== null && (
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-muted-foreground">{t("feedbackRating")}:</span>
            <div className="flex gap-0.5" aria-label={`${feedbackRating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={cn("h-4 w-4", feedbackRating >= star ? "fill-primary text-primary" : "text-muted-foreground/40")}
                />
              ))}
            </div>
            <span className="text-muted-foreground">({feedbackRating}/5)</span>
          </div>
        )}
        {feedbackComment.trim() ? (
          <div className="rounded-lg bg-muted/50 border border-border px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground mb-1">{t("feedbackCommentLabel")}</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{feedbackComment}</p>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="glass rounded-xl p-5 border border-border" data-tour="feedback-card">
      <p className="text-sm font-medium mb-3">{t("feedbackQuestion")}</p>
      <div className="flex gap-1 mb-3">
        {[1, 2, 3, 4, 5].map((star) => (
          // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: star rating button with conditional fill class on icon (feedbackRating >= star); bespoke per-star active styling necessary
          <button
            key={star}
            type="button"
            onClick={() => setFeedbackRating(star)}
            className={cn(
              "p-2 rounded-lg transition-colors",
              feedbackRating === star
                ? "bg-primary/20 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            aria-label={t("feedbackRating") + " " + star}
          >
            <Star className={cn("h-5 w-5", feedbackRating !== null && feedbackRating >= star && "fill-primary text-primary")} />
          </button>
        ))}
      </div>
      {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-004: feedback comment box uses rounded-lg, min-h-[72px], resize-none and focus:ring-primary/50; <Textarea> base adds flex min-h-[80px] rounded-md ring-offset styles that would change its look */}
      <textarea
        aria-label={t("feedbackCommentPlaceholder")}
        className="w-full min-h-[72px] px-3 py-2 rounded-lg bg-background border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
        placeholder={t("feedbackCommentPlaceholder")}
        value={feedbackComment}
        onChange={(e) => setFeedbackComment(e.target.value)}
        maxLength={500}
      />
      <Button
        size="sm"
        className="mt-3"
        onClick={handleSubmit}
        disabled={feedbackRating === null || updateFeedback.isPending}
      >
        <Send className="h-4 w-4 mr-2" />
        {updateFeedback.isPending ? t("sending") : t("sendFeedback")}
      </Button>
    </div>
  );
}
