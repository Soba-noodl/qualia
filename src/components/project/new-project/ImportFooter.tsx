import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { ContextFileEntry } from "@/components/context-documents/ContextFileUpload";
import type { SetupMode } from "@/components/project-setup/SetupForkScreen";
import type { LinkEntry } from "@/components/context-documents/DocumentLinkInput";
import type { useNewProjectSubmit } from "./use-new-project-submit";

type Submit = ReturnType<typeof useNewProjectSubmit>;

interface ImportFooterProps {
  importStep: number;
  setImportStep: (step: number) => void;
  setSetupMode: (mode: SetupMode) => void;
  setStep: (step: number) => void;
  importLinks: LinkEntry[];
  setImportLinks: (links: LinkEntry[]) => void;
  importFiles: ContextFileEntry[];
  setImportFiles: (files: ContextFileEntry[]) => void;
  isImportProcessing: boolean;
  fetchDocuments: Submit["fetchDocuments"];
  createProject: Submit["createProject"];
  handleImportContinue: () => void;
  handleImportSubmit: () => void;
}

/** Import flow footer: back / fetch & continue / manual fallback / create. */
const ImportFooter = ({
  importStep,
  setImportStep,
  setSetupMode,
  setStep,
  importLinks,
  setImportLinks,
  importFiles,
  setImportFiles,
  isImportProcessing,
  fetchDocuments,
  createProject,
  handleImportContinue,
  handleImportSubmit,
}: ImportFooterProps) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-shrink-0 justify-between mt-6 pt-5 border-t border-border">
      <Button
        variant="ghost"
        onClick={() => {
          if (importStep === 1) {
            setSetupMode("manual");
            setStep(1);
            setImportLinks([]);
            setImportFiles([]);
          } else {
            setImportStep(1);
          }
        }}
        disabled={isImportProcessing || createProject.isPending}
        className="text-muted-foreground"
      >
        {t("back")}
      </Button>

      {importStep === 1 ? (
        <Button
          onClick={handleImportContinue}
          disabled={
            (importLinks.length === 0 && importFiles.length === 0) ||
            isImportProcessing
          }
          className="bg-primary hover:bg-primary/90"
          aria-busy={isImportProcessing}
        >
          {isImportProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              {fetchDocuments.isPending
                ? t("importFetching")
                : t("importExtracting")}
            </>
          ) : (
            t("importFetchAndContinue")
          )}
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              setSetupMode("manual");
              setStep(1);
            }}
            disabled={createProject.isPending}
            className="text-muted-foreground text-sm"
          >
            {t("setupManualFallback")}
          </Button>
          <Button
            onClick={handleImportSubmit}
            disabled={createProject.isPending}
            className="bg-primary hover:bg-primary/90 glow-purple"
            aria-busy={createProject.isPending}
          >
            {createProject.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              t("createProject")
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ImportFooter;
