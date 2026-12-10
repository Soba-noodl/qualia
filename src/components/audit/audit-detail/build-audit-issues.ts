import { stripCoordinateFromReportText } from "@/lib/strip-report-coordinate-text";
import type { AiReport, Finding, BoundingBox } from "@/types/audit";
import type { MarkerPosition } from "./types";

export type IssueItem = {
  id: string;
  markerIndex: number | null;
  issue: string;
  location: MarkerPosition | null;
  box_2d: BoundingBox | null;
  /** T-079: Figma layer ids the model attributed this issue to. */
  layer_ids: string[] | null;
  isGeneral: boolean;
  engineId: string;
  imageIndex: number | null;
  why_it_matters: string;
  suggestion: string;
};

/**
 * Build flat list of all issues with unique IDs for marker sync.
 * Only localized issues (with valid location) get numbered markers.
 */
export function buildAuditIssues(
  aiReport: Pick<AiReport, "engines" | "accessibility" | "prototype_completeness" | "cross_frame">,
  { isFlowMode, isAutoMode, isPrototypeMode }: { isFlowMode: boolean; isAutoMode: boolean; isPrototypeMode: boolean },
) {
  const engineIds = ["system_logic", "heuristic", "cognitive", "interaction"] as const;
  let localizedIndex = 0;

  // Convert bounding box [ymin, xmin, ymax, xmax] (0-1000 scale) to center position (0-100 %)
  const boxToMarkerPosition = (box: BoundingBox): MarkerPosition | null => {
    if (!box || !Array.isArray(box) || box.length !== 4) return null;
    const [ymin, xmin, ymax, xmax] = box;

    // Validate all values are finite numbers
    if (!box.every((v) => Number.isFinite(v))) return null;

    // Validate box is properly formed (min < max)
    if (ymin >= ymax || xmin >= xmax) return null;

    // Validate values are within 0-1000 range (with some tolerance for edge cases)
    if (ymin < -50 || ymax > 1050 || xmin < -50 || xmax > 1050) return null;

    // Calculate center and convert from 0-1000 to 0-100 percentage
    const centerY = (ymin + ymax) / 2 / 10;
    const centerX = (xmin + xmax) / 2 / 10;

    // Clamp to safe display range (5-95%)
    const clamp = (n: number) => Math.max(5, Math.min(95, n));

    return {
      x: clamp(centerX),
      y: clamp(centerY),
    };
  };

  const issues: IssueItem[] = engineIds.flatMap((engineId) => {
    const findings = aiReport.engines[engineId] || [];
    return findings.map((finding, idx) => {
      const markerPos = boxToMarkerPosition(finding.box_2d ?? null);
      const hasValidLocation = !!markerPos;

      // For flow/auto/prototype mode, get image_index from the finding
      const imageIndex = (isFlowMode || isAutoMode || isPrototypeMode) && typeof finding.image_index === "number"
        ? finding.image_index
        : null;

      return {
        id: `${engineId}-${idx}`,
        // Only assign marker index if localized (has valid bounding box)
        markerIndex: hasValidLocation ? localizedIndex++ : null,
        issue: stripCoordinateFromReportText(finding.issue),
        // Store computed center position for marker rendering
        location: markerPos,
        box_2d: finding.box_2d ?? null,
        // T-079: thread the layer_ids array (plugin path).
        layer_ids: Array.isArray(finding.layer_ids) ? finding.layer_ids : null,
        isGeneral: !hasValidLocation,
        engineId,
        imageIndex, // Which step this issue belongs to (for flow mode)
        why_it_matters: stripCoordinateFromReportText(finding.why_it_matters),
        suggestion: stripCoordinateFromReportText(finding.suggestion),
      };
    });
  });

  // Append accessibility violations that have box_2d so they get pins
  const acc = aiReport.accessibility;
  if (acc) {
    const cf = acc.contrast_failures ?? [];
    const ov = acc.other_violations ?? [];
    cf.forEach((row, idx) => {
      const markerPos = boxToMarkerPosition(row.box_2d);
      if (!markerPos) return;
      const imageIndex = (isFlowMode || isAutoMode || isPrototypeMode) && typeof row.image_index === "number" ? row.image_index : null;
      issues.push({
        id: `accessibility-contrast-${idx}`,
        markerIndex: localizedIndex++,
        issue: stripCoordinateFromReportText(row.element ?? row.element_description ?? ""),
        location: markerPos,
        box_2d: row.box_2d,
        // T-079: accessibility findings don't carry layer_ids today.
        layer_ids: null,
        isGeneral: false,
        engineId: "accessibility",
        imageIndex,
        why_it_matters: "",
        suggestion: "",
      });
    });
    ov.forEach((row, idx) => {
      const markerPos = boxToMarkerPosition(row.box_2d);
      if (!markerPos) return;
      const imageIndex = (isFlowMode || isAutoMode || isPrototypeMode) && typeof row.image_index === "number" ? row.image_index : null;
      issues.push({
        id: `accessibility-other-${idx}`,
        markerIndex: localizedIndex++,
        issue: stripCoordinateFromReportText(row.issue),
        location: markerPos,
        box_2d: row.box_2d,
        layer_ids: null,
        isGeneral: false,
        engineId: "accessibility",
        imageIndex,
        why_it_matters: "",
        suggestion: row.suggestion,
      });
    });
  }

  // Append PC/CF findings for prototype mode (not in aiReport.engines)
  if (isPrototypeMode) {
    for (const [engineId, source] of [
      ["prototype_completeness", aiReport.prototype_completeness],
      ["cross_frame", aiReport.cross_frame],
    ] as [string, { findings?: Finding[] } | null | undefined][]) {
      const findings = source?.findings ?? [];
      findings.forEach((finding, idx) => {
        // For prototype completeness/cross-frame findings, fallback to full-frame box when
        // image_index is present but no specific box was provided by the model.
        const fallbackBox: BoundingBox =
          finding.box_2d ??
          (typeof finding.image_index === "number" ? [0, 0, 1000, 1000] : null);
        const markerPos = boxToMarkerPosition(fallbackBox);
        const hasValidLocation = !!markerPos;
        const imageIndex = typeof finding.image_index === "number" ? finding.image_index : null;
        issues.push({
          id: `${engineId}-${idx}`,
          markerIndex: hasValidLocation ? localizedIndex++ : null,
          issue: stripCoordinateFromReportText(finding.issue),
          location: markerPos,
          box_2d: fallbackBox,
          layer_ids: Array.isArray(finding.layer_ids) ? finding.layer_ids : null,
          isGeneral: !hasValidLocation,
          engineId,
          imageIndex,
          why_it_matters: stripCoordinateFromReportText(finding.why_it_matters),
          suggestion: stripCoordinateFromReportText(finding.suggestion),
        });
      });
    }
  }

  // Spread out markers that would visually stack on top of an earlier marker
  // (same image, centers within COLLISION_THRESHOLD% on both axes). Tries the
  // original position first, then 8 compass directions; picks the first
  // non-colliding spot. Falls back to the original if all are taken.
  const COLLISION_THRESHOLD = 4;
  const COLLISION_STEP = 5;
  const clampPct = (n: number) => Math.max(5, Math.min(95, n));
  for (let i = 1; i < issues.length; i++) {
    const original = issues[i].location;
    if (!original) continue;
    const candidates = [
      original,
      ...Array.from({ length: 8 }, (_, step) => {
        const angle = step * (Math.PI / 4);
        return {
          x: clampPct(original.x + COLLISION_STEP * Math.cos(angle)),
          y: clampPct(original.y + COLLISION_STEP * Math.sin(angle)),
        };
      }),
    ];
    for (const candidate of candidates) {
      const collides = issues.slice(0, i).some((prev) =>
        prev.location &&
        prev.imageIndex === issues[i].imageIndex &&
        Math.abs(prev.location.x - candidate.x) < COLLISION_THRESHOLD &&
        Math.abs(prev.location.y - candidate.y) < COLLISION_THRESHOLD,
      );
      if (!collides) {
        issues[i] = { ...issues[i], location: candidate };
        break;
      }
    }
  }

  return {
    allIssues: issues,
    localizedIssues: issues.filter(i => !i.isGeneral),
    // Flow issues include imageIndex for carousel sync
    flowIssues: issues.map(i => ({
      id: i.id,
      markerIndex: i.markerIndex,
      issue: i.issue,
      location: i.location,
      isGeneral: i.isGeneral,
      engineId: i.engineId,
      imageIndex: i.imageIndex,
    })),
  };
}
