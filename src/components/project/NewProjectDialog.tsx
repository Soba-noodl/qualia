import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import type { SetupMode } from "@/components/project-setup/SetupForkScreen";
import { useNewProjectForm } from "./new-project/use-new-project-form";
import { useNewProjectSubmit } from "./new-project/use-new-project-submit";
import ImportStepper from "./new-project/ImportStepper";
import ImportSelectDocsStep from "./new-project/ImportSelectDocsStep";
import ImportReviewStep from "./new-project/ImportReviewStep";
import ImportFooter from "./new-project/ImportFooter";
import ManualStepper from "./new-project/ManualStepper";
import ScopeNameStep from "./new-project/ScopeNameStep";
import MissionStep from "./new-project/MissionStep";
import PersonasStep from "./new-project/PersonasStep";
import DetailsStep from "./new-project/DetailsStep";
import ManualFooter from "./new-project/ManualFooter";

export type InitialFromPlugin = {
  scope: "whole" | "section";
  productName: string;
  sectionName?: string;
};

interface NewProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when project is created. Passes new project id so caller can e.g. navigate and open upload modal. */
  onSuccess: (projectId?: string) => void;
  /** When set, open directly in this mode (e.g. after OAuth return). */
  initialSetupMode?: SetupMode;
  /** Pre-fill scope and names when opened from plugin (e.g. Create or edit project in Qualia). */
  initialFromPlugin?: InitialFromPlugin | null;
  /** Pre-selects destination based on which dashboard view the user came from. */
  initialScope?: "personal" | "team";
}

const NewProjectDialog = ({ open, onOpenChange, onSuccess, initialSetupMode, initialFromPlugin, initialScope }: NewProjectDialogProps) => {
  const { t } = useLanguage();
  const form = useNewProjectForm({ open, onOpenChange, initialSetupMode, initialFromPlugin, initialScope });
  const submit = useNewProjectSubmit(form, onSuccess);

  const {
    org,
    setupMode, setSetupMode,
    step, setStep,
    projectScope, setProjectScope,
    productSource, setProductSource,
    selectedProductId, setSelectedProductId,
    isLoadingTemplate, setIsLoadingTemplate,
    destination, setDestination,
    showDestPicker, setShowDestPicker,
    initiateOAuth,
    productOptions, getTemplateForProduct,
    hasAnyConnection,
    formData,
    personas, setPersonas,
    contextFiles, setContextFiles,
    contextExtracting, setContextExtracting,
    selectedCompliance, setSelectedCompliance,
    selectedPlatforms,
    selectedDesignSystem, setSelectedDesignSystem,
    importStep, setImportStep,
    importLinks, setImportLinks,
    importFiles, setImportFiles,
    pendingLinkDocs, setPendingLinkDocs,
    importScope, setImportScope,
    handleChange,
    handleNext,
    canContinue,
    handleBack,
    togglePlatform,
    handleClose,
  } = form;
  const {
    fetchDocuments,
    createProject,
    isImportProcessing,
    handleSubmit,
    handleImportContinue,
    handleImportSubmit,
    handleManualLinkFetch,
  } = submit;

  const destinationProps = { org, destination, setDestination, showDestPicker, setShowDestPicker };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg glass border-border max-h-[90vh] flex flex-col overflow-hidden gap-5 p-6">
        <DialogHeader className="flex-shrink-0 pb-1">
          <DialogTitle className="text-xl">{t("createNewProject")}</DialogTitle>
        </DialogHeader>

        {/* Fork screen removed — we default to manual. Import link shown in header area. */}

        {/* ── Import flow ── */}
        {setupMode === "import" && (
          <>
            <ImportStepper importStep={importStep} />

            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2">
              {importStep === 1 && (
                <ImportSelectDocsStep
                  importFiles={importFiles}
                  setImportFiles={setImportFiles}
                  setImportLinks={setImportLinks}
                  isImportProcessing={isImportProcessing}
                  hasAnyConnection={hasAnyConnection}
                  initiateOAuth={initiateOAuth}
                />
              )}

              {importStep === 2 && (
                <ImportReviewStep
                  {...destinationProps}
                  importScope={importScope}
                  setImportScope={setImportScope}
                  formData={formData}
                  handleChange={handleChange}
                  personas={personas}
                  setPersonas={setPersonas}
                  createProject={createProject}
                />
              )}
            </div>

            <ImportFooter
              importStep={importStep}
              setImportStep={setImportStep}
              setSetupMode={setSetupMode}
              setStep={setStep}
              importLinks={importLinks}
              setImportLinks={setImportLinks}
              importFiles={importFiles}
              setImportFiles={setImportFiles}
              isImportProcessing={isImportProcessing}
              fetchDocuments={fetchDocuments}
              createProject={createProject}
              handleImportContinue={handleImportContinue}
              handleImportSubmit={handleImportSubmit}
            />
          </>
        )}

        {/* ── Manual flow: 4-step form (scope+name, mission, personas, details) ── */}
        {setupMode === "manual" && (
          <>
            <ManualStepper step={step} setStep={setStep} />

            <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-1 pb-2">
              <div className="space-y-6">
              {step === 1 && (
                <ScopeNameStep
                  {...destinationProps}
                  setSetupMode={setSetupMode}
                  projectScope={projectScope}
                  setProjectScope={setProjectScope}
                  formData={formData}
                  handleChange={handleChange}
                  productSource={productSource}
                  setProductSource={setProductSource}
                  selectedProductId={selectedProductId}
                  setSelectedProductId={setSelectedProductId}
                  isLoadingTemplate={isLoadingTemplate}
                  setIsLoadingTemplate={setIsLoadingTemplate}
                  productOptions={productOptions}
                  getTemplateForProduct={getTemplateForProduct}
                  setPersonas={setPersonas}
                />
              )}

              {step === 2 && (
                <MissionStep projectScope={projectScope} formData={formData} handleChange={handleChange} />
              )}

              {step === 3 && (
                <PersonasStep personas={personas} setPersonas={setPersonas} createProject={createProject} />
              )}

              {step === 4 && (
                <DetailsStep
                  projectScope={projectScope}
                  formData={formData}
                  handleChange={handleChange}
                  selectedCompliance={selectedCompliance}
                  setSelectedCompliance={setSelectedCompliance}
                  selectedPlatforms={selectedPlatforms}
                  togglePlatform={togglePlatform}
                  selectedDesignSystem={selectedDesignSystem}
                  setSelectedDesignSystem={setSelectedDesignSystem}
                  contextFiles={contextFiles}
                  setContextFiles={setContextFiles}
                  setContextExtracting={setContextExtracting}
                  pendingLinkDocs={pendingLinkDocs}
                  setPendingLinkDocs={setPendingLinkDocs}
                  handleManualLinkFetch={handleManualLinkFetch}
                  fetchDocuments={fetchDocuments}
                  createProject={createProject}
                />
              )}
              </div>
            </div>

            <ManualFooter
              step={step}
              onOpenChange={onOpenChange}
              handleBack={handleBack}
              handleNext={handleNext}
              canContinue={canContinue}
              handleSubmit={handleSubmit}
              contextExtracting={contextExtracting}
              createProject={createProject}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NewProjectDialog;
