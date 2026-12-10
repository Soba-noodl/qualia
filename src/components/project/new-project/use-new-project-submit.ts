import { toast } from "@/components/ui/sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCreateProject } from "@/hooks/use-projects";
import type { LinkEntry } from "@/components/context-documents/DocumentLinkInput";
import {
  useFetchIntegrationDocuments,
  useExtractProjectContext,
  useParseIntegrationUrls,
} from "@/hooks/use-integrations";
import { saveIntegrationDocumentsToProject } from "@/services/integration.service";
import { ACCESSIBILITY_OPTIONS, PLATFORM_OPTIONS, DESIGN_SYSTEM_OPTIONS } from "./constants";
import type { NewProjectForm } from "./use-new-project-form";

/** Create-project flows (manual + import), document fetch/extract for import and manual link docs. */
export function useNewProjectSubmit(form: NewProjectForm, onSuccess: (projectId?: string) => void) {
  const { t } = useLanguage();
  const {
    org,
    projectScope,
    destination,
    formData, setFormData,
    personas, setPersonas,
    contextFiles,
    selectedCompliance,
    selectedPlatforms,
    selectedDesignSystem,
    setImportStep,
    importLinks,
    importFiles,
    fetchedDocs, setFetchedDocs,
    pendingLinkDocs, setPendingLinkDocs,
    importScope, setImportScope,
    resetForm,
  } = form;

  // Integration hooks
  const fetchDocuments = useFetchIntegrationDocuments();
  const extractContext = useExtractProjectContext();
  const { parseDriveUrl, parseNotionUrl } = useParseIntegrationUrls();

  const buildConstraintsString = () => {
    const parts: string[] = [];

    // Safely handle platform selections
    if (selectedPlatforms && selectedPlatforms.length > 0) {
      const platformLabels = selectedPlatforms.map(p => {
        const opt = PLATFORM_OPTIONS.find(o => o.value === p);
        return opt ? t(opt.labelKey) : p;
      });
      parts.push(`PLATFORM: [${platformLabels.join(", ")}]`);
    }

    // Safely handle compliance - only include if not "none"
    if (selectedCompliance && selectedCompliance !== "none") {
      const opt = ACCESSIBILITY_OPTIONS.find(o => o.value === selectedCompliance);
      const complianceLabel = opt ? t(opt.labelKey) : selectedCompliance;
      parts.push(`COMPLIANCE: [${complianceLabel}]`);
    }

    // Safely handle design system - only include if not "none"
    if (selectedDesignSystem && selectedDesignSystem !== "none") {
      const opt = DESIGN_SYSTEM_OPTIONS.find(o => o.value === selectedDesignSystem);
      const designLabel = opt ? t(opt.labelKey) : selectedDesignSystem;
      parts.push(`FRAMEWORK: [${designLabel}]`);
    }

    // Safely handle additional constraints text
    if (formData.constraints && formData.constraints.trim()) {
      parts.push(`ADDITIONAL: [${formData.constraints.trim()}]`);
    }

    // Return null if no constraints were selected (100% optional)
    return parts.length > 0 ? parts.join(". ") : null;
  };

  const createProject = useCreateProject();

  const handleSubmit = async () => {
    const validPersonas = personas.filter(p => p.name.trim() && p.description.trim());
    const combinedConstraints = buildConstraintsString();
    const projectName =
      projectScope === "section"
        ? `${formData.name.trim()} - ${formData.productName.trim()}`
        : formData.name.trim();

    try {
      const project = await createProject.mutateAsync({
        name: projectName,
        mission: formData.mission.trim(),
        persona: validPersonas[0]?.description || "",
        constraints: combinedConstraints,
        language: formData.language === "system" ? "" : formData.language,
        personas: validPersonas.map(p => ({ name: p.name.trim(), description: p.description.trim() })),
        contextFiles,
        scope: projectScope ?? "whole",
        product_name: projectScope === "section" ? formData.productName.trim() || null : null,
        global_mission: projectScope === "section" ? formData.globalMission.trim() || null : null,
        org_id: destination === "team" && org ? org.id : null,
      });

      // Save any pending link documents from manual step 5
      if (pendingLinkDocs.length > 0 && project?.id) {
        for (const doc of pendingLinkDocs) {
          const source = doc.id.includes("notion") ? "notion" as const : "drive" as const;
          await saveIntegrationDocumentsToProject(project.id, source, [doc]);
        }
      }

      toast.success(t("projectCreatedSuccess"));
      resetForm();
      onSuccess(project.id);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to create project");
    }
  };

  // ── Import flow: fetch + extract ──
  const handleImportContinue = async () => {
    if (importLinks.length === 0 && importFiles.length === 0) {
      toast.error(t("importNoLinks"));
      return;
    }

    // Group links by provider
    const driveIds: string[] = [];
    const notionIds: string[] = [];
    for (const link of importLinks) {
      if (link.provider === "drive") {
        const id = parseDriveUrl(link.url);
        if (id) driveIds.push(id);
      } else if (link.provider === "notion") {
        const id = parseNotionUrl(link.url);
        if (id) notionIds.push(id);
      }
    }

    try {
      // Fetch documents from integrations (if any)
      const integrationDocs =
        driveIds.length > 0 || notionIds.length > 0
          ? await fetchDocuments.mutateAsync({ driveIds, notionIds })
          : [];

      // Build documents from uploaded files
      const uploadDocs = importFiles.map((entry, index) => ({
        id: `upload-${index}-${entry.file.name}`,
        name: entry.file.name,
        content: entry.extractedText,
      }));

      const allDocs = [...integrationDocs, ...uploadDocs];

      if (allDocs.length === 0) {
        toast.error(t("integrationFetchFailed"));
        return;
      }
      setFetchedDocs(integrationDocs);

      // Extract context from both integration and local documents
      const extracted = await extractContext.mutateAsync(allDocs);
      const isSection = extracted.scope === "section";

      setImportScope(isSection ? "section" : "whole");

      // Pre-fill form: section = section_name + product_name + mission; whole = name + mission
      setFormData((prev) => ({
        ...prev,
        name: isSection
          ? (extracted.section_name ?? extracted.name ?? "")
          : (extracted.name ?? prev.name),
        productName: isSection ? (extracted.product_name ?? "") : "",
        mission: extracted.mission ?? prev.mission,
        globalMission: isSection ? (extracted.global_mission ?? "") : "",
        constraints: extracted.constraints ?? prev.constraints,
      }));

      if (extracted.archetypes && extracted.archetypes.length > 0) {
        setPersonas(
          extracted.archetypes.map((a) => ({
            name: a.name,
            description: a.description,
          }))
        );
      }

      setImportStep(2);
    } catch (error) {
      console.error("Import flow error:", error);
      const isNetworkError =
        error instanceof TypeError && error.message === "Failed to fetch";
      if (isNetworkError) {
        toast.error(t("integrationFetchNetworkError"));
      } else if (fetchDocuments.isError) {
        toast.error(t("integrationFetchFailed"));
      } else {
        toast.error(t("integrationExtractFailed"));
      }
    }
  };

  const handleImportSubmit = async () => {
    const validPersonas = personas.filter((p) => p.name.trim() && p.description.trim());
    if (importScope === "section") {
      if (!formData.name.trim()) {
        toast.error(t("enterProjectName"));
        return;
      }
      if (!formData.productName.trim()) {
        toast.error(t("enterProjectName"));
        return;
      }
    } else {
      if (!formData.name.trim()) {
        toast.error(t("enterProjectName"));
        return;
      }
    }
    if (!formData.mission.trim()) {
      toast.error(t("describeMission"));
      return;
    }
    if (validPersonas.length === 0) {
      toast.error(t("atLeastOnePersona"));
      return;
    }

    const projectName =
      importScope === "section"
        ? `${formData.name.trim()} - ${formData.productName.trim()}`
        : formData.name.trim();

    try {
      const project = await createProject.mutateAsync({
        name: projectName,
        mission: formData.mission.trim(),
        persona: validPersonas[0]?.description || "",
        constraints: formData.constraints.trim() || null,
        language: formData.language === "system" ? "" : formData.language,
        personas: validPersonas.map((p) => ({
          name: p.name.trim(),
          description: p.description.trim(),
        })),
        scope: importScope,
        product_name: importScope === "section" ? formData.productName.trim() : null,
        global_mission: importScope === "section" ? (formData.globalMission.trim() || null) : null,
        org_id: destination === "team" && org ? org.id : null,
      });

      // Save fetched docs as context documents
      if (project?.id && fetchedDocs.length > 0) {
        // Determine source per doc
        for (const doc of fetchedDocs) {
          // Infer source from the original links
          const matchingLink = importLinks.find((l) => {
            if (l.provider === "drive") {
              return parseDriveUrl(l.url) === doc.id;
            }
            if (l.provider === "notion") {
              return parseNotionUrl(l.url) === doc.id;
            }
            return false;
          });
          const source = matchingLink?.provider === "notion" ? "notion" as const : "drive" as const;
          await saveIntegrationDocumentsToProject(project.id, source, [doc]);
        }
      }

      toast.success(t("projectCreatedSuccess"));
      resetForm();
      onSuccess(project.id);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to create project");
    }
  };

  // ── Manual step 5: fetch link docs inline ──
  const handleManualLinkFetch = async (links: LinkEntry[]) => {
    const driveIds: string[] = [];
    const notionIds: string[] = [];
    for (const link of links) {
      if (link.provider === "drive") {
        const id = parseDriveUrl(link.url);
        if (id) driveIds.push(id);
      } else if (link.provider === "notion") {
        const id = parseNotionUrl(link.url);
        if (id) notionIds.push(id);
      }
    }

    try {
      const docs = await fetchDocuments.mutateAsync({ driveIds, notionIds });
      setPendingLinkDocs((prev) => [...prev, ...docs]);
      toast.success(`Fetched ${docs.length} document${docs.length !== 1 ? "s" : ""}`);
    } catch (error) {
      const isNetworkError =
        error instanceof TypeError && error.message === "Failed to fetch";
      toast.error(isNetworkError ? t("integrationFetchNetworkError") : t("integrationFetchFailed"));
    }
  };

  const isImportProcessing = fetchDocuments.isPending || extractContext.isPending;

  return {
    fetchDocuments,
    createProject,
    isImportProcessing,
    handleSubmit,
    handleImportContinue,
    handleImportSubmit,
    handleManualLinkFetch,
  };
}
