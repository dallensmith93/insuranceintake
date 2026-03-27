import OpenAI from "openai";
import {
  extractedClaimDataSchema,
  followUpQuestionSchema,
  type ExtractedClaimData,
  type FollowUpQuestion,
} from "@aii/shared";

type Severity = ExtractedClaimData["severityHint"];

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

function heuristicExtract(description: string, category: string | null): ExtractedClaimData {
  const lower = description.toLowerCase();
  const hasDate =
    /\b(20\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/\d{1,2})\b/i.test(
      description
    );
  const hasWhere = /\b(at|on|near|corner|highway|street|rd\.|ave)\b/i.test(description);
  const missing: string[] = [];
  if (!hasDate) missing.push("date_of_incident");
  if (!hasWhere) missing.push("location");
  if (description.length < 40) missing.push("incident_details");

  let likely = category ?? "other";
  if (!category || category === "other") {
    if (/\b(car|vehicle|auto|collision|rear-end|driving)\b/i.test(lower)) likely = "auto";
    else if (/\b(home|house|roof|water damage|fire)\b/i.test(lower)) likely = "property";
    else if (/\b(slip|fall|injury|medical|hospital)\b/i.test(lower)) likely = "liability";
  }

  const summary =
    description.length > 280
      ? `${description.slice(0, 277).trim()}…`
      : description.trim() || "No description provided.";

  const severityHint: Severity = /\b(injury|hospital|fire|total loss|emergency)\b/i.test(
    lower
  )
    ? "high"
    : "medium";

  const directFields: string[] = [];
  if (hasDate) directFields.push("dateOfIncident");
  if (hasWhere) directFields.push("location");

  return extractedClaimDataSchema.parse({
    likelyClaimType: likely,
    dateOfIncident: null,
    location: null,
    affectedItem: null,
    summary,
    severityHint: /\b(injury|fire|emergency)\b/i.test(lower) ? "high" : severityHint,
    missingDataPoints: missing,
    inferredFields: ["likelyClaimType", "severityHint", "summary"],
    directFields,
  });
}

function buildFollowUps(data: ExtractedClaimData, description: string): FollowUpQuestion[] {
  const out: FollowUpQuestion[] = [];
  for (const m of data.missingDataPoints) {
    if (m === "date_of_incident") {
      out.push({
        id: `fu_${m}`,
        question: "What date did the incident occur (or best estimate)?",
        rationale: "A specific date helps route the claim and validate timelines.",
        relatedField: "dateOfIncident",
      });
    } else if (m === "location") {
      out.push({
        id: `fu_${m}`,
        question: "Where did the incident take place (address, intersection, or region)?",
        rationale: "Location is required for jurisdiction and field assignment.",
        relatedField: "location",
      });
    } else if (m === "incident_details") {
      out.push({
        id: `fu_${m}`,
        question: "Can you add a bit more detail about what happened leading up to the incident?",
        rationale: "Additional narrative improves triage accuracy.",
        relatedField: "incidentDescription",
      });
    }
  }
  if (out.length === 0 && description.length < 80) {
    out.push({
      id: "fu_more_context",
      question: "Is there anything else a reviewer should know about damages or parties involved?",
      rationale: "Short descriptions often omit parties and loss types.",
    });
  }
  return out.map((q) => followUpQuestionSchema.parse(q));
}

export async function runExtraction(input: {
  description: string;
  claimCategory: string | null;
  fileNames: string[];
}): Promise<{ extracted: ExtractedClaimData; followUps: FollowUpQuestion[] }> {
  const { description, claimCategory, fileNames } = input;

  if (!openai) {
    const extracted = heuristicExtract(description, claimCategory);
    if (fileNames.length) {
      extracted.directFields = [...new Set([...extracted.directFields, "evidence_files"])];
    }
    const followUps = buildFollowUps(extracted, description);
    return { extracted, followUps };
  }

  const system = `You are an insurance intake assistant. Extract structured fields from the claimant narrative. 
You do NOT determine coverage, fault, or legal outcomes. Mark inferred vs direct: directFields are only for facts clearly stated by the user.
Respond with JSON only matching this shape:
{
  "likelyClaimType": string (one of: auto, property, liability, workers_comp, health, travel, other),
  "dateOfIncident": string | null (ISO date if stated, else null),
  "location": string | null,
  "affectedItem": string | null,
  "summary": string (2-4 sentences, neutral),
  "severityHint": "low"|"medium"|"high"|"unknown",
  "missingDataPoints": string[] (snake_case keys like date_of_incident, location, parties_involved),
  "inferredFields": string[] (field keys you inferred),
  "directFields": string[] (field keys explicitly stated)
}`;

  const user = `Claim category (if any): ${claimCategory ?? "unknown"}
Uploaded file names (metadata only): ${fileNames.join(", ") || "none"}

Incident description:
${description}`;

  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = res.choices[0]?.message?.content;
  if (!raw) {
    const extracted = heuristicExtract(description, claimCategory);
    return { extracted, followUps: buildFollowUps(extracted, description) };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const extracted = heuristicExtract(description, claimCategory);
    return { extracted, followUps: buildFollowUps(extracted, description) };
  }

  const extracted = extractedClaimDataSchema.safeParse(parsed);
  if (!extracted.success) {
    const fallback = heuristicExtract(description, claimCategory);
    return { extracted: fallback, followUps: buildFollowUps(fallback, description) };
  }

  const followUps = buildFollowUps(extracted.data, description);
  return { extracted: extracted.data, followUps };
}
