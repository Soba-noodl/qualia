import { createScreenshotSignedUrl } from "@/services/storage.service";
import ProjectContextCard from "@/components/project/ProjectContextCard";
import { ProjectUploadZone, ProjectAuditsList } from "@/components/project";
import { ErrorState } from "@/components/ui/error-state";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Project } from "@/hooks/use-project";
import type { Audit, UploadPersona } from "@/types/audit";
import type { AuditRunDeps, AuditSortOption } from "./types";

interface ProjectMainContentProps {
  project: Project;
  personas: UploadPersona[];
  uploading: boolean;
  onUploadClick: () => void;
  onDropFiles: (files: FileList | File[]) => void;
  auditsIsError: boolean;
  auditsError: unknown;
  refetchAudits: () => Promise<unknown>;
  auditsData: Audit[];
  sortedAudits: Audit[];
  sortBy: AuditSortOption;
  setSortBy: (value: AuditSortOption) => void;
  getSignedUrl: (path: string) => string;
  analyzing: string | null;
  setSelectedAudit: AuditRunDeps["setSelectedAudit"];
  setSelectedAuditSignedUrl: AuditRunDeps["setSelectedAuditSignedUrl"];
  onDeleteAudit: (e: React.MouseEvent, audit: Audit) => void;
  onRetryAudit: (audit: Audit) => (e: React.MouseEvent) => void;
  onEdit: () => void;
}

/** Upload zone, audits list, and project context sidebar. */
export function ProjectMainContent({
  project,
  personas,
  uploading,
  onUploadClick,
  onDropFiles,
  auditsIsError,
  auditsError,
  refetchAudits,
  auditsData,
  sortedAudits,
  sortBy,
  setSortBy,
  getSignedUrl,
  analyzing,
  setSelectedAudit,
  setSelectedAuditSignedUrl,
  onDeleteAudit,
  onRetryAudit,
  onEdit,
}: ProjectMainContentProps) {
  const { t } = useLanguage();

  return (
    <main id="main-content" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
      <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Main Audits Area — show first on mobile */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6 order-1 lg:order-2">
          <ProjectUploadZone
            uploading={uploading}
            onClick={onUploadClick}
            uploadLabel={t("uploadScreenshots")}
            uploadingLabel={t("analyzingUpload")}
            idleHint={t("dragAndDropHint")}
            uploadingHint={t("analyzingUploadHint")}
            dataTour="new-audit-button"
            onDropFiles={onDropFiles}
          />

          {auditsIsError ? (
            <ErrorState
              message={auditsError instanceof Error ? auditsError.message : "Couldn't load audits"}
              onRetry={() => void refetchAudits()}
            />
          ) : (
            <ProjectAuditsList
              audits={auditsData}
              sortedAudits={sortedAudits}
              sortBy={sortBy}
              onSortChange={setSortBy}
              getSignedUrl={getSignedUrl}
              analyzingAuditId={analyzing}
              onSelectAudit={async (audit) => {
                setSelectedAudit(audit);
                // Always fetch a fresh signed URL when opening so we never show an expired or stale URL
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
              onDeleteAudit={onDeleteAudit}
              onRetryAudit={onRetryAudit}
              allAudits={auditsData}
              t={t}
            />
          )}
        </div>

        {/* Project Context Sidebar — below audits on mobile, left column on desktop */}
        <div className="lg:col-span-1 order-2 lg:order-1" data-tour="project-context-card">
          <ProjectContextCard
            project={{ ...project, scope: project.scope as "whole" | "section" }}
            personas={personas}
            onEdit={onEdit}
          />
        </div>
      </div>
    </main>
  );
}
