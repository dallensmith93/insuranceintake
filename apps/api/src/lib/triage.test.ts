import { describe, it, expect } from "vitest";
import { ruleBasedTriage } from "./triage.js";

describe("ruleBasedTriage", () => {
  it("routes auto category to auto path", () => {
    const r = ruleBasedTriage({
      description: "Minor fender bender in parking lot.",
      extracted: {
        likelyClaimType: "auto",
        dateOfIncident: null,
        location: null,
        affectedItem: null,
        summary: "test",
        severityHint: "low",
        missingDataPoints: [],
        inferredFields: [],
        directFields: [],
      },
      answers: [],
      category: "auto",
    });
    expect(r.routingPath).toContain("Auto");
    expect(r.urgency).toBe("routine");
  });

  it("flags legal language", () => {
    const r = ruleBasedTriage({
      description: "We are hiring an attorney after the accident.",
      extracted: null,
      answers: [],
      category: null,
    });
    expect(r.riskFlags.some((f) => f.code === "LEGAL_MENTION")).toBe(true);
  });

  it("escalates urgency on injury language", () => {
    const r = ruleBasedTriage({
      description: "Passenger went to hospital after the crash.",
      extracted: null,
      answers: [],
      category: "auto",
    });
    expect(r.urgency).toBe("urgent");
  });

  it("flags incomplete intake when many missing fields", () => {
    const r = ruleBasedTriage({
      description: "Something happened.",
      extracted: {
        likelyClaimType: "other",
        dateOfIncident: null,
        location: null,
        affectedItem: null,
        summary: "vague",
        severityHint: "unknown",
        missingDataPoints: ["date_of_incident", "location", "parties"],
        inferredFields: [],
        directFields: [],
      },
      answers: [],
      category: null,
    });
    expect(r.riskFlags.some((f) => f.code === "INCOMPLETE_INTAKE")).toBe(true);
  });
});
