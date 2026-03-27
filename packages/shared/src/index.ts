import { z } from "zod";

export const CLAIM_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_MORE_INFO",
  "ESCALATED",
  "RESOLVED",
] as const;

export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

export const CLAIM_CATEGORIES = [
  "auto",
  "property",
  "liability",
  "workers_comp",
  "health",
  "travel",
  "other",
] as const;

export type ClaimCategory = (typeof CLAIM_CATEGORIES)[number];

export const severityHintSchema = z.enum(["low", "medium", "high", "unknown"]);
export type SeverityHint = z.infer<typeof severityHintSchema>;

export const extractedClaimDataSchema = z.object({
  likelyClaimType: z.string(),
  dateOfIncident: z.string().nullable(),
  location: z.string().nullable(),
  affectedItem: z.string().nullable(),
  summary: z.string(),
  severityHint: severityHintSchema,
  missingDataPoints: z.array(z.string()),
  /** Field keys the model inferred from context (not verbatim from user). */
  inferredFields: z.array(z.string()),
  /** Field keys explicitly supported by user text. */
  directFields: z.array(z.string()),
});

export type ExtractedClaimData = z.infer<typeof extractedClaimDataSchema>;

export const followUpQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  rationale: z.string().optional(),
  relatedField: z.string().optional(),
});

export type FollowUpQuestion = z.infer<typeof followUpQuestionSchema>;

export const followUpAnswerSchema = z.object({
  questionId: z.string(),
  answer: z.string(),
});

export type FollowUpAnswer = z.infer<typeof followUpAnswerSchema>;

export const triageResultSchema = z.object({
  urgency: z.enum(["routine", "priority", "urgent"]),
  complexity: z.enum(["simple", "moderate", "complex"]),
  routingPath: z.string(),
  recommendedNextStep: z.string(),
  riskFlags: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      detail: z.string(),
      severity: z.enum(["info", "watch", "elevate"]),
    })
  ),
  rationale: z.string(),
});

export type TriageResult = z.infer<typeof triageResultSchema>;

export const timelineEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  detail: z.string().optional(),
  actor: z.enum(["system", "claimant", "reviewer"]),
  createdAt: z.string(),
});

export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const claimFileSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  createdAt: z.string(),
});

export type ClaimFileMeta = z.infer<typeof claimFileSchema>;

export const claimSummarySchema = z.object({
  id: z.string(),
  status: z.enum(CLAIM_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
  claimantName: z.string().nullable(),
  claimantEmail: z.string().nullable(),
  claimantPhone: z.string().nullable(),
  incidentDescription: z.string().nullable(),
  claimCategory: z.string().nullable(),
  extractedData: extractedClaimDataSchema.nullable().optional(),
  followUpQuestions: z.array(followUpQuestionSchema).optional(),
  followUpAnswers: z.array(followUpAnswerSchema).optional(),
  triageResult: triageResultSchema.nullable().optional(),
  files: z.array(claimFileSchema).optional(),
});

export type ClaimSummary = z.infer<typeof claimSummarySchema>;
