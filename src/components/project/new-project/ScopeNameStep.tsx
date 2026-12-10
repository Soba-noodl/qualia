import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, CloudDownload, LayoutGrid, Box } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Persona } from "@/components/project/PersonaManager";
import type { SetupMode } from "@/components/project-setup/SetupForkScreen";
import { FEATURE_DRIVE_NOTION_IMPORT } from "@/lib/feature-flags";
import DestinationPicker from "./DestinationPicker";
import type {
  Destination,
  Organization,
  NewProjectFormData,
  HandleFormChange,
  ProjectScope,
  ProductSource,
} from "./constants";
import type { NewProjectForm } from "./use-new-project-form";

interface ScopeNameStepProps {
  org: Organization;
  destination: Destination;
  setDestination: (destination: Destination) => void;
  showDestPicker: boolean;
  setShowDestPicker: (show: boolean) => void;
  setSetupMode: (mode: SetupMode) => void;
  projectScope: ProjectScope | null;
  setProjectScope: (scope: ProjectScope) => void;
  formData: NewProjectFormData;
  handleChange: HandleFormChange;
  productSource: ProductSource;
  setProductSource: (source: ProductSource) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  isLoadingTemplate: boolean;
  setIsLoadingTemplate: (loading: boolean) => void;
  productOptions: NewProjectForm["productOptions"];
  getTemplateForProduct: NewProjectForm["getTemplateForProduct"];
  setPersonas: (personas: Persona[]) => void;
}

/** Manual step 1: destination, scope (whole product / section) and name. */
const ScopeNameStep = ({
  org, destination, setDestination, showDestPicker, setShowDestPicker,
  setSetupMode,
  projectScope,
  setProjectScope,
  formData,
  handleChange,
  productSource,
  setProductSource,
  selectedProductId,
  setSelectedProductId,
  isLoadingTemplate,
  setIsLoadingTemplate,
  productOptions,
  getTemplateForProduct,
  setPersonas,
}: ScopeNameStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      {/* Destination banner */}
      <DestinationPicker
        org={org}
        destination={destination}
        setDestination={setDestination}
        showDestPicker={showDestPicker}
        setShowDestPicker={setShowDestPicker}
      />

      <div className="space-y-3">
        <p className="text-base font-medium text-foreground">{t("scopeStepTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("contextEditableLater")}</p>

        {FEATURE_DRIVE_NOTION_IMPORT && (
          // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: dashed-border primary/5 import link chip (text-xs, icon + label); no Button variant has a dashed border
          <button
            type="button"
            onClick={() => setSetupMode("import")}
            className="inline-flex items-center gap-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-colors"
          >
            <CloudDownload className="h-3.5 w-3.5" />
            <span>{t("importContextLink")}</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-4 pt-1">
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: scope selector tile rounded-lg border-2 p-4 with icon+title+desc; Button primitive (h-10 rounded-md) would conflict with tile layout */}
          <button
            type="button"
            onClick={() => setProjectScope("whole")}
            className={`flex items-center gap-3 rounded-lg border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              projectScope === "whole" ? "border-primary bg-primary/10" : "border-border bg-surface-1 hover:border-primary/50"
            }`}
          >
            <Box className="h-4 w-4 shrink-0 text-primary" />
            <div>
              <span className="text-sm font-medium text-foreground">{t("scopeWholeProduct")}</span>
              <p className="text-xs text-muted-foreground mt-0.5">{t("scopeWholeProductDesc")}</p>
            </div>
          </button>
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: scope selector tile rounded-lg border-2 p-4 with icon+title+desc; Button primitive (h-10 rounded-md) would conflict with tile layout */}
          <button
            type="button"
            onClick={() => setProjectScope("section")}
            className={`flex items-center gap-3 rounded-lg border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              projectScope === "section" ? "border-primary bg-primary/10" : "border-border bg-surface-1 hover:border-primary/50"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0 text-primary" />
            <div>
              <span className="text-sm font-medium text-foreground">{t("scopeSection")}</span>
              <p className="text-xs text-muted-foreground mt-0.5">{t("scopeSectionDesc")}</p>
            </div>
          </button>
        </div>
        {!projectScope && (
          <p className="text-xs text-muted-foreground text-center pt-1">
            {t("selectScopeHint")}
          </p>
        )}
      </div>

      {projectScope && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-200 pt-1">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium">
              {projectScope === "section" ? t("whatsSectionCalled") : t("whatsYourProjectCalled")}
            </Label>
            <p className="text-sm text-muted-foreground">
              {projectScope === "section" ? t("giveSectionName") : t("giveProjectName")}
            </p>
            <Input
              id="name"
              placeholder={projectScope === "section" ? t("sectionNamePlaceholder") : t("projectNamePlaceholder")}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="bg-surface-1 border-border"
              autoFocus
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{formData.name.length}/100</p>
          </div>
          {projectScope === "section" && (
            <div className="space-y-3 pt-1">
              <Label className="text-sm font-medium">{t("productName")}</Label>
              <div className="flex gap-3">
                {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented choice chip rounded-lg border-2 with primary/10 selected state; Button has no selected-state chip variant */}
                <button
                  type="button"
                  onClick={() => { setProductSource("new"); setSelectedProductId(null); handleChange("productName", ""); }}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all border-2 ${
                    productSource === "new" ? "border-primary bg-primary/10" : "border-border bg-surface-1 hover:border-primary/50"
                  }`}
                >
                  {t("productSourceNew")}
                </button>
                {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: segmented choice chip rounded-lg border-2 with primary/10 selected state; Button has no selected-state chip variant */}
                <button
                  type="button"
                  onClick={() => setProductSource("existing")}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all border-2 ${
                    productSource === "existing" ? "border-primary bg-primary/10" : "border-border bg-surface-1 hover:border-primary/50"
                  }`}
                >
                  {t("productSourceExisting")}
                </button>
              </div>
              {productSource === "new" && (
                <>
                  <Input
                    id="product-name"
                    placeholder={t("projectNamePlaceholder")}
                    value={formData.productName}
                    onChange={(e) => handleChange("productName", e.target.value)}
                    className="bg-surface-1 border-border"
                    maxLength={100}
                  />
                  <p className="text-xs text-muted-foreground mt-1">{t("productNameSectionHint")}</p>
                </>
              )}
              {productSource === "existing" && (
                <div>
                  <Select
                    value={selectedProductId ?? ""}
                    onValueChange={async (projectId) => {
                      if (!projectId) return;
                      const option = productOptions.find((o) => o.projectId === projectId);
                      if (option) {
                        setSelectedProductId(projectId);
                        handleChange("productName", option.name);
                        setIsLoadingTemplate(true);
                        try {
                          const template = await getTemplateForProduct(projectId);
                          if (template) {
                            handleChange("globalMission", template.globalMission);
                            handleChange("constraints", template.constraints);
                            setPersonas(template.personas.length > 0 ? template.personas : [{ name: t("presetAverageUserName"), description: t("presetAverageUserDescription") }]);
                          }
                        } finally {
                          setIsLoadingTemplate(false);
                        }
                      }
                    }}
                    disabled={productOptions.length === 0}
                  >
                    <SelectTrigger className="bg-surface-1 border-border">
                      <SelectValue placeholder={t("chooseExistingProduct")} />
                    </SelectTrigger>
                    <SelectContent>
                      {productOptions.map((o) => (
                        <SelectItem key={o.projectId} value={o.projectId}>{o.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isLoadingTemplate && (
                    <p role="status" aria-live="polite" aria-busy="true" className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />{t("loadingTemplate")}
                    </p>
                  )}
                  {productOptions.length === 0 && (
                    <p className="text-xs text-muted-foreground mt-2">{t("noExistingProducts")}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScopeNameStep;
