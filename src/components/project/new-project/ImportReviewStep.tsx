import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Info } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import PersonaManager, { type Persona } from "@/components/project/PersonaManager";
import DestinationPicker from "./DestinationPicker";
import type { Destination, Organization, NewProjectFormData, HandleFormChange } from "./constants";
import type { useNewProjectSubmit } from "./use-new-project-submit";

interface ImportReviewStepProps {
  org: Organization;
  destination: Destination;
  setDestination: (destination: Destination) => void;
  showDestPicker: boolean;
  setShowDestPicker: (show: boolean) => void;
  importScope: "whole" | "section";
  setImportScope: (scope: "whole" | "section") => void;
  formData: NewProjectFormData;
  handleChange: HandleFormChange;
  personas: Persona[];
  setPersonas: (personas: Persona[]) => void;
  createProject: ReturnType<typeof useNewProjectSubmit>["createProject"];
}

/** Import step 2: review and edit the extracted context. */
const ImportReviewStep = ({
  org, destination, setDestination, showDestPicker, setShowDestPicker,
  importScope,
  setImportScope,
  formData,
  handleChange,
  personas,
  setPersonas,
  createProject,
}: ImportReviewStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-5">
      {/* Destination banner */}
      <DestinationPicker
        org={org}
        destination={destination}
        setDestination={setDestination}
        showDestPicker={showDestPicker}
        setShowDestPicker={setShowDestPicker}
      />

      <Alert className="bg-primary/10 border-primary/30 text-foreground">
        <Info className="h-4 w-4 text-primary" />
        <AlertDescription className="text-foreground text-sm">
          {t("importReviewDesc")}
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface-1/50 p-3">
        <div>
          <Label htmlFor="import-scope-switch" className="text-sm font-medium cursor-pointer">
            {t("importScopeSwitchLabel")}
          </Label>
          <p className="text-xs text-muted-foreground mt-0.5">{t("importScopeSwitchHint")}</p>
        </div>
        <Switch
          id="import-scope-switch"
          checked={importScope === "section"}
          onCheckedChange={(checked) => setImportScope(checked ? "section" : "whole")}
        />
      </div>

      {importScope === "whole" ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="import-name" className="text-sm font-medium">
              {t("whatsYourProjectCalled")}
            </Label>
            <Input
              id="import-name"
              placeholder={t("projectNamePlaceholder")}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="bg-surface-1 border-border"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.name.length}/100</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="import-mission" className="text-sm font-medium">
              {t("whatsProductMission")}
            </Label>
            <Textarea
              id="import-mission"
              placeholder={t("missionPlaceholder")}
              value={formData.mission}
              onChange={(e) => handleChange("mission", e.target.value)}
              className="bg-surface-1 border-border min-h-24 resize-none"
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.mission.length}/500</p>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="import-section-name" className="text-sm font-medium">
              {t("whatsSectionCalled")}
            </Label>
            <Input
              id="import-section-name"
              placeholder={t("sectionNamePlaceholder")}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="bg-surface-1 border-border"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.name.length}/100</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="import-product-name" className="text-sm font-medium">
              {t("productName")}
            </Label>
            <Input
              id="import-product-name"
              placeholder={t("projectNamePlaceholder")}
              value={formData.productName}
              onChange={(e) => handleChange("productName", e.target.value)}
              className="bg-surface-1 border-border"
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.productName.length}/100</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="import-global-mission" className="text-sm font-medium">
              {t("globalMissionLabel")}
            </Label>
            <p className="text-xs text-muted-foreground">{t("globalMissionHint")}</p>
            <Textarea
              id="import-global-mission"
              placeholder={t("missionPlaceholder")}
              value={formData.globalMission}
              onChange={(e) => handleChange("globalMission", e.target.value)}
              className="bg-surface-1 border-border min-h-20 resize-none"
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.globalMission.length}/500</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="import-mission" className="text-sm font-medium">
              {t("whatsSectionMission")}
            </Label>
            <Textarea
              id="import-mission"
              placeholder={t("missionPlaceholderSection")}
              value={formData.mission}
              onChange={(e) => handleChange("mission", e.target.value)}
              className="bg-surface-1 border-border min-h-24 resize-none"
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.mission.length}/500</p>
          </div>
        </>
      )}

      <PersonaManager
        personas={personas}
        onChange={setPersonas}
        disabled={createProject.isPending}
      />

      <div className="space-y-2">
        <Label htmlFor="import-constraints" className="text-sm font-medium">
          {t("constraints")} <span className="text-muted-foreground">({t("optional")})</span>
        </Label>
        <Textarea
          id="import-constraints"
          placeholder={t("constraintsPlaceholder")}
          value={formData.constraints}
          onChange={(e) => handleChange("constraints", e.target.value)}
          className="bg-surface-1 border-border min-h-16 resize-none"
          maxLength={200}
        />
        <p className="text-xs text-muted-foreground text-right mt-1">{formData.constraints.length}/200</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="import-language" className="text-sm font-medium">
          {t("reportLanguage")}
        </Label>
        <Select
          value={formData.language}
          onValueChange={(value) => handleChange("language", value)}
        >
          <SelectTrigger className="bg-surface-1 border-border">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            <SelectItem value="system">{t("languageSystem")}</SelectItem>
            <SelectItem value="English">English</SelectItem>
            <SelectItem value="Italian">Italian</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default ImportReviewStep;
