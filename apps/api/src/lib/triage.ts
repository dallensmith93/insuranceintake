import OpenAI from "openai";
import {
  triageResultSchema,
  type ExtractedClaimData,
  type FollowUpAnswer,
  type TriageResult,
} from "@aii/shared";

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

/** Exported for tests; deterministic triage without model refinement. */
export function ruleBasedTriage(input: {
  description: string;
  extracted: ExtractedClaimData | null;
  answers: FollowUpAnswer[];
  category: string | null;
}): TriageResult {
  const text = `${input.description} ${input.answers.map((a) => a.answer).join(" ")}`.toLowerCase();
  const missing = input.extracted?.missingDataPoints.length ?? 0;
  const riskFlags: TriageResult["riskFlags"] = [];

  if (missing >= 2) {
    riskFlags.push({
      code: "INCOMPLETE_INTAKE",
      label: "Incomplete intake",
      detail: "Key facts are still missing; confirm before routing.",
      severity: "watch",
    });
  }

  if (/\b(lawyer|attorney|sue|lawsuit)\b/i.test(text)) {
    riskFlags.push({
      code: "LEGAL_MENTION",
      label: "Legal involvement mentioned",
      detail: "Escalation to specialist queue may be appropriate.",
      severity: "watch",
    });
  }

  if (/\b(fraud|staged|fake|lie)\b/i.test(text)) {
    riskFlags.push({
      code: "INCONSISTENCY_WATCH",
      label: "Inconsistency watch",
      detail: "Language suggests possible inconsistency — human review recommended.",
      severity: "elevate",
    });
  }

  let urgency: TriageResult["urgency"] = "routine";
  if (/\b(injury|hospital|emergency|fire|urgent)\b/i.test(text)) urgency = "urgent";
  else if (/\b(vehicle undrivable|cannot live|business closed)\b/i.test(text)) urgency = "priority";

  let complexity: TriageResult["complexity"] = "simple";
  if (input.answers.length > 2 || (input.description?.length ?? 0) > 600) complexity = "moderate";
  if (riskFlags.some((r) => r.severity === "elevate")) complexity = "complex";

  const cat = input.extracted?.likelyClaimType ?? input.category ?? "other";
  const routingPath =
    cat === "auto"
      ? "Auto FNOL → field appraiser pool"
      : cat === "property"
        ? "Property desk → desk adjuster"
        : cat === "liability"
          ? "GL intake → liability specialist"
          : "General intake → triage coordinator";

  const recommendedNextStep =
    missing >= 2
      ? "Request remaining facts from claimant; hold routing until intake is complete."
      : riskFlags.some((r) => r.severity === "elevate")
        ? "Assign to senior reviewer for consistency check before external parties."
        : "Assign to standard review queue and attach extracted summary to the file.";

  return triageResultSchema.parse({
    urgency,
    complexity,
    routingPath,
    recommendedNextStep,
    riskFlags,
    rationale:
      "Deterministic rules evaluated missing data, severity language, and category to propose routing. This is preparatory triage only — not a coverage decision.",
  });
}

export async function runTriage(input: {
  description: string;
  extracted: ExtractedClaimData | null;
  answers: FollowUpAnswer[];
  category: string | null;
}): Promise<TriageResult> {
  const base = ruleBasedTriage(input);

  if (!openai) return base;

  const prompt = `Given this preparatory insurance intake (not for coverage decisions), refine urgency, complexity, routingPath (short label), recommendedNextStep (one sentence), and riskFlags (0-3 items with code, label, detail, severity info|watch|elevate). Keep rationale under 2 sentences.
Base JSON: ${JSON.stringify(base)}
Description: ${input.description}
Extracted: ${JSON.stringify(input.extracted)}
Follow-up answers: ${JSON.stringify(input.answers)}`;

  try {
    const res = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.15,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You output JSON only matching keys: urgency, complexity, routingPath, recommendedNextStep, riskFlags, rationale. Same schema as input base.",
        },
        { role: "user", content: prompt },
      ],
    });
    const raw = res.choices[0]?.message?.content;
    if (!raw) return base;
    const parsed = triageResultSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return base;
    return parsed.data;
  } catch {
    return base;
  }
}
