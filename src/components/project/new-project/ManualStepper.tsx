import { Fragment } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { MANUAL_STEPS } from "./constants";

interface ManualStepperProps {
  step: number;
  setStep: (step: number) => void;
}

/** Clickable 4-step progress indicator for the manual flow. */
const ManualStepper = ({ step, setStep }: ManualStepperProps) => {
  const { t } = useLanguage();
  return (
    <div className="flex-shrink-0 mb-3 mt-0 px-4">
      <div className="flex items-start justify-between max-w-md mx-auto">
        {MANUAL_STEPS.map((s, i) => {
          const isReachable = s.number <= step;
          return (
            <Fragment key={s.number}>
              {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: wizard stepper dot with circular badge (w-9 h-9 rounded-full), icon child, step label, aria-current; Button's rectangular h-10 shape and reset of layout would break the stepper visual */}
              <button
                type="button"
                onClick={() => { if (isReachable) setStep(s.number); }}
                disabled={!isReachable}
                className={`flex flex-col items-center gap-1 ${isReachable ? "cursor-pointer" : "cursor-default"}`}
                aria-current={step === s.number ? "step" : undefined}
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium shadow-sm transition-colors ${
                    step >= s.number
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-2 text-muted-foreground"
                  } ${!isReachable ? "opacity-70" : ""}`}
                >
                  <s.icon className="h-4 w-4" />
                </div>
                <span
                  className={`text-[11px] leading-tight text-center transition-colors ${
                    isReachable
                      ? step === s.number
                        ? "text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground"
                      : "text-muted-foreground/70"
                  }`}
                >
                  {t(s.labelKey)}
                </span>
              </button>
              {i < MANUAL_STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 rounded-full mx-2 mt-[17px] transition-colors ${
                    step > s.number ? "bg-primary" : "bg-surface-2"
                  }`}
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default ManualStepper;
