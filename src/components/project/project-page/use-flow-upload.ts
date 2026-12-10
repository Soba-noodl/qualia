import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { uploadScreenshot, createScreenshotSignedUrl } from "@/services/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { transformAudit } from "@/hooks/use-audits";
import { queryKeys } from "@/lib/query-keys";
import { ANALYZE_UI_URL } from "@/lib/api";
import { llmErrorToast, type LlmErrorBody } from "@/lib/llm-error-toast";
import type { UploadPersona } from "@/types/audit";
import { fetchAuditRow } from "@/services/audit.service";
import type { AuditRunDeps } from "./types";

/** User flow (multi-screen) upload and analysis, including Figma flow data parsing. */
export function useFlowUpload(deps: AuditRunDeps, validateFile: (file: File) => string | null) {
  const {
    id,
    project,
    additionalContext,
    createAudit,
    setAnalyzing,
    followUpAuditId,
    setFollowUpAuditId,
    setUploading,
    setUploadModalOpen,
    setIsSynthPending,
    setSelectedAudit,
    setSelectedAuditSignedUrl,
    setPendingRetry,
    setTrialExhaustedOpen,
  } = deps;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user, session } = useAuth();

  // Handle User Flow Upload (multi-screen analysis)
  const handleFlowUpload = async (
    files: File[],
    selectedPersonas: UploadPersona[],
    screenContext: string,
    userData?: string,
    synthPersonaIds?: string[],
    reauditUserNote?: string,
    provider?: import("@/services/llm-key.service").LLMProvider,
    model?: string
  ) => {
    if (!user || !id || !project) return;

    if (!session) {
      toast.error("Please log in to analyze flows");
      return;
    }

    setUploading(true);
    setUploadModalOpen(false);

    try {
      // Check if this is a Figma flow (URLs embedded in screenContext)
      let imageUrls: string[] = [];
      let storagePaths: string[] = [];
      let cleanScreenContext = screenContext;

      // Parse Figma data from screenContext (new format with storage paths)
      const FIGMA_DATA_MARKER = "[FIGMA_FLOW_DATA:";
      const FIGMA_URL_MARKER = "[FIGMA_FLOW_URLS:"; // Legacy support
      
      if (screenContext.startsWith(FIGMA_DATA_MARKER)) {
        // New format: includes both URLs and storage paths. Parse by counting braces
        // only outside double-quoted strings (URLs can contain "}" and break naive counting).
        const jsonStartIndex = FIGMA_DATA_MARKER.length;
        let braceCount = 0;
        let jsonEndIndex = -1;
        let insideString = false;
        let escapeNext = false;
        let stringChar = "";
        for (let i = jsonStartIndex; i < screenContext.length; i++) {
          const c = screenContext[i];
          if (escapeNext) {
            escapeNext = false;
            continue;
          }
          if (insideString) {
            if (c === "\\") {
              escapeNext = true;
            } else if (c === stringChar) {
              insideString = false;
            }
            continue;
          }
          if (c === '"' || c === "'") {
            insideString = true;
            stringChar = c;
            continue;
          }
          if (c === "{") braceCount++;
          else if (c === "}") {
            braceCount--;
            if (braceCount === 0) {
              jsonEndIndex = i + 1;
              break;
            }
          }
        }
        
        if (jsonEndIndex > jsonStartIndex) {
          try {
            const jsonString = screenContext.slice(jsonStartIndex, jsonEndIndex);
            const data = JSON.parse(jsonString);
            imageUrls = data.urls || [];
            storagePaths = data.paths || [];
            // Remove the marker and any trailing bracket/newline
            cleanScreenContext = screenContext.slice(jsonEndIndex).replace(/^\]\n?/, "").trim();
          } catch (e) {
            console.error("Failed to parse Figma data:", e);
            toast.error("Failed to process Figma images");
            return;
          }
        } else {
          console.error("Could not find end of FIGMA_FLOW_DATA marker");
          toast.error("Failed to process Figma images");
          return;
        }
      } else if (screenContext.startsWith(FIGMA_URL_MARKER)) {
        // Legacy format: only URLs (fallback)
        const jsonStartIndex = FIGMA_URL_MARKER.length;
        let bracketCount = 0;
        let jsonEndIndex = -1;
        
        for (let i = jsonStartIndex; i < screenContext.length; i++) {
          if (screenContext[i] === "[") bracketCount++;
          if (screenContext[i] === "]") {
            if (bracketCount === 0) {
              jsonEndIndex = i;
              break;
            }
            bracketCount--;
          }
        }
        
        if (jsonEndIndex > jsonStartIndex) {
          try {
            const jsonString = screenContext.slice(jsonStartIndex, jsonEndIndex);
            imageUrls = JSON.parse(jsonString);
            cleanScreenContext = screenContext.slice(jsonEndIndex + 1).replace(/^\]\n?/, "").trim();
          } catch (e) {
            console.error("Failed to parse Figma URLs:", e);
            toast.error("Failed to process Figma images");
            return;
          }
        } else {
          console.error("Could not find end of FIGMA_FLOW_URLS marker");
          toast.error("Failed to process Figma images");
          return;
        }
      } else if (files.length > 0) {
        // Manual upload - need to upload files first
        for (const file of files) {
          const validationError = validateFile(file);
          if (validationError) {
            toast.error(validationError);
            return;
          }
        }

        // Upload all files
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileExt = file.name.split(".").pop();
          const fileName = `flow-step${i + 1}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${fileExt}`;
          const filePath = `${user.id}/${fileName}`;

          try {
            await uploadScreenshot(filePath, file);
          } catch (err) {
            console.error("Upload error:", err);
            toast.error(`Failed to upload image ${i + 1}`);
            return;
          }

          storagePaths.push(filePath);

          const signed = await createScreenshotSignedUrl(filePath, 3600);
          if (!signed) {
            toast.error("Failed to generate signed URL");
            return;
          }
          imageUrls.push(signed);
        }
      } else {
        toast.error("No images provided for flow analysis");
        return;
      }

      if (imageUrls.length < 2) {
        toast.error("Flow analysis requires at least 2 images");
        return;
      }

      // Build persona string for analysis
      const personaForAnalysis = selectedPersonas && selectedPersonas.length > 0
        ? selectedPersonas.map(p => `${p.name}: ${p.description}`).join("\n\n")
        : project.persona;

      // Store personas snapshot
      const personasSnapshot = selectedPersonas.map(p => ({
        name: p.name,
        description: p.description,
      }));

      // Create audit record with first image as thumbnail
      const primaryStoragePath = storagePaths.length > 0 
        ? storagePaths[0] 
        : imageUrls[0]; // For Figma, we use the URL directly for now

      const auditData = await createAudit.mutateAsync({
        project_id: id,
        user_id: user.id,
        screenshot_url: primaryStoragePath,
        selected_personas: personasSnapshot,
        screen_context: cleanScreenContext.trim() || null,
        user_data: userData?.trim() || null,
        flow_images: storagePaths.length > 0 ? storagePaths : undefined,
        follow_up_audit_id: followUpAuditId ?? undefined,
        reaudit_type: followUpAuditId ? 'with_changes' : null,
        reaudit_user_note: reauditUserNote?.trim() || null,
        status: "pending",
      });

      toast.info(`Analyzing ${imageUrls.length}-step user flow...`);
      setAnalyzing(auditData.id);

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dailyAuditQuota(user.id) });

      const flowSynthIds = synthPersonaIds?.length ? synthPersonaIds : undefined;
      if (flowSynthIds?.length) setIsSynthPending(true);
      const flowTimeoutMs = flowSynthIds?.length ? 150_000 : 90_000;
      const flowController = new AbortController();
      const flowTimeoutId = setTimeout(() => flowController.abort(), flowTimeoutMs);

      let response: Response;
      try {
        // Call analyze-ui with images array + audit_id (optional synth in same invocation)
        response = await fetch(ANALYZE_UI_URL, {
          method: "POST",
          signal: flowController.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            audit_id: auditData.id,
            images: imageUrls,
            project_mission: project.scope === "section" && project.global_mission?.trim()
              ? `Product: ${project.global_mission.trim()}\n\nThis section: ${project.mission}`
              : project.mission,
            project_persona: personaForAnalysis,
            project_constraints: project.constraints,
            project_language: project.language || "English",
            screen_context: cleanScreenContext.trim() || null,
            user_data: userData?.trim() || undefined,
            project_additional_context: additionalContext || undefined,
            ...(flowSynthIds?.length ? { synth_persona_ids: flowSynthIds } : {}),
            ...(provider ? { provider } : {}),
            ...(model ? { model } : {}),
          }),
        });
      } finally {
        clearTimeout(flowTimeoutId);
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 429) {
          const llmErr = (errorData && typeof errorData === "object" && errorData.error)
            ? errorData as LlmErrorBody
            : { error: "rate_limit" } as LlmErrorBody;
          llmErrorToast(llmErr, t, navigate);
          setUploading(false);
          setAnalyzing(null);
          setIsSynthPending(false);
          return;
        }
        if (response.status === 402 && errorData.error === "no_key") {
          // Capture retry so after the user saves a key we re-fire the fetch
          const capturedImageUrls = imageUrls;
          const capturedAuditId = auditData.id;
          setPendingRetry(() => () => {
            void (async () => {
              if (!session) return;
              const retryController = new AbortController();
              const retryTimeoutId = setTimeout(() => retryController.abort(), flowTimeoutMs);
              try {
                const retryResp = await fetch(ANALYZE_UI_URL, {
                  method: "POST",
                  signal: retryController.signal,
                  headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
                  body: JSON.stringify({
                    audit_id: capturedAuditId,
                    images: capturedImageUrls,
                    project_mission: project.scope === "section" && project.global_mission?.trim()
                      ? `Product: ${project.global_mission.trim()}\n\nThis section: ${project.mission}`
                      : project.mission,
                    project_persona: personaForAnalysis,
                    project_constraints: project.constraints,
                    project_language: project.language || "English",
                    screen_context: cleanScreenContext.trim() || null,
                    user_data: userData?.trim() || undefined,
                    project_additional_context: additionalContext || undefined,
                    ...(flowSynthIds?.length ? { synth_persona_ids: flowSynthIds } : {}),
                    ...(provider ? { provider } : {}),
                    ...(model ? { model } : {}),
                  }),
                });
                clearTimeout(retryTimeoutId);
                if (retryResp.ok) {
                  await retryResp.json();
                  toast.success("Flow analysis complete!");
                  void queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });
                }
              } catch { /* ignore retry errors */ } finally {
                clearTimeout(retryTimeoutId);
              }
            })();
          });
          setTrialExhaustedOpen(true);
          setUploading(false);
          setAnalyzing(null);
          setIsSynthPending(false);
          return;
        }
        // Other typed LLM errors (invalid_key, billing_block, provider_error, bad_request)
        if (errorData && typeof errorData === "object" && errorData.error) {
          llmErrorToast(errorData as LlmErrorBody, t, navigate);
          setUploading(false);
          setAnalyzing(null);
          setIsSynthPending(false);
          return;
        }
        throw new Error(errorData.error || "Flow analysis failed");
      }

      // Edge function handles DB update, just consume response
      await response.json();

      toast.success("Flow analysis complete!");

      await queryClient.invalidateQueries({ queryKey: queryKeys.audits(id) });

      // Select the new audit
      const { data: freshAudit } = await fetchAuditRow(auditData.id);

      if (freshAudit && freshAudit.ai_report) {
        const transformedAudit = transformAudit(freshAudit as Record<string, unknown>);
        const signedUrl = storagePaths.length > 0
          ? (await createScreenshotSignedUrl(storagePaths[0], 3600)) || imageUrls[0]
          : imageUrls[0];
        setSelectedAuditSignedUrl(signedUrl);
        setSelectedAudit(transformedAudit);
      }
      setFollowUpAuditId(null);
    } catch (error) {
      console.error("Flow analysis error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to analyze flow");
    } finally {
      setUploading(false);
      setAnalyzing(null);
      setIsSynthPending(false);
    }
  };

  return { handleFlowUpload };
}
