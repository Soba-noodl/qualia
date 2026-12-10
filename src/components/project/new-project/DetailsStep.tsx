import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertTriangle, Languages, Paperclip } from "lucide-react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { useLanguage } from "@/contexts/LanguageContext";
import ContextFileUpload, { type ContextFileEntry } from "@/components/context-documents/ContextFileUpload";
import { DocumentLinkInput, type LinkEntry } from "@/components/context-documents/DocumentLinkInput";
import { FEATURE_DRIVE_NOTION_IMPORT } from "@/lib/feature-flags";
import type { NewProjectForm } from "./use-new-project-form";
import type { useNewProjectSubmit } from "./use-new-project-submit";
import {
  ACCESSIBILITY_OPTIONS,
  PLATFORM_OPTIONS,
  DESIGN_SYSTEM_OPTIONS,
  type NewProjectFormData,
  type HandleFormChange,
  type ProjectScope,
} from "./constants";

type Submit = ReturnType<typeof useNewProjectSubmit>;

interface DetailsStepProps {
  projectScope: ProjectScope | null;
  formData: NewProjectFormData;
  handleChange: HandleFormChange;
  selectedCompliance: string;
  setSelectedCompliance: (value: string) => void;
  selectedPlatforms: string[];
  togglePlatform: (platform: string) => void;
  selectedDesignSystem: string;
  setSelectedDesignSystem: (value: string) => void;
  contextFiles: ContextFileEntry[];
  setContextFiles: (files: ContextFileEntry[]) => void;
  setContextExtracting: (extracting: boolean) => void;
  pendingLinkDocs: NewProjectForm["pendingLinkDocs"];
  setPendingLinkDocs: NewProjectForm["setPendingLinkDocs"];
  handleManualLinkFetch: (links: LinkEntry[]) => void;
  fetchDocuments: Submit["fetchDocuments"];
  createProject: Submit["createProject"];
}

/** Manual step 4: optional details (constraints, context documents, report language). */
const DetailsStep = ({
  projectScope,
  formData,
  handleChange,
  selectedCompliance,
  setSelectedCompliance,
  selectedPlatforms,
  togglePlatform,
  selectedDesignSystem,
  setSelectedDesignSystem,
  contextFiles,
  setContextFiles,
  setContextExtracting,
  pendingLinkDocs,
  setPendingLinkDocs,
  handleManualLinkFetch,
  fetchDocuments,
  createProject,
}: DetailsStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground italic">{t("detailsStepHint")}</p>

      <Accordion type="multiple" className="w-full">
        {/* Constraints */}
        <AccordionItem value="constraints" className="border-border">
          <AccordionTrigger className="text-sm font-medium hover:no-underline py-3">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              {t("anyConstraints")}
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t("accessibilityStandard")}</Label>
                <Select value={selectedCompliance} onValueChange={setSelectedCompliance}>
                  <SelectTrigger className="bg-surface-1 border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {ACCESSIBILITY_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{t(opt.labelKey)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t("targetDevice")}</Label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map(opt => (
                    // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: rounded-full platform toggle chip with primary-filled selected state; Button has no pill/selected variant
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => togglePlatform(opt.value)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                        selectedPlatforms.includes(opt.value)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-surface-1 text-muted-foreground border-border hover:border-primary/50"
                      }`}
                    >
                      {t(opt.labelKey)}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t("targetDeviceHelp")}</p>
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t("designSystem")}</Label>
                <Select value={selectedDesignSystem} onValueChange={setSelectedDesignSystem}>
                  <SelectTrigger className="bg-surface-1 border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {DESIGN_SYSTEM_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{t(opt.labelKey)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="constraints" className="text-sm text-muted-foreground">{t("additionalConstraints")}</Label>
                <Textarea
                  id="constraints"
                  placeholder={t("constraintsPlaceholder")}
                  value={formData.constraints}
                  onChange={(e) => handleChange("constraints", e.target.value)}
                  className="bg-surface-1 border-border min-h-20 resize-none"
                  maxLength={200}
                />
                <p className="text-xs text-muted-foreground text-right">{formData.constraints.length}/200</p>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Context Documents */}
        <AccordionItem value="context" className="border-border">
          <AccordionTrigger className="text-sm font-medium hover:no-underline py-3">
            <span className="flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-muted-foreground" />
              {t("additionalContextStep")}
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {projectScope === "section" ? t("additionalContextDescSection") : t("additionalContextDesc")}
              </p>
              <ContextFileUpload
                files={contextFiles}
                onChange={setContextFiles}
                disabled={createProject.isPending}
                onExtractingChange={setContextExtracting}
              />
              {FEATURE_DRIVE_NOTION_IMPORT && (
                <>
                  <div className="flex items-center gap-3 my-2">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">{t("linkInputOr")}</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <DocumentLinkInput
                    maxLinks={5}
                    onFetchClicked={handleManualLinkFetch}
                    disabled={fetchDocuments.isPending}
                    loadingLabel={t("importFetching")}
                  />
                  {pendingLinkDocs.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <p className="text-xs text-muted-foreground">
                        {pendingLinkDocs.length} document{pendingLinkDocs.length !== 1 ? "s" : ""} fetched
                      </p>
                      {pendingLinkDocs.map((doc, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-surface-1/80 px-3 py-2 text-xs">
                          <span className="truncate text-foreground">{doc.name}</span>
                          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: bare inline × glyph removing a pending doc chip, hover:text-red-400; Button's h-10 padding would enlarge the chip */}
                          <button
                            type="button"
                            onClick={() => setPendingLinkDocs((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-muted-foreground hover:text-red-400 transition-colors ml-2"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Report Language */}
        <AccordionItem value="language" className="border-b-0">
          <AccordionTrigger className="text-sm font-medium hover:no-underline py-3">
            <span className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-muted-foreground" />
              {t("reportLanguage")}
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-2">{t("chooseReportLanguage")}</p>
              <Select value={formData.language} onValueChange={(value) => handleChange("language", value)}>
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
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default DetailsStep;
