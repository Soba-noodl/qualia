import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/contexts/AuthContext";
import EditProjectDialog from "@/components/project/EditProjectDialog";
import type { Project } from "@/services/project.service";
import UploadModal from "@/components/audit/UploadModal";
import type { UploadPersona } from "@/types/audit";
import { ProjectPageHeader, DeleteAuditDialog } from "@/components/project";
import { useLanguage } from "@/contexts/LanguageContext";
import { useProjectViewTour } from "@/hooks/use-product-tour";
import { TourBridge } from "@/components/shared/TourBridge";
import { useProject } from "@/hooks/use-project";
import { useAudits, useCreateAudit, useDeleteAudit } from "@/hooks/use-audits";
import type { Audit } from "@/types/audit";
import { usePersonas } from "@/hooks/use-personas";
import { useProjectSignedUrls } from "@/hooks/use-project-signed-urls";
import { useAnalyzeScreenshot } from "@/hooks/use-analyze-screenshot";
import { useRunSynth } from "@/hooks/use-run-synth";
import { useAdditionalContext } from "@/hooks/use-context-documents";
import { useMyOrganization } from "@/hooks/use-organizations";
import { useTransferProject, useDeleteProject } from "@/hooks/use-projects";
import TransferProjectDialog from "@/components/project/TransferProjectDialog";
import { queryKeys } from "@/lib/query-keys";
import { TrialExhaustedDialog } from "@/components/audit/TrialExhaustedDialog";
import type { AuditSortOption, ReAuditContext } from "@/components/project/project-page/types";
import { useProjectUrlParams } from "@/components/project/project-page/use-project-url-params";
import { useSortedAudits } from "@/components/project/project-page/use-sorted-audits";
import { useProjectAuditRuns } from "@/components/project/project-page/use-project-audit-runs";
import { ProjectPageSkeleton } from "@/components/project/project-page/ProjectPageSkeleton";
import { ProjectToolbar } from "@/components/project/project-page/ProjectToolbar";
import { ProjectMainContent } from "@/components/project/project-page/ProjectMainContent";
import { ProjectAuditDetail } from "@/components/project/project-page/ProjectAuditDetail";
import { ReauditChoiceDialog } from "@/components/project/project-page/ReauditChoiceDialog";
import { DeleteProjectDialog } from "@/components/project/project-page/DeleteProjectDialog";

const Project = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { startTour: startProjectViewTour, destroyTour: destroyProjectViewTour } = useProjectViewTour();

  const { data: projectData, isLoading: projectLoading } = useProject(id);
  const project = projectData ?? null;
  const { data: auditsData = [], isError: auditsIsError, error: auditsError, refetch: refetchAudits } = useAudits(id);
  const { data: personasData } = usePersonas(id);
  const createAudit = useCreateAudit(id ?? "");
  const deleteAuditMutation = useDeleteAudit(id ?? "");

  const { getSignedUrl } = useProjectSignedUrls(auditsData);
  const { analyzeScreenshot: analyzeScreenshotFn, analyzing, setAnalyzing } = useAnalyzeScreenshot(project, t);
  const { data: additionalContext } = useAdditionalContext(id);
  const { data: org } = useMyOrganization();
  const transferProjectMutation = useTransferProject();
  const deleteProjectMutation = useDeleteProject();
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferDirection, setTransferDirection] = useState<"to-team" | "to-personal">("to-team");
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);
  const [selectedAuditSignedUrl, setSelectedAuditSignedUrl] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [auditToDelete, setAuditToDelete] = useState<Audit | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [sortBy, setSortBy] = useState<AuditSortOption>("date-desc");
  const [followUpAuditId, setFollowUpAuditId] = useState<string | null>(null);
  const [isSynthPending, setIsSynthPending] = useState(false);
  const { runSynth } = useRunSynth(setIsSynthPending);
  const [lastFigmaAuditId, setLastFigmaAuditId] = useState<string | null>(null);
  /** When opening modal for re-audit: type, screen goal, and optional user data from the audit we're re-auditing from */
  const [reAuditContext, setReAuditContext] = useState<ReAuditContext | null>(null);
  const [reauditChoiceOpen, setReauditChoiceOpen] = useState(false);
  const [auditForReaudit, setAuditForReaudit] = useState<Audit | null>(null);
  const [trialExhaustedOpen, setTrialExhaustedOpen] = useState(false);
  const [pendingRetry, setPendingRetry] = useState<(() => void) | null>(null);

  const loading = projectLoading;

  // Derived: personas for upload modal
  const personas: UploadPersona[] = useMemo(() => {
    if (personasData && personasData.length > 0) {
      return personasData.map((p) => ({ id: p.id, name: p.name, description: p.description }));
    }
    if (project?.persona) {
      return [{ id: "legacy", name: "Default Persona", description: project.persona }];
    }
    return [];
  }, [personasData, project?.persona]);

  // Redirect if project not found
  useEffect(() => {
    if (!projectLoading && id && project === null) {
      toast.error(t("errorGeneric"));
      navigate("/dashboard");
    }
  }, [projectLoading, id, project, navigate, t]);

  useProjectUrlParams({ id, auditsData, setSelectedAudit, setSelectedAuditSignedUrl });

  // Clear pending flag when user switches to a different audit — the synth run
  // (if any) belongs to the previous audit and shouldn't be displayed on this one.
  useEffect(() => {
    setIsSynthPending(false);
  }, [selectedAudit?.id]);

  // Sync selectedAudit from auditsData when synth analysis completes and merges synth_users into the DB
  useEffect(() => {
    if (!selectedAudit) return;
    const updated = auditsData.find((a) => a.id === selectedAudit.id);
    if (!updated) return;
    const hadSynth = !!(selectedAudit.ai_report as { synth_users?: unknown } | null)?.synth_users;
    const hasSynth = !!(updated.ai_report as { synth_users?: unknown } | null)?.synth_users;
    if (hasSynth && !hadSynth) {
      setSelectedAudit(updated);
      setIsSynthPending(false);
    }
  }, [auditsData, selectedAudit]);

  // openUploadModal state no longer used (auto-open removed, UX-I-DASHBOARD-001)

  // Start project view tour when page loads
  useEffect(() => {
    if (!loading && project) {
      startProjectViewTour();
    }
    return () => destroyProjectViewTour();
  }, [loading, project, startProjectViewTour, destroyProjectViewTour]);
  const sortedAudits = useSortedAudits(auditsData, sortBy);

  const {
    handleProjectDropFiles,
    handleUploadWithPersonas,
    handleFigmaUpload,
    handleFlowUpload,
    handleAutoAudit,
    handlePrototypeCrawl,
    handleRetryAudit,
    handleReauditWithFeedbackOnly,
  } = useProjectAuditRuns({
    id,
    project,
    personas,
    additionalContext,
    createAudit,
    analyzeScreenshotFn,
    setAnalyzing,
    getSignedUrl,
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
    setReauditChoiceOpen,
    setAuditForReaudit,
  });

  const handleUploadClick = () => {
    setUploadModalOpen(true);
  };

  const handleDeleteAuditClick = (e: React.MouseEvent, audit: Audit) => {
    e.stopPropagation();
    setAuditToDelete(audit);
    setDeleteDialogOpen(true);
  };

  const handleDeleteAuditConfirm = async () => {
    if (!auditToDelete) return;
    try {
      await deleteAuditMutation.mutateAsync(auditToDelete);
      toast.success(t("auditDeletedSuccess"));
      setDeleteDialogOpen(false);
      setAuditToDelete(null);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t("errorGeneric"));
    }
  };

  const handleTransferConfirm = async () => {
    if (!project) return;
    const orgId = transferDirection === "to-team" ? (org?.id ?? null) : null;
    try {
      await transferProjectMutation.mutateAsync({ projectId: project.id, orgId });
      toast.success(
        transferDirection === "to-team"
          ? t("projectTransferredToTeam").replace("{{teamName}}", org?.name ?? "")
          : t("projectMadePrivate")
      );
      setTransferDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errorGeneric"));
    }
  };

  const handleDeleteProjectConfirm = async () => {
    if (!project) return;
    try {
      await deleteProjectMutation.mutateAsync(project);
      toast.success(t("projectDeletedSuccess"));
      navigate("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("errorGeneric"));
    }
  };

  if (loading) {
    return <ProjectPageSkeleton />;
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Happy path bridge */}
      <TourBridge
        bridgeName="after_project_view"
        targetSelector='[data-tour="new-audit-button"]'
        label="Upload a screenshot to run your first audit"
        position="bottom"
      />

      {/* Background gradient */}
      <div className="absolute inset-0 pointer-events-none" />

      <ProjectPageHeader
        projectName={project.name}
        onBack={() => navigate("/dashboard")}
        backLabel={t("back")}
      />

      <ProjectToolbar
        project={project}
        org={org}
        userId={user?.id}
        onRequestTransfer={(direction) => {
          setTransferDirection(direction);
          setTransferDialogOpen(true);
        }}
        onRequestDelete={() => setDeleteProjectDialogOpen(true)}
      />

      {/* Main Content */}
      <ProjectMainContent
        project={project}
        personas={personas}
        uploading={uploading}
        onUploadClick={handleUploadClick}
        onDropFiles={handleProjectDropFiles}
        auditsIsError={auditsIsError}
        auditsError={auditsError}
        refetchAudits={refetchAudits}
        auditsData={auditsData}
        sortedAudits={sortedAudits}
        sortBy={sortBy}
        setSortBy={setSortBy}
        getSignedUrl={getSignedUrl}
        analyzing={analyzing}
        setSelectedAudit={setSelectedAudit}
        setSelectedAuditSignedUrl={setSelectedAuditSignedUrl}
        onDeleteAudit={handleDeleteAuditClick}
        onRetryAudit={handleRetryAudit}
        onEdit={() => setEditDialogOpen(true)}
      />

      {/* Audit Detail Modal */}
      <ProjectAuditDetail
        id={id}
        project={project}
        personas={personas}
        auditsData={auditsData}
        selectedAudit={selectedAudit}
        selectedAuditSignedUrl={selectedAuditSignedUrl}
        isSynthPending={isSynthPending}
        lastFigmaAuditId={lastFigmaAuditId}
        runSynth={runSynth}
        setSelectedAudit={setSelectedAudit}
        setSelectedAuditSignedUrl={setSelectedAuditSignedUrl}
        setAuditForReaudit={setAuditForReaudit}
        setReauditChoiceOpen={setReauditChoiceOpen}
      />

      <DeleteAuditDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteAuditConfirm}
        deleting={deleteAuditMutation.isPending}
        title={t("deleteAudit")}
        description={`${t("deleteAuditConfirm")} ${t("deleteAuditWarning")}`}
        cancelLabel={t("cancel")}
        deleteLabel={t("delete")}
        deletingLabel={t("deleting")}
      />

      {/* Edit Project Dialog */}
      {project && (
        <EditProjectDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          project={project as Project}
          onSave={() => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.project(id) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.personas(id) });
          }}
        />
      )}

      {/* Re-audit choice modal */}
      <ReauditChoiceDialog
        open={reauditChoiceOpen}
        auditForReaudit={auditForReaudit}
        uploading={uploading}
        onClose={() => {
          setReauditChoiceOpen(false);
          setAuditForReaudit(null);
        }}
        onFeedbackOnly={handleReauditWithFeedbackOnly}
        onReauditWithChanges={(context, followUpId) => {
          setReAuditContext(context);
          setFollowUpAuditId(followUpId);
          setReauditChoiceOpen(false);
          setAuditForReaudit(null);
          setUploadModalOpen(true);
        }}
      />

      {/* Upload Modal */}
      <UploadModal
        open={uploadModalOpen}
        onOpenChange={(open) => {
          setUploadModalOpen(open);
          if (!open) {
            setReAuditContext(null);
            setFollowUpAuditId(null);
          }
        }}
        personas={personas}
        onUpload={handleUploadWithPersonas}
        onFigmaUpload={handleFigmaUpload}
        onFlowUpload={handleFlowUpload}
        onAutoAudit={handleAutoAudit}
        onPrototypeCrawl={handlePrototypeCrawl}
        uploading={uploading}
        userId={user?.id}
        initialFile={droppedFile}
        onInitialFileClear={() => setDroppedFile(null)}
        initialStep={reAuditContext?.type}
        initialScreenContext={reAuditContext?.screenContext ?? undefined}
        initialUserData={reAuditContext?.userData}
        isReauditFlow={!!reAuditContext}
        initialSynthPersonaIds={reAuditContext?.synthPersonaIds}
      />

      {/* Transfer project dialog */}
      {project && org && (
        <TransferProjectDialog
          open={transferDialogOpen}
          onOpenChange={setTransferDialogOpen}
          project={project}
          direction={transferDirection}
          org={org}
          onConfirm={handleTransferConfirm}
          isPending={transferProjectMutation.isPending}
        />
      )}

      {/* Trial-exhausted / BYOK modal */}
      <TrialExhaustedDialog
        open={trialExhaustedOpen}
        onOpenChange={setTrialExhaustedOpen}
        onSavedKey={() => {
          pendingRetry?.();
          setPendingRetry(null);
        }}
      />

      {/* Delete project dialog */}
      <DeleteProjectDialog
        open={deleteProjectDialogOpen}
        onOpenChange={setDeleteProjectDialogOpen}
        projectName={project?.name}
        isPending={deleteProjectMutation.isPending}
        onConfirm={handleDeleteProjectConfirm}
      />
    </div>
  );
};

export default Project;
