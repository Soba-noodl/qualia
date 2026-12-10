/**
 * Shared audit-related types used across components and hooks.
 * This file is the canonical source for types that were previously
 * scattered in component files (e.g. UploadModal.tsx).
 *
 * Includes the shape of an audit row and of the AI report stored in
 * `audits.ai_report`.
 */

// The finding shape is defined once, next to the edge functions that write
// reports and validate every finding before saving (normalizeFinding).
// eslint-disable-next-line no-restricted-imports -- IMPORT-001: type-only import of the shared edge-function contract; no @/ alias reaches supabase/.
import type { Box2d, Finding } from "../../supabase/functions/_shared/finding";
export type { Finding };

export interface UploadPersona {
  id: string;
  name: string;
  description: string;
}

/** WCAG 2.1 accessibility block in the audit output. */
export interface AccessibilityBlock {
  wcag_level: "A" | "AA" | "AAA" | "FAIL";
  contrast_failures: Array<{
    /** Absent on prototype-mode rows, which use element_description instead. */
    element?: string;
    /** Prototype-mode (design-token snapshot) rows describe where the pair appears. */
    element_description?: string;
    ratio: number;
    required: number;
    box_2d: [number, number, number, number] | null;
    image_index?: number | null;
  }>;
  other_violations: Array<{
    issue: string;
    wcag_criterion: string;
    severity: "critical" | "warning";
    suggestion: string;
    box_2d: [number, number, number, number] | null;
    image_index?: number | null;
  }>;
  passed: boolean;
}

export interface SynthUserResult {
  persona_id: string;
  persona_name: string;
  verdict: "PASS" | "FRICTION" | "BLOCKER";
  emotion: "Satisfied" | "Confused" | "Frustrated" | "Anxious";
  diary_entry: string;
  missing_affordance: string;
  next_action: "CLICK" | "TYPE" | "ABANDON";
  reasoning: string;
  zone_detected?: string;
  persona_reaction?: string;
  current_goal?: string;
  primary_focus?: string;
  target_element?: string;
}

export interface SynthUsersBlock {
  critical_finding: string;
  shared_friction: string[];
  results: SynthUserResult[];
}

/** Bounding box: [ymin, xmin, ymax, xmax] on 0–1000 scale. */
export type BoundingBox = Box2d | null;

export interface FlowTransition {
  from_step: number;
  to_step: number;
  issue: string;
  severity: "critical" | "warning" | "ok";
}

export interface FlowAnalysis {
  step_transitions?: FlowTransition[];
  friction_points?: Array<{ step: number; issue: string; why_it_matters?: string; suggestion: string }>;
  missing_steps?: Array<{ after_step: number; what_is_missing: string }>;
}

export interface CrossSession {
  transitions: string;
  consistency: string;
  missing_states: string;
  peak_end: string;
}

export interface DesignSystemBlock {
  components: string;
  color: string;
  typography: string;
  spacing_layout: string;
  interactive_states: string;
  iconography: string;
  microcopy_voice: string;
  verdict: string;
  token_consistency?: string;
  component_library?: string;
}

export interface PrototypeCompleteness {
  score?: number;
  findings?: Finding[];
  dead_ends?: string;
  orphan_screens?: string;
  missing_flows?: string;
  coverage_assessment?: string;
}

export interface AiReport {
  score: number;
  one_big_thing: string;
  /** Set when the audit used Figma node metadata (Deep Figma UI Analysis). */
  deep_figma_ui?: boolean;
  /** Analysis mode: single screen, flow upload, auto-crawl, or prototype crawl. */
  analysis_mode?: "single" | "flow" | "auto" | "prototype";
  step_count?: number;
  /** Figma frame names indexed by screen position — present for plugin audits only. */
  screen_labels?: string[] | null;
  /** Dedicated WCAG 2.1 AA compliance results. Omitted in older reports. */
  accessibility?: AccessibilityBlock;
  sub_scores?: {
    system_logic_score?: number;
    heuristic_score?: number;
    cognitive_score?: number;
    interaction_score?: number;
    prototype_completeness_score?: number;
    cross_frame_score?: number;
  };
  engines: {
    system_logic: Finding[];
    heuristic: Finding[];
    cognitive: Finding[];
    interaction: Finding[];
  };
  /** Synthetic user simulation results. Present only when user requested synth analysis. */
  synth_users?: SynthUsersBlock | null;
  /** True when synth_users was inherited from the original audit (feedback-only re-audit). */
  synth_inherited?: boolean;
  flow_analysis?: FlowAnalysis | null;
  cross_session?: CrossSession | null;
  cross_frame?: {
    score?: number;
    findings?: Finding[];
    transitions?: string;
    consistency?: string;
    missing_states?: string;
    peak_end?: string;
  } | null;
  prototype_completeness?: PrototypeCompleteness | null;
  design_system?: DesignSystemBlock | null;
  /** Prototype-crawl metadata written by figma-prototype-crawl. */
  prototype_meta?: { figma_file_name?: string; [key: string]: unknown } | null;
  /** Debug payload; older prototype audits stored figma_file_name here. */
  debug?: { figma_file_name?: string; [key: string]: unknown } | null;
}

export interface Audit {
  id: string;
  screenshot_url: string;
  flow_images?: string[] | null;
  context_images?: string[] | null;
  ai_report: AiReport | null;
  overall_score: number | null;
  selected_personas: Array<{ name: string; description: string }> | null;
  screen_context: string | null;
  user_data: string | null;
  created_at: string;
  status: "pending" | "processing" | "completed" | "failed";
  error_message?: string | null;
  feedback_rating: number | null;
  feedback_comment: string | null;
  follow_up_audit_id: string | null;
  reaudit_explanation: string | null;
  reaudit_type: 'feedback_only' | 'with_changes' | null;
  reaudit_user_note: string | null;
  source?: string | null;
  ai_provider?: string | null;
  ai_model?: string | null;
  paid_by?: string | null;
  /**
   * T-079: per-frame Figma node maps aligned with the exported PNGs.
   * Present only for plugin audits run after T-079 shipped; null otherwise.
   */
  node_maps?: Array<Array<{ id: string; name: string; type: string; bounds: [number, number, number, number] }>> | null;
  /** T-079: scale factor used by the plugin exportAsync (e.g. 2 / 1.25 / 1). */
  export_scale?: number | null;
}
