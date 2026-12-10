import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import type { NewProjectFormData, HandleFormChange, ProjectScope } from "./constants";

interface MissionStepProps {
  projectScope: ProjectScope | null;
  formData: NewProjectFormData;
  handleChange: HandleFormChange;
}

/** Manual step 2: mission (plus global product mission for sections). */
const MissionStep = ({ projectScope, formData, handleChange }: MissionStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      {projectScope === "section" && (
        <div className="space-y-2">
          <Label htmlFor="global-mission" className="text-sm font-medium">
            {t("globalMissionLabel")}
          </Label>
          <p className="text-sm text-muted-foreground">{t("globalMissionHint")}</p>
          <Textarea
            id="global-mission"
            placeholder={t("missionPlaceholder")}
            value={formData.globalMission}
            onChange={(e) => handleChange("globalMission", e.target.value)}
            className="bg-surface-1 border-border min-h-24 resize-none"
            autoFocus
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground text-right mt-1">{formData.globalMission.length}/500</p>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="mission" className="text-sm font-medium">
          {projectScope === "section" ? t("whatsSectionMission") : t("whatsProductMission")}
        </Label>
        <p className="text-sm text-muted-foreground">
          {projectScope === "section" ? t("describeWhySection") : t("describeWhy")}
        </p>
        <Textarea
          id="mission"
          placeholder={projectScope === "section" ? t("missionPlaceholderSection") : t("missionPlaceholder")}
          value={formData.mission}
          onChange={(e) => handleChange("mission", e.target.value)}
          className="bg-surface-1 border-border min-h-32 resize-none"
          autoFocus={projectScope !== "section"}
          maxLength={500}
        />
        <p className="text-xs text-muted-foreground text-right mt-1">{formData.mission.length}/500</p>
      </div>
    </div>
  );
};

export default MissionStep;
