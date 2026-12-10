import { useState, useEffect } from "react";
import { toast } from "@/components/ui/sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Persona } from "@/components/project/PersonaManager";
import { useExistingProducts } from "@/hooks/use-projects";
import { useMyOrganization } from "@/hooks/use-organizations";
import type { ContextFileEntry } from "@/components/context-documents/ContextFileUpload";
import type { SetupMode } from "@/components/project-setup/SetupForkScreen";
import type { LinkEntry } from "@/components/context-documents/DocumentLinkInput";
import { useIntegrationStatus, useInitiateOAuth } from "@/hooks/use-integrations";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { FetchedIntegrationDocument } from "@/services/integration.service";
import type { InitialFromPlugin } from "@/components/project/NewProjectDialog";
import type { ProjectScope, ProductSource } from "./constants";

interface UseNewProjectFormArgs {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSetupMode?: SetupMode;
  initialFromPlugin?: InitialFromPlugin | null;
  initialScope?: "personal" | "team";
}

/** All dialog state, open-time effects, manual-step navigation and reset. */
export function useNewProjectForm({ open, onOpenChange, initialSetupMode, initialFromPlugin, initialScope }: UseNewProjectFormArgs) {
  const { t } = useLanguage();
  const { data: org } = useMyOrganization();

  const [setupMode, setSetupMode] = useState<SetupMode>(initialSetupMode === "import" ? "import" : "manual");
  const [step, setStep] = useState(1);
  const [projectScope, setProjectScope] = useState<ProjectScope | null>(null);
  const [productSource, setProductSource] = useState<ProductSource>("new");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false);
  const [destination, setDestination] = useState<"personal" | "team">(
    initialScope === "team" && org ? "team" : "personal"
  );
  const [showDestPicker, setShowDestPicker] = useState(false);

  // When opened with initialSetupMode (e.g. after OAuth return), switch to that mode and reset import step
  useEffect(() => {
    if (open && initialSetupMode) {
      setSetupMode(initialSetupMode);
      if (initialSetupMode === "import") setImportStep(1);
    }
  }, [open, initialSetupMode]);

  // Sync destination to current initialScope whenever the dialog opens.
  // useState initializer only runs once, so without this effect switching the
  // dashboard toggle and re-opening the dialog would show a stale destination.
  useEffect(() => {
    if (open) {
      setDestination(initialScope === "team" && org ? "team" : "personal");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Pre-fill from plugin (Create or edit project in Qualia link with query params)
  useEffect(() => {
    if (open && initialFromPlugin?.productName) {
      setProjectScope(initialFromPlugin.scope);
      setFormData((prev) => ({
        ...prev,
        name:
          initialFromPlugin.scope === "whole"
            ? initialFromPlugin.productName
            : (initialFromPlugin.sectionName ?? ""),
        productName: initialFromPlugin.scope === "section" ? initialFromPlugin.productName : "",
      }));
    }
  }, [open, initialFromPlugin]);

  // Pre-fill personas with Average User on first open if still empty.
  // Intentionally only depends on `open` — adding `personas` would reset them while the user types.
  useEffect(() => {
    if (open && personas.length === 1 && !personas[0].name.trim() && !personas[0].description.trim()) {
      setPersonas([{ name: t("presetAverageUserName"), description: t("presetAverageUserDescription") }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const { data: integrationStatus } = useIntegrationStatus();
  const initiateOAuth = useInitiateOAuth();
  const queryClient = useQueryClient();
  const { productOptions, getTemplateForProduct } = useExistingProducts();
  const driveConnected = integrationStatus?.drive ?? false;
  const notionConnected = integrationStatus?.notion ?? false;
  const hasAnyConnection = driveConnected || notionConnected;

  // After OAuth return: refetch integration status so we show paste step, not connect step
  useEffect(() => {
    if (open && setupMode === "import") {
      void queryClient.invalidateQueries({ queryKey: queryKeys.integrations.status() });
    }
  }, [open, setupMode, queryClient]);
  const [formData, setFormData] = useState({
    name: "",
    productName: "",
    mission: "",
    globalMission: "",
    constraints: "",
    language: "system",
  });
  const [personas, setPersonas] = useState<Persona[]>([
    { name: "", description: "" }
  ]);
  const [contextFiles, setContextFiles] = useState<ContextFileEntry[]>([]);
  const [contextExtracting, setContextExtracting] = useState(false);

  // Quick constraint selections
  const [selectedCompliance, setSelectedCompliance] = useState("none");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedDesignSystem, setSelectedDesignSystem] = useState("none");

  // ── Import flow state ──
  const [importStep, setImportStep] = useState(1);
  const [importLinks, setImportLinks] = useState<LinkEntry[]>([]);
  const [importFiles, setImportFiles] = useState<ContextFileEntry[]>([]);
  const [fetchedDocs, setFetchedDocs] = useState<FetchedIntegrationDocument[]>([]);

  // ── Link docs for manual step 5 ──
  const [pendingLinkDocs, setPendingLinkDocs] = useState<FetchedIntegrationDocument[]>([]);

  // ── Import flow: effective scope (from LLM or user toggle) ──
  const [importScope, setImportScope] = useState<"whole" | "section">("whole");

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 1) {
      if (!projectScope) return;
      if (!formData.name.trim()) {
        toast.error(t("enterProjectName"));
        return;
      }
      if (projectScope === "section" && !formData.productName.trim()) {
        toast.error(t("enterProjectName"));
        return;
      }
    }
    if (step === 2 && !formData.mission.trim()) {
      toast.error(t("describeMission"));
      return;
    }
    if (step === 3) {
      const validPersonas = personas.filter(p => p.name.trim() && p.description.trim());
      if (validPersonas.length === 0) {
        toast.error(t("atLeastOnePersona"));
        return;
      }
    }
    setStep(step + 1);
  };

  const canContinue = () => {
    if (step === 1) {
      if (!projectScope) return false;
      if (projectScope === "section") return formData.name.trim().length > 0 && formData.productName.trim().length > 0;
      return formData.name.trim().length > 0;
    }
    if (step === 2) return formData.mission.trim().length > 0;
    if (step === 3) {
      const validPersonas = personas.filter(p => p.name.trim() && p.description.trim());
      return validPersonas.length > 0;
    }
    return true;
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const resetForm = () => {
    setSetupMode("manual");
    setStep(1);
    setProjectScope(null);
    setImportStep(1);
    setImportScope("whole");
    setImportLinks([]);
    setImportFiles([]);
    setFetchedDocs([]);
    setPendingLinkDocs([]);
    setFormData({ name: "", productName: "", mission: "", globalMission: "", constraints: "", language: "system" });
    setPersonas([{ name: t("presetAverageUserName"), description: t("presetAverageUserDescription") }]);
    setContextFiles([]);
    setSelectedCompliance("none");
    setSelectedPlatforms([]);
    setSelectedDesignSystem("none");
    setProductSource("new");
    setSelectedProductId(null);
    setDestination(initialScope === "team" && org ? "team" : "personal");
    setShowDestPicker(false);
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      resetForm();
    }
    onOpenChange(open);
  };

  return {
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
    formData, setFormData,
    personas, setPersonas,
    contextFiles, setContextFiles,
    contextExtracting, setContextExtracting,
    selectedCompliance, setSelectedCompliance,
    selectedPlatforms, setSelectedPlatforms,
    selectedDesignSystem, setSelectedDesignSystem,
    importStep, setImportStep,
    importLinks, setImportLinks,
    importFiles, setImportFiles,
    fetchedDocs, setFetchedDocs,
    pendingLinkDocs, setPendingLinkDocs,
    importScope, setImportScope,
    handleChange,
    handleNext,
    canContinue,
    handleBack,
    togglePlatform,
    resetForm,
    handleClose,
  };
}

export type NewProjectForm = ReturnType<typeof useNewProjectForm>;
