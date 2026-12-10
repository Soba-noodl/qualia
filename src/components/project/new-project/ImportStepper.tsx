import { CloudDownload, FileSearch } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface ImportStepperProps {
  importStep: number;
}

/** Progress: Select docs → Review (same 2 steps whether or not tools are connected) */
const ImportStepper = ({ importStep }: ImportStepperProps) => {
  const { t } = useLanguage();

  const importSteps = [
    { number: 1, label: t("importStepSelectDocs"), icon: CloudDownload },
    { number: 2, label: t("importStepReview"), icon: FileSearch },
  ];

  return (
    <div className="flex flex-shrink-0 items-center justify-center mb-5 mt-0">
      {importSteps.map((s, i) => (
        <div key={s.number} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
              importStep >= s.number
                ? "bg-primary text-primary-foreground"
                : "bg-surface-2 text-muted-foreground"
            }`}
          >
            <s.icon className="h-4 w-4" />
          </div>
          {i < importSteps.length - 1 && (
            <div
              className={`w-10 h-0.5 mx-1 transition-colors ${
                importStep > s.number ? "bg-primary" : "bg-surface-2"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export default ImportStepper;
