import AuditDetail from "@/components/audit/AuditDetail";
import { toast } from "@/components/ui/sonner";
import { createScreenshotSignedUrl } from "@/services/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Project } from "@/hooks/use-project";
import type { useRunSynth } from "@/hooks/use-run-synth";
import type { Audit, UploadPersona } from "@/types/audit";
import type { AuditRunDeps } from "./types";

interface ProjectAuditDetailProps {
  id: string | undefined;
  project: Project;
  personas: UploadPersona[];
  auditsData: Audit[];
  selectedAudit: Audit | null;
  selectedAuditSignedUrl: string | null;
  isSynthPending: boolean;
  lastFigmaAuditId: string | null;
  runSynth: ReturnType<typeof useRunSynth>["runSynth"];
  setSelectedAudit: AuditRunDeps["setSelectedAudit"];
  setSelectedAuditSignedUrl: AuditRunDeps["setSelectedAuditSignedUrl"];
  setAuditForReaudit: AuditRunDeps["setAuditForReaudit"];
  setReauditChoiceOpen: AuditRunDeps["setReauditChoiceOpen"];
}

/** Audit Detail Modal: the overlay for the selected audit, wired to the page's audit list. */
export function ProjectAuditDetail({
  id,
  project,
  personas,
  auditsData,
  selectedAudit,
  selectedAuditSignedUrl,
  isSynthPending,
  lastFigmaAuditId,
  runSynth,
  setSelectedAudit,
  setSelectedAuditSignedUrl,
  setAuditForReaudit,
  setReauditChoiceOpen,
}: ProjectAuditDetailProps) {
  const { t } = useLanguage();
  const { user } = useAuth();

  if (!(selectedAudit && project && selectedAudit.ai_report && selectedAuditSignedUrl)) return null;

  return (
    <AuditDetail
      audit={{
        ...selectedAudit,
        screenshot_url: selectedAuditSignedUrl,
        /** Storage path for same-screen detection (feedback-only vs reaudit-with-changes); display uses screenshot_url which may be signed */
        screenshot_storage_path: selectedAudit.screenshot_url,
        flow_images: selectedAudit.flow_images,
        context_images: selectedAudit.context_images,
      }}
      aiReport={selectedAudit.ai_report}
      projectContext={{
        name: project.name,
        mission: project.mission,
        persona: selectedAudit.selected_personas && selectedAudit.selected_personas.length > 0
          ? selectedAudit.selected_personas.map(p => `${p.name}: ${p.description}`).join("\n\n")
          : project.persona,
        constraints: project.constraints,
        language: project.language,
      }}
      personas={personas}
      projectId={project.id}
      onClose={() => {
        setSelectedAudit(null);
        setSelectedAuditSignedUrl(null);
      }}
      userId={user?.id}
      onReAuditRequest={() => {
        if (!selectedAudit) return;
        setAuditForReaudit(selectedAudit);
        setSelectedAudit(null);
        setSelectedAuditSignedUrl(null);
        setReauditChoiceOpen(true);
      }}
      onOpenAuditId={async (auditId) => {
        const audit = auditsData.find((a) => a.id === auditId);
        if (!audit) return;
        setSelectedAudit(audit);
        const pathOrUrl = audit.screenshot_url;
        if (!pathOrUrl) {
          setSelectedAuditSignedUrl("/placeholder.svg");
          return;
        }
        if (pathOrUrl.startsWith("http")) {
          setSelectedAuditSignedUrl(pathOrUrl);
          return;
        }
        const signed = await createScreenshotSignedUrl(pathOrUrl, 3600);
        setSelectedAuditSignedUrl(signed ?? "/placeholder.svg");
      }}
      previousAudit={
        selectedAudit.follow_up_audit_id
          ? (auditsData.find(a => a.id === selectedAudit.follow_up_audit_id) ?? null)
          : null
      }
      latestReaudit={(() => {
        if (selectedAudit.follow_up_audit_id) return null;
        const reaudits = auditsData.filter(a => a.follow_up_audit_id === selectedAudit.id);
        if (!reaudits.length) return null;
        return reaudits.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
      })()}
      isSynthPending={isSynthPending}
      onRunSynth={async (personaIds) => {
        if (!selectedAudit || !id) return;
        const result = await runSynth({
          auditId: selectedAudit.id,
          projectId: id,
          personaIds,
          projectLanguage: project?.language,
          screenContext: selectedAudit.screen_context,
        });
        if (!result.ok) {
          const errorKey = result.errorKey ?? "addSynthFailedToast";
          toast.error(t(errorKey));
        }
      }}
      showPluginCTA={!!lastFigmaAuditId && selectedAudit?.id === lastFigmaAuditId}
    />
  );
}
