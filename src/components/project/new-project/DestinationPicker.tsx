import { useLanguage } from "@/contexts/LanguageContext";
import type { Destination, Organization } from "./constants";

interface DestinationPickerProps {
  org: Organization;
  destination: Destination;
  setDestination: (destination: Destination) => void;
  showDestPicker: boolean;
  setShowDestPicker: (show: boolean) => void;
}

/** Destination banner (personal vs team) shared by manual step 1 and import review. */
const DestinationPicker = ({ org, destination, setDestination, showDestPicker, setShowDestPicker }: DestinationPickerProps) => {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("destinationLabel")}</p>
      {!showDestPicker ? (
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${
          destination === "team"
            ? "bg-primary/5 border-primary/30"
            : "bg-surface-1 border-border"
        }`}>
          <span className="text-base">{destination === "team" ? "👥" : "🔒"}</span>
          <span className="flex-1 text-sm">
            {destination === "team" && org
              ? t("destinationTeam").replace("{{teamName}}", org.name)
              : t("destinationPersonal")}
          </span>
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: inline underlined text-xs Change link beside the destination label; Button's h-10 padding would break the inline row */}
          <button
            type="button"
            onClick={() => setShowDestPicker(true)}
            className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            {t("destinationChangeLink")}
          </button>
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width list-row option (emoji + label + description, border-b divider) inside a bordered picker; Button's centered h-10 layout would break the row */}
          <button
            type="button"
            onClick={() => { setDestination("personal"); setShowDestPicker(false); }}
            className={`w-full flex items-center gap-3 px-3 py-3 text-left hover:bg-surface-1 transition-colors border-b border-border ${
              destination === "personal" ? "bg-surface-1" : ""
            }`}
          >
            <span>🔒</span>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Personal</p>
              <p className="text-sm font-medium">{t("destinationPersonal")}</p>
            </div>
            {destination === "personal" && <span className="text-primary text-xs">✓</span>}
          </button>
          {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: full-width list-row option (emoji + label + description) with disabled opacity-40 state inside a bordered picker; Button's centered h-10 layout would break the row */}
          <button
            type="button"
            onClick={() => { if (org) { setDestination("team"); setShowDestPicker(false); } }}
            disabled={!org}
            className={`w-full flex items-center gap-3 px-3 py-3 text-left transition-colors ${
              !org ? "opacity-40 cursor-not-allowed" : "hover:bg-surface-1"
            } ${destination === "team" ? "bg-surface-1" : ""}`}
          >
            <span>👥</span>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Team</p>
              <p className="text-sm font-medium">
                {org
                  ? t("destinationTeam").replace("{{teamName}}", org.name)
                  : t("destinationNoTeamHint")}
              </p>
            </div>
            {destination === "team" && <span className="text-primary text-xs">✓</span>}
          </button>
        </div>
      )}
    </div>
  );
};

export default DestinationPicker;
