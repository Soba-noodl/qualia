import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import ContextFileUpload, { type ContextFileEntry } from "@/components/context-documents/ContextFileUpload";
import { DocumentLinkInput, type LinkEntry } from "@/components/context-documents/DocumentLinkInput";
import type { NewProjectForm } from "./use-new-project-form";

interface ImportSelectDocsStepProps {
  importFiles: ContextFileEntry[];
  setImportFiles: (files: ContextFileEntry[]) => void;
  setImportLinks: (links: LinkEntry[]) => void;
  isImportProcessing: boolean;
  hasAnyConnection: boolean;
  initiateOAuth: NewProjectForm["initiateOAuth"];
}

/** Import step 1: select documents (upload and/or connect + links — always shown). */
const ImportSelectDocsStep = ({
  importFiles,
  setImportFiles,
  setImportLinks,
  isImportProcessing,
  hasAnyConnection,
  initiateOAuth,
}: ImportSelectDocsStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="text-base font-medium">
          {t("importSelectDocsTitle")}
        </Label>
        <p className="text-sm text-muted-foreground">
          {t("importSelectDocsDesc")}
        </p>
      </div>

      {/* Local file upload (always available) */}
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground mb-1">
          {t("additionalContextDesc")}
        </p>
        <ContextFileUpload
          files={importFiles}
          onChange={setImportFiles}
          disabled={isImportProcessing}
        />
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 py-2">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">
          {t("linkInputOr")}
        </span>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* Optional: connect tools and add links */}
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          {t("importConnectToolsOptional")}
        </p>
        {hasAnyConnection ? (
          <>
            <DocumentLinkInput
              maxLinks={5}
              onLinksChange={setImportLinks}
              showFetchButton={false}
              showConnectionStatus={true}
              disabled={isImportProcessing}
              returnTo="new-project-import"
            />
          </>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => initiateOAuth.mutate({ provider: "drive", returnTo: "new-project-import" })}
              disabled={initiateOAuth.isPending}
            >
              {initiateOAuth.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              {t("integrationConnectDrive")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => initiateOAuth.mutate({ provider: "notion", returnTo: "new-project-import" })}
              disabled={initiateOAuth.isPending}
            >
              {initiateOAuth.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : null}
              {t("integrationConnectNotion")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportSelectDocsStep;
