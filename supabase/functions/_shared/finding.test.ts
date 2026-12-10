import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeEngines, normalizeFinding, normalizeFindings } from "./finding.ts";

Deno.test("normalizeFinding: keeps a well-formed finding unchanged", () => {
  const f = {
    issue: "Low contrast CTA",
    why_it_matters: "Users miss it",
    suggestion: "Darken the button",
    principle: "Visibility",
    image_index: 1,
    box_2d: [10, 20, 30, 40] as [number, number, number, number],
    layer_ids: ["1:2"],
  };
  assertEquals(normalizeFinding(f), f);
});

Deno.test("normalizeFinding: keeps extra keys the model added", () => {
  const out = normalizeFinding({ issue: "x", why_it_matters: "y", suggestion: "z", severity: "high" });
  assertEquals((out as unknown as Record<string, unknown>).severity, "high");
});

Deno.test("normalizeFinding: drops findings without issue text", () => {
  assertEquals(normalizeFinding({ why_it_matters: "y", suggestion: "z" }), null);
  assertEquals(normalizeFinding({ issue: "   " }), null);
  assertEquals(normalizeFinding(42), null);
  assertEquals(normalizeFinding(null), null);
});

Deno.test("normalizeFinding: salvages a bare string as the issue", () => {
  assertEquals(normalizeFinding("Button label unclear"), {
    issue: "Button label unclear",
    why_it_matters: "",
    suggestion: "",
  });
});

Deno.test("normalizeFinding: fixes wrongly typed known fields", () => {
  const out = normalizeFinding({
    issue: "x",
    why_it_matters: 5,
    principle: { name: "p" },
    image_index: "2",
    box_2d: [1, 2, 3],
    layer_ids: ["a", 7, "b"],
  });
  assertEquals(out, { issue: "x", why_it_matters: "", suggestion: "", image_index: null, box_2d: null, layer_ids: ["a", "b"] });
});

Deno.test("normalizeFindings: non-list input becomes an empty list", () => {
  assertEquals(normalizeFindings(undefined), { findings: [], dropped: 0 });
  assertEquals(normalizeFindings({ issue: "x" }), { findings: [], dropped: 1 });
});

Deno.test("normalizeEngines: fills missing engines with [] and counts drops", () => {
  const { engines, dropped } = normalizeEngines({
    system_logic: [{ issue: "a", why_it_matters: "", suggestion: "" }, { nope: true }],
    heuristic: "not a list",
  });
  assertEquals(engines.system_logic.length, 1);
  assertEquals(engines.heuristic, []);
  assertEquals(engines.cognitive, []);
  assertEquals(engines.interaction, []);
  assertEquals(dropped, 2);
});

Deno.test("normalizeEngines: throws when the engines block is missing", () => {
  assertThrows(() => normalizeEngines(undefined), Error, "missing the engines block");
  assertThrows(() => normalizeEngines([]), Error, "missing the engines block");
});
