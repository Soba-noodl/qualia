import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { uploadScreenshot, createScreenshotSignedUrl } from "@/services/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { transformAudit } from "@/hooks/use-audits";
import { queryKeys } from "@/lib/query-keys";
import { llmErrorToast, type LlmErrorBody } from "@/lib/llm-error-toast";
import type { UploadPersona } from "@/types/audit";
import type { ContextImageData } from "@/components/audit/SingleScreenForm";
import { useFlowUpload } from "./use-flow-upload";
import { useCrawlAndRetryAudits } from "./use-crawl-and-retry-audits";
import { useReauditFeedbackOnly } from "./use-reaudit-feedback-only";
import { fetchAuditRow } from "@/services/audit.service";
import type { AuditRunDeps } from "./types";

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Every way the project page starts an audit run: single-screen upload, Figma import,
 * user flow, auto-crawl, prototype crawl, retry, and feedback-only re-audit.
 */
export function useProjectAuditRuns(deps: AuditRunDeps) {
  const {
    id,
    project,
    additionalContext,
    createAudit,
    analyzeScreenshotFn,
    followUpAuditId,
    setFollowUpAuditId,
    setUploading,
    setUploadModalOpen,
    setDroppedFile,
    setIsSynthPending,
    setSelectedAudit,
    setSelectedAuditSignedUrl,
    setPendingRetry,
    setTrialExhaustedOpen,
    setLastFigmaAuditId,
  } = deps;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user } = useAuth();

  // Wrapper that shows toasts and returns boolean for callers that expect it.
  // When the server returns no_key (HTTP 402 + error:"no_key"), opens the
  // TrialExhaustedDialog with `retryFn` as the post-save callback instead of
  // firing a generic toast.
  const analyzeScreenshot = async (
    auditId: string,
    screenshotUrl: string,
    selectedPersonas?: UploadPersona[],
    screenContext?: string,
    contextImageUrls?: string[],
    figmaMetadata?: unknown,
    deepFigmaUiRequested?: boolean,
    userData?: string,
    synthPersonaIds?: string[],
    provider?: import("@/services/llm-key.service").LLMProvider,
    model?: string,
    retryFn?: () => void
  ): Promise<boolean> => {
    const result = await analyzeScreenshotFn(
      auditId,
      screenshotUrl,
      selectedPersonas,
      screenContext,
      contextImageUrls,
      additionalContext || undefined,
      figmaMetadata,
      deepFigmaUiRequested,
      userData,
      synthPersonaIds,
      provider,
      model
    );
    if (result.success) {
      toast.success("Analysis complete!");
      return true;
    }
    if (result.errorKey) {
      if (result.errorKey === "creditsExhaustedError" && result.errorMessage === "no_key") {
        // Trial exhausted or no key configured — open inline BYOK modal instead of toasting
        if (retryFn) setPendingRetry(() => retryFn);
        setTrialExhaustedOpen(true);
        return false;
      }
      if (result.errorKey === "authRequiredError") {
        toast.error("Please log in to analyze screenshots");
      } else if (result.llmError) {
        llmErrorToast(result.llmError as LlmErrorBody, t, navigate);
      } else {
        toast.error(result.errorMessage ?? t(result.errorKey));
      }
    }
    return false;
  };

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return t("invalidFormatError");
    }
    if (file.size > MAX_FILE_SIZE) {
      return t("fileTooLargeError");
    }
    return null;
  };

  const handleProjectDropFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    const primary = fileArray[0];
    const validationError = validateFile(primary);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setDroppedFile(primary);
    setUploadModalOpen(true);
  };

  const handleUploadWithPersonas = async (
    file: File,
    selectedPersonas: UploadPersona[],
    screenContext: string,
    contextImages?: ContextImageData[],
    userData?: string,
    synthPersonaIds?: string[],
    reauditUserNote?: string,
    provider?: import("@/services/llm-key.service").LLMProvider,
    model?: string
  ) => {
    if (!user || !id || !project) return;

    const validationError = validateFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setUploading(true);
    setUploadModalOpen(false);
    
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      await uploadScreenshot(filePath, file);

      const signedUrl = await createScreenshotSignedUrl(filePath, 3600);
      if (!signedUrl) {
        throw new Error("Failed to generate signed URL");
      }

      // Process context images - upload files and collect storage paths + signed URLs
      const contextImageUrls: string[] = [];
      const contextImagePaths: string[] = [];
      if (contextImages && contextImages.length > 0) {
        for (const ctxImg of contextImages) {
          if (ctxImg.source === "figma" && ctxImg.signedUrl) {
            // Figma images: store the storage path if available, otherwise the signed URL
            if (ctxImg.storagePath) {
              contextImagePaths.push(ctxImg.storagePath);
              contextImageUrls.push(ctxImg.signedUrl);
            } else {
              contextImageUrls.push(ctxImg.signedUrl);
            }
          } else if (ctxImg.source === "upload" && ctxImg.file) {
            // Upload the context file
            const ctxFileExt = ctxImg.file.name.split(".").pop();
            const ctxFileName = `${crypto.randomUUID()}.${ctxFileExt}`;
            const ctxFilePath = `${user.id}/${ctxFileName}`;

            await uploadScreenshot(ctxFilePath, ctxImg.file);
            contextImagePaths.push(ctxFilePath);
            const ctxSignedUrl = await createScreenshotSignedUrl(ctxFilePath, 3600);
            if (ctxSignedUrl) {
              contextImageUrls.push(ctxSignedUrl);
            }
          }
        }
      }

      // Store personas snapshot and screen context (array of personas)
      const personasSnapshot = selectedPersonas.map(p => ({
        name: p.name,
        description: p.description,
      }));

      const auditData = await createAudit.mutateAsync({
        project_id: id,
        user_id: user.id,
        screenshot_url: filePath,
        selected_personas: personasSnapshot,
        screen_context: screenContext.trim() || null,
        user_data: userData?.trim() || null,
        context_images: contextImagePaths.length > 0 ? contextImagePaths : undefined,
        follow_up_audit_id: followUpAuditId ?? undefined,
        reaudit_type: followUpAuditId ? 'with_changes' : null,
        reaudit_user_note: reauditUserNote?.trim() || null,
        status: "pending",
      });

      toast.success(t("uploadSuccess"));

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });

      if (synthPersonaIds?.length) setIsSynthPending(true);
      // Retry closure: re-run just the analyze step after the user saves a key.
      const retryAnalyze = () => {
        void analyzeScreenshot(
          auditData.id,
          signedUrl,
          selectedPersonas,
          screenContext,
          contextImageUrls.length > 0 ? contextImageUrls : undefined,
          undefined,
          undefined,
          userData,
          synthPersonaIds,
          provider,
          model
        ).then((ok) => {
          if (ok) void queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
        });
      };
      const analysisSuccess = await analyzeScreenshot(
        auditData.id,
        signedUrl,
        selectedPersonas,
        screenContext,
        contextImageUrls.length > 0 ? contextImageUrls : undefined,
        undefined,
        undefined,
        userData,
        synthPersonaIds,
        provider,
        model,
        retryAnalyze
      );

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });

      if (analysisSuccess) {
        const { data: freshAudit } = await fetchAuditRow(auditData.id);

        if (freshAudit && freshAudit.ai_report) {
          const transformedAudit = transformAudit(freshAudit as Record<string, unknown>);
          setSelectedAuditSignedUrl(signedUrl);
          setSelectedAudit(transformedAudit);
        }
        setFollowUpAuditId(null);
      }
    } catch (error) {
      console.error("Upload error:", error);
      const err = error as Error & { name: string };
      if (err.message === 'STORAGE_LIMIT' || err.message === 'PERMISSION_DENIED') {
        toast.error(t("storageError"));
      } else if (err.name === 'TypeError' || err.message?.includes('network')) {
        toast.error(t("networkError"));
      } else {
        toast.error(t("genericUploadError"));
      }
    } finally {
      setUploading(false);
      setIsSynthPending(false);
    }
  };

  // Handle Figma import - image already uploaded to storage
  const handleFigmaUpload = async (
    imageUrl: string,
    storagePath: string,
    selectedPersonas: UploadPersona[],
    screenContext: string,
    contextImages?: ContextImageData[],
    figmaNodeSummary?: unknown,
    deepFigmaUiRequested?: boolean,
    userData?: string,
    synthPersonaIds?: string[],
    reauditUserNote?: string,
    provider?: import("@/services/llm-key.service").LLMProvider,
    model?: string
  ) => {
    if (!user || !id || !project) return;

    setUploading(true);
    setUploadModalOpen(false);
    
    try {
      // Process context images - upload files and collect signed URLs
      const contextImageUrls: string[] = [];
      if (contextImages && contextImages.length > 0) {
        for (const ctxImg of contextImages) {
          if (ctxImg.source === "figma" && ctxImg.signedUrl) {
            // Figma images already have signed URLs
            contextImageUrls.push(ctxImg.signedUrl);
          } else if (ctxImg.source === "upload" && ctxImg.file) {
            // Upload the context file
            const ctxFileExt = ctxImg.file.name.split(".").pop();
            const ctxFileName = `${crypto.randomUUID()}.${ctxFileExt}`;
            const ctxFilePath = `${user.id}/${ctxFileName}`;

            await uploadScreenshot(ctxFilePath, ctxImg.file);
            const ctxSignedUrl = await createScreenshotSignedUrl(ctxFilePath, 3600);
            if (ctxSignedUrl) {
              contextImageUrls.push(ctxSignedUrl);
            }
          }
        }
      }

      // Store personas snapshot and screen context
      const personasSnapshot = selectedPersonas.map(p => ({
        name: p.name,
        description: p.description,
      }));

      const auditData = await createAudit.mutateAsync({
        project_id: id,
        user_id: user.id,
        screenshot_url: storagePath,
        selected_personas: personasSnapshot,
        screen_context: screenContext.trim() || null,
        user_data: userData?.trim() || null,
        follow_up_audit_id: followUpAuditId ?? undefined,
        reaudit_type: followUpAuditId ? 'with_changes' : null,
        reaudit_user_note: reauditUserNote?.trim() || null,
        status: "pending",
      });

      toast.success(t("uploadSuccess"));
      setLastFigmaAuditId(auditData.id);

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });

      if (synthPersonaIds?.length) setIsSynthPending(true);
      const retryFigmaAnalyze = () => {
        void analyzeScreenshot(
          auditData.id,
          imageUrl,
          selectedPersonas,
          screenContext,
          contextImageUrls.length > 0 ? contextImageUrls : undefined,
          figmaNodeSummary,
          deepFigmaUiRequested,
          userData,
          synthPersonaIds,
          provider,
          model
        ).then((ok) => {
          if (ok) void queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
        });
      };
      const analysisSuccess = await analyzeScreenshot(
        auditData.id,
        imageUrl, // Use the signed URL for analysis
        selectedPersonas,
        screenContext,
        contextImageUrls.length > 0 ? contextImageUrls : undefined,
        figmaNodeSummary,
        deepFigmaUiRequested,
        userData,
        synthPersonaIds,
        provider,
        model,
        retryFigmaAnalyze
      );

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });

      if (analysisSuccess) {
        const { data: freshAudit } = await fetchAuditRow(auditData.id);

        if (freshAudit && freshAudit.ai_report) {
          const transformedAudit = transformAudit(freshAudit as Record<string, unknown>);
          setSelectedAuditSignedUrl(imageUrl);
          setSelectedAudit(transformedAudit);
        }
        setFollowUpAuditId(null);
      }
    } catch (error) {
      console.error("Figma upload error:", error);
      toast.error(t("genericUploadError"));
    } finally {
      setUploading(false);
      setIsSynthPending(false);
    }
  };

  const { handleFlowUpload } = useFlowUpload(deps, validateFile);
  const { handleAutoAudit, handlePrototypeCrawl, handleRetryAudit } = useCrawlAndRetryAudits(deps, analyzeScreenshot);
  const { handleReauditWithFeedbackOnly } = useReauditFeedbackOnly(deps);

  return {
    handleProjectDropFiles,
    handleUploadWithPersonas,
    handleFigmaUpload,
    handleFlowUpload,
    handleAutoAudit,
    handlePrototypeCrawl,
    handleRetryAudit,
    handleReauditWithFeedbackOnly,
  };
}
