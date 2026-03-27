import { describe, it, expect } from "vitest";
import {
  extractedClaimDataSchema,
  triageResultSchema,
  followUpQuestionSchema,
} from "./index.js";

describe("shared schemas", () => {
  it("parses extracted claim data", () => {
    const data = extractedClaimDataSchema.parse({
      likelyClaimType: "property",
      dateOfIncident: "2024-06-01",
      location: "Austin, TX",
      affectedItem: "Roof",
      summary: "Hail damage reported.",
      severityHint: "medium",
      missingDataPoints: [],
      inferredFields: ["summary"],
      directFields: ["location"],
    });
    expect(data.likelyClaimType).toBe("property");
  });

  it("parses triage result", () => {
    const t = triageResultSchema.parse({
      urgency: "priority",
      complexity: "moderate",
      routingPath: "Test queue",
      recommendedNextStep: "Assign to desk.",
      riskFlags: [
        {
          code: "TEST",
          label: "Test",
          detail: "Detail",
          severity: "info",
        },
      ],
      rationale: "Rules only.",
    });
    expect(t.riskFlags).toHaveLength(1);
  });

  it("parses follow-up question", () => {
    const q = followUpQuestionSchema.parse({
      id: "fu_1",
      question: "When did this occur?",
      rationale: "Need date",
      relatedField: "dateOfIncident",
    });
    expect(q.id).toBe("fu_1");
  });
});
