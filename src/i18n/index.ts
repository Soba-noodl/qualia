/**
 * Centralized translation system, English (en) is the source of truth.
 * Translations are split by domain; this index merges them for the app.
 */

import { common } from "@/i18n/common";
import { dashboard } from "@/i18n/dashboard";
import { project } from "@/i18n/project";
import { upload } from "@/i18n/upload";
import { score } from "@/i18n/score";
import { audit } from "@/i18n/audit";
import { auth } from "@/i18n/auth";
import { personas } from "@/i18n/personas";
import { uploadModal } from "@/i18n/uploadModal";
import { landing } from "@/i18n/landing";
import { analytics } from "@/i18n/analytics";
import { figma } from "@/i18n/figma";
import { flow } from "@/i18n/flow";
import { contextImages } from "@/i18n/contextImages";
import { constraints } from "@/i18n/constraints";
import { presets } from "@/i18n/presets";
import { manualUpload } from "@/i18n/manualUpload";
import { cookie } from "@/i18n/cookie";
import { footer } from "@/i18n/footer";
import { privacy } from "@/i18n/privacy";
import { additionalContext } from "@/i18n/additionalContext";
import { setupFork } from "@/i18n/setupFork";
import { integrations } from "@/i18n/integrations";
import { settings } from "@/i18n/settings";
import { mcpSetup } from "@/i18n/mcpSetup";
import { pluginAuth } from "@/i18n/pluginAuth";
import { about } from "@/i18n/about";
import { terms } from "@/i18n/terms";
import { security } from "@/i18n/security";
import { plugin } from "@/i18n/plugin";
import { contact } from "@/i18n/contact";
import { useCases } from "@/i18n/useCases";
import { teams } from "@/i18n/teams";
import { organizations } from "@/i18n/organizations";
import { faq } from "@/i18n/faq";
import { changelog } from "@/i18n/changelog";
import { showcase } from "@/i18n/showcase";

const domains = [
  common,
  dashboard,
  project,
  upload,
  score,
  audit,
  auth,
  personas,
  uploadModal,
  landing,
  analytics,
  figma,
  flow,
  contextImages,
  constraints,
  presets,
  manualUpload,
  cookie,
  footer,
  privacy,
  additionalContext,
  setupFork,
  integrations,
  settings,
  mcpSetup,
  pluginAuth,
  about,
  terms,
  security,
  plugin,
  contact,
  useCases,
  teams,
  organizations,
  faq,
  changelog,
  showcase,
];

function mergeLang<T extends Record<string, string>>(lang: "en" | "it"): T {
  return Object.assign({}, ...domains.map((d) => d[lang])) as T;
}

export const translations = {
  en: mergeLang("en"),
  it: mergeLang("it"),
} as const;

export type TranslationKey = keyof typeof translations.en;
