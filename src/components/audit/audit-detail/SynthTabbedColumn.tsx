import type { Dispatch, ReactNode, SetStateAction } from "react";
import { Info } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import SynthUserSection from "@/components/audit/SynthUserSection";
import type { AiReport } from "@/types/audit";
import type { AuditDetailTab } from "./types";
import SynthPendingCard from "./SynthPendingCard";

interface SynthTabbedColumnProps {
  aiReport: AiReport;
  isSynthPending?: boolean;
  activeTab: AuditDetailTab;
  setActiveTab: Dispatch<SetStateAction<AuditDetailTab>>;
  analysisContent: ReactNode;
  feedbackCard: ReactNode;
}

/** Right column for flow and single-screen layouts: optional UX | Synth tab bar, analysis, synth results, feedback. */
export default function SynthTabbedColumn({ aiReport, isSynthPending, activeTab, setActiveTab, analysisContent, feedbackCard }: SynthTabbedColumnProps) {
  const { t } = useLanguage();

  return (
    <div className="lg:col-span-3 space-y-6" data-tour="feedback-sidebar">
      {/* Tab bar — shown when synth results are available or pending */}
      {(aiReport.synth_users || isSynthPending) && (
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
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented tab-bar pill with relative pending badge (flex-1 px-4 py-1.5, active bg-background shadow-sm); Button variants have no segmented-tab style and h-10 would overflow the p-1 track */}
          <button
            onClick={() => setActiveTab("synth")}
            className={cn(
              "flex-1 px-4 py-1.5 rounded-md text-sm font-medium transition-colors text-center relative",
              activeTab === "synth"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Synth User Research
            {isSynthPending && !aiReport.synth_users && (
              <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            )}
          </button>
        </div>
      )}
      {aiReport.synth_inherited && activeTab === "synth" && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-1 border border-border/50 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" />
          {t("synthInheritedChip")}
        </div>
      )}
      {((!aiReport.synth_users && !isSynthPending) || activeTab === "ux") && analysisContent}
      {isSynthPending && !aiReport.synth_users && activeTab === "synth" && (
        <SynthPendingCard />
      )}
      {aiReport.synth_users && activeTab === "synth" && (
        <SynthUserSection synthUsers={aiReport.synth_users} />
      )}
      {((!aiReport.synth_users && !isSynthPending) || activeTab === "ux") && feedbackCard}
    </div>
  );
}
