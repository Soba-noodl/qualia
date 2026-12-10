import { Target, Users, Coffee, Zap, Tag, SlidersHorizontal } from "lucide-react";
import type { useMyOrganization } from "@/hooks/use-organizations";

export type ProjectScope = "whole" | "section";
export type ProductSource = "new" | "existing";
export type Destination = "personal" | "team";
export type Organization = ReturnType<typeof useMyOrganization>["data"];

export type NewProjectFormData = {
  name: string;
  productName: string;
  mission: string;
  globalMission: string;
  constraints: string;
  language: string;
};

export type HandleFormChange = (field: string, value: string) => void;

// Define options using translation keys
export const ACCESSIBILITY_OPTIONS = [
  { value: "none", labelKey: "constraintNone" as const },
  { value: "wcag-aa", labelKey: "constraintWcagAA" as const },
  { value: "wcag-aaa", labelKey: "constraintWcagAAA" as const },
  { value: "section-508", labelKey: "constraintSection508" as const },
];

export const PLATFORM_OPTIONS = [
  { value: "desktop", labelKey: "platformDesktop" as const },
  { value: "mobile-web", labelKey: "platformMobileWeb" as const },
  { value: "ios-native", labelKey: "platformIosNative" as const },
  { value: "android-native", labelKey: "platformAndroidNative" as const },
  { value: "tablet", labelKey: "platformTablet" as const },
];

export const DESIGN_SYSTEM_OPTIONS = [
  { value: "none", labelKey: "designSystemCustom" as const },
  { value: "material-3", labelKey: "designSystemMaterial3" as const },
  { value: "apple-hig", labelKey: "designSystemAppleHIG" as const },
  { value: "ant-design", labelKey: "designSystemAntDesign" as const },
  { value: "tailwind-ui", labelKey: "designSystemTailwindUI" as const },
  { value: "bootstrap", labelKey: "designSystemBootstrap" as const },
];

export const ARCHETYPE_PRESETS = [
  {
    id: "average-user",
    titleKey: "presetAverageUserTitle" as const,
    subtitleKey: "presetAverageUserSubtitle" as const,
    nameKey: "presetAverageUserName" as const,
    descriptionKey: "presetAverageUserDescription" as const,
    icon: Coffee,
  },
  {
    id: "power-user",
    titleKey: "presetPowerUserTitle" as const,
    subtitleKey: "presetPowerUserSubtitle" as const,
    nameKey: "presetPowerUserName" as const,
    descriptionKey: "presetPowerUserDescription" as const,
    icon: Zap,
  },
];

export const TOTAL_STEPS = 4;

export const MANUAL_STEPS = [
  { number: 1, labelKey: "stepLabelName" as const, icon: Tag },
  { number: 2, labelKey: "stepLabelMission" as const, icon: Target },
  { number: 3, labelKey: "stepLabelUsers" as const, icon: Users },
  { number: 4, labelKey: "stepLabelDetails" as const, icon: SlidersHorizontal },
];
