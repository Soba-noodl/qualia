import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeftRight, Lock, Users, Trash2 } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { canManageProject } from "@/lib/permissions";
import { OwnerBadge } from "@/components/project/OwnerBadge";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Project } from "@/hooks/use-project";
import type { ProjectOrg } from "./types";

interface ProjectToolbarProps {
  project: Project;
  org: ProjectOrg;
  userId: string | undefined;
  onRequestTransfer: (direction: "to-team" | "to-personal") => void;
  onRequestDelete: () => void;
}

/** Breadcrumb, visibility pill, owner badge, and the move/make-private/delete actions. */
export function ProjectToolbar({ project, org, userId, onRequestTransfer, onRequestDelete }: ProjectToolbarProps) {
  const { t } = useLanguage();

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-4">
      <div className="flex items-center justify-between gap-4">
        {/* Left: breadcrumb + visibility pill */}
        <div className="flex items-center gap-2 min-w-0">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/dashboard">{t("dashboard")}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{project.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {project.org_id ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
              <Users className="h-3 w-3" />
              {org?.name}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted/50 text-muted-foreground border border-border shrink-0">
              <Lock className="h-3 w-3" />
              {t("togglePersonal")}
            </span>
          )}
          {project.org_id && (
            <>
              <div className="w-px h-3 bg-border mx-1" />
              <OwnerBadge userId={project.user_id} size="sm" />
            </>
          )}
        </div>

        {/* Right: action buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {!project.org_id ? (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 text-primary/80 border-primary/20 hover:bg-primary/10 hover:text-primary"
              disabled={!org}
              title={!org ? t("noTeamMoveDisabled") : undefined}
              onClick={() => onRequestTransfer("to-team")}
            >
              <ArrowLeftRight className="h-3 w-3" />
              {t("moveToTeam")}
            </Button>
          ) : canManageProject(userId, project.user_id, org?.owner_id) ? (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 text-amber-500/80 border-amber-500/20 hover:bg-amber-500/10 hover:text-amber-500"
              onClick={() => onRequestTransfer("to-personal")}
            >
              <Lock className="h-3 w-3" />
              {t("makePrivate")}
            </Button>
          ) : null}
          {canManageProject(
            userId,
            project.user_id,
            project.org_id ? org?.owner_id : undefined
          ) && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 text-red-400/70 border-destructive/20 hover:bg-destructive/10 hover:text-red-400"
              onClick={onRequestDelete}
            >
              <Trash2 className="h-3 w-3" />
              {t("deleteProject")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
