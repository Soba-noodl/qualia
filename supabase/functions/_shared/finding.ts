/**
 * The shape of one audit finding: the single definition shared by the edge
 * functions that write reports and the web app that reads them
 * (`src/types/audit.ts` re-exports these types).
 *
 * Keep this file dependency-free so both Deno and Vite can import it.
 */

/** [ymin, xmin, ymax, xmax] on a 0–1000 scale. */
export type Box2d = [number, number, number, number];

export interface Finding {
  issue: string;
  why_it_matters: string;
  suggestion: string;
  principle?: string;
  /** Which screen of a multi-image audit the finding refers to. */
  image_index?: number | null;
  box_2d?: Box2d | null;
  /**
   * Figma layer ids the model attributes this finding to. Present only on
   * plugin audits with node maps; the web app resolves them to rectangles and
   * falls back to box_2d when they are missing or unresolvable.
   */
  layer_ids?: string[] | null;
}

export const ENGINE_IDS = ["system_logic", "heuristic", "cognitive", "interaction"] as const;
export type EngineId = typeof ENGINE_IDS[number];
export type Engines = Record<EngineId, Finding[]>;

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function nonEmptyString(x: unknown): string | null {
  return typeof x === "string" && x.trim() !== "" ? x : null;
}

/**
 * Coerce one model-produced finding into a `Finding`, or return null when it
 * has no usable `issue` text. Keys the model added beyond the known ones are
 * kept as they are; known keys with the wrong type are fixed or removed.
 */
export function normalizeFinding(x: unknown): Finding | null {
  if (typeof x === "string") {
    const issue = nonEmptyString(x);
    return issue ? { issue, why_it_matters: "", suggestion: "" } : null;
  }
  if (!isRecord(x)) return null;
  const issue = nonEmptyString(x.issue);
  if (!issue) return null;

  const out: Record<string, unknown> = {
    ...x,
    issue,
    why_it_matters: typeof x.why_it_matters === "string" ? x.why_it_matters : "",
    suggestion: typeof x.suggestion === "string" ? x.suggestion : "",
  };

  if ("principle" in x && typeof x.principle !== "string") delete out.principle;

  if ("image_index" in x) {
    const i = x.image_index;
    if (i !== null && !(typeof i === "number" && Number.isInteger(i) && i >= 0)) out.image_index = null;
  }

  if ("box_2d" in x) {
    const b = x.box_2d;
    const valid = Array.isArray(b) && b.length === 4 && b.every((n) => typeof n === "number" && Number.isFinite(n));
    if (!valid) out.box_2d = null;
  }

  if ("layer_ids" in x) {
    const l = x.layer_ids;
    out.layer_ids = Array.isArray(l) ? l.filter((s): s is string => typeof s === "string") : null;
  }

  return out as unknown as Finding;
}

/** Normalize a list of findings; anything that is not a list becomes []. */
export function normalizeFindings(x: unknown): { findings: Finding[]; dropped: number } {
  if (!Array.isArray(x)) return { findings: [], dropped: x == null ? 0 : 1 };
  const findings: Finding[] = [];
  for (const item of x) {
    const f = normalizeFinding(item);
    if (f) findings.push(f);
  }
  return { findings, dropped: x.length - findings.length };
}

/**
 * Normalize the four-engine block. Throws when the model returned no engines
 * object at all: that report is unusable and the audit should fail loudly
 * rather than be saved as an empty "completed" audit.
 */
export function normalizeEngines(x: unknown): { engines: Engines; dropped: number } {
  if (!isRecord(x)) throw new Error("AI response is missing the engines block");
  let dropped = 0;
  const engines = {} as Engines;
  for (const id of ENGINE_IDS) {
    const r = normalizeFindings(x[id]);
    engines[id] = r.findings;
    dropped += r.dropped;
  }
  return { engines, dropped };
}
