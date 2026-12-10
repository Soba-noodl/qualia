import { Label } from "@/components/ui/label";
import { Check } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import PersonaManager, { type Persona } from "@/components/project/PersonaManager";
import { ARCHETYPE_PRESETS } from "./constants";
import type { useNewProjectSubmit } from "./use-new-project-submit";

interface PersonasStepProps {
  personas: Persona[];
  setPersonas: (personas: Persona[]) => void;
  createProject: ReturnType<typeof useNewProjectSubmit>["createProject"];
}

/** Manual step 3: personas (pre-filled with Average User) with quick presets. */
const PersonasStep = ({ personas, setPersonas, createProject }: PersonasStepProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">{t("describePersona")}</p>

      <div className="space-y-3">
        <Label className="text-sm text-muted-foreground">{t("quickPresets")}</Label>
        <div className="grid grid-cols-2 gap-4">
          {ARCHETYPE_PRESETS.map((preset) => {
            const presetName = t(preset.nameKey);
            const presetDescription = t(preset.descriptionKey);
            const isActive = personas.some((p) => p.name === presetName);
            return (
              // eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: persona archetype tile p-4 rounded-lg border-2 with icon+name+description; checkbox indicator inset; Button primitive (h-10 rounded-md) would conflict
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (isActive) {
                    // Deselect: remove this preset's persona from the list
                    const remaining = personas.filter((p) => p.name !== presetName);
                    // Always keep at least one (empty) slot so the form isn't blank
                    setPersonas(remaining.length > 0 ? remaining : [{ name: "", description: "" }]);
                  } else {
                    // Select: replace a blank slot if one exists, otherwise append
                    const blankIndex = personas.findIndex((p) => !p.name.trim() && !p.description.trim());
                    if (blankIndex !== -1) {
                      const next = [...personas];
                      next[blankIndex] = { name: presetName, description: presetDescription };
                      setPersonas(next);
                    } else {
                      setPersonas([...personas, { name: presetName, description: presetDescription }]);
                    }
                  }
                }}
                className={`relative group p-4 rounded-lg border-2 transition-all text-left ${
                  isActive
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border bg-surface-1 hover:border-primary/50 hover:bg-surface-2"
                }`}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <preset.icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-primary"}`} />
                  <span className={`text-sm font-medium transition-colors ${isActive ? "text-primary" : "text-foreground group-hover:text-primary"}`}>
                    {t(preset.titleKey)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{t(preset.subtitleKey)}</p>
                {/* Checkbox indicator */}
                <span
                  className={`absolute right-3 top-3 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                    isActive ? "border-primary bg-primary" : "border-border bg-background"
                  }`}
                >
                  {isActive && <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <PersonaManager personas={personas} onChange={setPersonas} disabled={createProject.isPending} />
    </div>
  );
};

export default PersonasStep;
