import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { TOTAL_STEPS } from "./constants";
import type { useNewProjectSubmit } from "./use-new-project-submit";

interface ManualFooterProps {
  step: number;
  onOpenChange: (open: boolean) => void;
  handleBack: () => void;
  handleNext: () => void;
  canContinue: () => boolean;
  handleSubmit: () => void;
  contextExtracting: boolean;
  createProject: ReturnType<typeof useNewProjectSubmit>["createProject"];
}

/** Manual flow footer: cancel/back, skip-and-create, continue/create. */
const ManualFooter = ({
  step,
  onOpenChange,
  handleBack,
  handleNext,
  canContinue,
  handleSubmit,
  contextExtracting,
  createProject,
}: ManualFooterProps) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-shrink-0 justify-between mt-6 pt-5 border-t border-border">
      <Button
        variant="ghost"
        onClick={step === 1 ? () => onOpenChange(false) : handleBack}
        className="text-muted-foreground"
      >
        {step === 1 ? t("cancel") : t("back")}
      </Button>

      <div className="flex gap-2">
        {step === 3 && (
          <Button
            variant="ghost"
            onClick={handleSubmit}
            disabled={createProject.isPending || contextExtracting}
            className="text-muted-foreground text-sm"
          >
            {t("skipDetailsCreate")}
          </Button>
        )}
        {step < TOTAL_STEPS ? (
          <Button
            onClick={handleNext}
            disabled={!canContinue() || contextExtracting}
            className="bg-primary hover:bg-primary/90"
          >
            {t("continue")}
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={createProject.isPending || contextExtracting}
            className="bg-primary hover:bg-primary/90 glow-purple"
            aria-busy={createProject.isPending}
            title={contextExtracting ? t("extractingText") : undefined}
          >
            {createProject.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              t("createProject")
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default ManualFooter;
