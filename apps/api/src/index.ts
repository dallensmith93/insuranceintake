import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ClaimStatus, Prisma } from "@prisma/client";
import {
  type ExtractedClaimData,
  type FollowUpAnswer,
  type FollowUpQuestion,
  type TriageResult,
} from "@aii/shared";
import { prisma } from "./lib/prisma.js";
import { claimUploadDir } from "./lib/paths.js";
import { addTimelineEvent } from "./lib/timeline.js";
import { runExtraction } from "./lib/extraction.js";
import { runTriage } from "./lib/triage.js";

const app = new Hono();

/** Allow local dev on both localhost and 127.0.0.1; plus comma-separated CORS_ORIGIN for deployed frontends. */
function corsAllowRequestOrigin(requestOrigin: string | undefined): string | undefined {
  if (!requestOrigin) return undefined;
  try {
    const host = new URL(requestOrigin).hostname;
    if (host === "localhost" || host === "127.0.0.1") return requestOrigin;
  } catch {
    return undefined;
  }
  const extra = (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (extra.includes(requestOrigin)) return requestOrigin;
  return undefined;
}

app.use(
  "/*",
  cors({
    origin: (origin) => corsAllowRequestOrigin(origin),
    credentials: true,
  })
);

function parseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function serializeClaim(claim: {
  id: string;
  status: ClaimStatus;
  createdAt: Date;
  updatedAt: Date;
  claimantName: string | null;
  claimantEmail: string | null;
  claimantPhone: string | null;
  incidentDescription: string | null;
  claimCategory: string | null;
  extractedData: string | null;
  followUpQuestions: string | null;
  followUpAnswers: string | null;
  triageResult: string | null;
  files: { id: string; fileName: string; mimeType: string; sizeBytes: number; createdAt: Date }[];
}) {
  return {
    id: claim.id,
    status: claim.status,
    createdAt: claim.createdAt.toISOString(),
    updatedAt: claim.updatedAt.toISOString(),
    claimantName: claim.claimantName,
    claimantEmail: claim.claimantEmail,
    claimantPhone: claim.claimantPhone,
    incidentDescription: claim.incidentDescription,
    claimCategory: claim.claimCategory,
    extractedData: parseJson<ExtractedClaimData>(claim.extractedData),
    followUpQuestions: parseJson<FollowUpQuestion[]>(claim.followUpQuestions) ?? [],
    followUpAnswers: parseJson<FollowUpAnswer[]>(claim.followUpAnswers) ?? [],
    triageResult: parseJson<TriageResult>(claim.triageResult),
    files: claim.files.map((f) => ({
      id: f.id,
      fileName: f.fileName,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
      createdAt: f.createdAt.toISOString(),
    })),
  };
}

app.get("/api/health", (c) => c.json({ ok: true }));

app.post("/api/claims", async (c) => {
  const claim = await prisma.claim.create({ data: {} });
  await addTimelineEvent(claim.id, {
    type: "claim_created",
    title: "Draft claim opened",
    detail: "Claimant started a new intake.",
    actor: "system",
  });
  const full = await prisma.claim.findUniqueOrThrow({
    where: { id: claim.id },
    include: { files: true },
  });
  return c.json(await serializeClaim(full));
});

app.get("/api/claims", async (c) => {
  const q = c.req.query("q")?.trim();
  const status = c.req.query("status")?.trim();
  const where: Prisma.ClaimWhereInput = {};
  if (status) where.status = status as ClaimStatus;
  if (q) {
    where.OR = [
      { id: { contains: q } },
      { claimantName: { contains: q } },
      { claimantEmail: { contains: q } },
      { incidentDescription: { contains: q } },
    ];
  }
  const rows = await prisma.claim.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: { files: true },
    take: 200,
  });
  return c.json({ claims: await Promise.all(rows.map(serializeClaim)) });
});

app.get("/api/claims/:id", async (c) => {
  const id = c.req.param("id");
  const claim = await prisma.claim.findUnique({
    where: { id },
    include: {
      files: true,
      events: { orderBy: { createdAt: "desc" } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!claim) return c.json({ error: "Not found" }, 404);
  const { events, notes, ...rest } = claim;
  return c.json({
    ...(await serializeClaim(rest)),
    timeline: events.map((e) => ({
      id: e.id,
      type: e.type,
      title: e.title,
      detail: e.detail ?? undefined,
      actor: e.actor as "system" | "claimant" | "reviewer",
      createdAt: e.createdAt.toISOString(),
    })),
    notes: notes.map((n) => ({
      id: n.id,
      body: n.body,
      createdAt: n.createdAt.toISOString(),
    })),
  });
});

const patchBody = z.object({
  claimantName: z.string().optional(),
  claimantEmail: z.string().optional(),
  claimantPhone: z.string().optional(),
  incidentDescription: z.string().optional(),
  claimCategory: z.string().optional(),
  extractedData: z.any().optional(),
  followUpQuestions: z.array(z.any()).optional(),
  followUpAnswers: z.array(z.any()).optional(),
  triageResult: z.any().optional(),
  status: z
    .enum([
      "DRAFT",
      "SUBMITTED",
      "UNDER_REVIEW",
      "NEEDS_MORE_INFO",
      "ESCALATED",
      "RESOLVED",
    ])
    .optional(),
});

app.patch("/api/claims/:id", async (c) => {
  const id = c.req.param("id");
  const body = patchBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.flatten() }, 400);

  const data: Record<string, unknown> = {};
  const b = body.data;
  if (b.claimantName !== undefined) data.claimantName = b.claimantName;
  if (b.claimantEmail !== undefined) data.claimantEmail = b.claimantEmail;
  if (b.claimantPhone !== undefined) data.claimantPhone = b.claimantPhone;
  if (b.incidentDescription !== undefined) data.incidentDescription = b.incidentDescription;
  if (b.claimCategory !== undefined) data.claimCategory = b.claimCategory;
  if (b.extractedData !== undefined) data.extractedData = JSON.stringify(b.extractedData);
  if (b.followUpQuestions !== undefined) data.followUpQuestions = JSON.stringify(b.followUpQuestions);
  if (b.followUpAnswers !== undefined) data.followUpAnswers = JSON.stringify(b.followUpAnswers);
  if (b.triageResult !== undefined) data.triageResult = JSON.stringify(b.triageResult);
  if (b.status !== undefined) {
    data.status = b.status;
    await addTimelineEvent(id, {
      type: "status_change",
      title: `Status updated to ${b.status.replace(/_/g, " ")}`,
      actor: "reviewer",
    });
    if (b.status === "NEEDS_MORE_INFO") {
      await addTimelineEvent(id, {
        type: "notification_mock",
        title: "Information request sent (demo)",
        detail: "Email/SMS: We need a bit more detail to keep this claim moving.",
        actor: "system",
      });
    }
  }

  const claim = await prisma.claim.update({
    where: { id },
    data,
    include: { files: true },
  });
  return c.json(await serializeClaim(claim));
});

app.post("/api/claims/:id/files", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.parseBody();
  const file = body["file"];
  if (!(file instanceof File)) return c.json({ error: "file required" }, 400);

  const buf = Buffer.from(await file.arrayBuffer());
  const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "_");
  const dir = claimUploadDir(id);
  const storedPath = path.join(dir, `${Date.now()}_${safeName}`);
  fs.writeFileSync(storedPath, buf);

  const row = await prisma.claimFile.create({
    data: {
      claimId: id,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: buf.length,
      storedPath,
    },
  });

  await addTimelineEvent(id, {
    type: "evidence_uploaded",
    title: "Evidence uploaded",
    detail: file.name,
    actor: "claimant",
  });

  return c.json({
    id: row.id,
    fileName: row.fileName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    createdAt: row.createdAt.toISOString(),
  });
});

app.get("/api/claims/:id/files/:fileId", async (c) => {
  const { id, fileId } = c.req.param();
  const row = await prisma.claimFile.findFirst({
    where: { id: fileId, claimId: id },
  });
  if (!row || !fs.existsSync(row.storedPath)) return c.json({ error: "Not found" }, 404);
  const buf = fs.readFileSync(row.storedPath);
  return new Response(buf, {
    headers: {
      "Content-Type": row.mimeType,
      "Content-Length": String(buf.length),
      "Content-Disposition": `inline; filename="${encodeURIComponent(row.fileName)}"`,
    },
  });
});

app.post("/api/claims/:id/extract", async (c) => {
  const id = c.req.param("id");
  const claim = await prisma.claim.findUnique({
    where: { id },
    include: { files: true },
  });
  if (!claim) return c.json({ error: "Not found" }, 404);
  const description = claim.incidentDescription ?? "";
  const { extracted, followUps } = await runExtraction({
    description,
    claimCategory: claim.claimCategory,
    fileNames: claim.files.map((f) => f.fileName),
  });

  const updated = await prisma.claim.update({
    where: { id },
    data: {
      extractedData: JSON.stringify(extracted),
      followUpQuestions: JSON.stringify(followUps),
    },
    include: { files: true },
  });

  await addTimelineEvent(id, {
    type: "extraction_complete",
    title: "AI extraction completed",
    detail: "Structured fields generated for review.",
    actor: "system",
  });

  return c.json({
    claim: await serializeClaim(updated),
    extracted,
    followUps,
  });
});

app.post("/api/claims/:id/triage", async (c) => {
  const id = c.req.param("id");
  const claim = await prisma.claim.findUnique({
    where: { id },
    include: { files: true },
  });
  if (!claim) return c.json({ error: "Not found" }, 404);

  const extracted = parseJson<ExtractedClaimData>(claim.extractedData);
  const answers = parseJson<FollowUpAnswer[]>(claim.followUpAnswers) ?? [];

  const triage = await runTriage({
    description: claim.incidentDescription ?? "",
    extracted,
    answers,
    category: claim.claimCategory,
  });

  const updated = await prisma.claim.update({
    where: { id },
    data: { triageResult: JSON.stringify(triage) },
    include: { files: true },
  });

  await addTimelineEvent(id, {
    type: "triage_complete",
    title: "Triage recommendation generated",
    detail: "Operational routing suggestion ready for reviewer.",
    actor: "system",
  });

  return c.json({ claim: await serializeClaim(updated), triage });
});

const submitSchema = z.object({
  followUpAnswers: z
    .array(z.object({ questionId: z.string(), answer: z.string() }))
    .default([]),
});

app.post("/api/claims/:id/submit", async (c) => {
  const id = c.req.param("id");
  const parsed = submitSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  let claim = await prisma.claim.findUnique({ where: { id }, include: { files: true } });
  if (!claim) return c.json({ error: "Not found" }, 404);

  const answers = parsed.data.followUpAnswers;

  if (!claim.triageResult) {
    const extracted = parseJson<ExtractedClaimData>(claim.extractedData);
    const triage = await runTriage({
      description: claim.incidentDescription ?? "",
      extracted,
      answers,
      category: claim.claimCategory,
    });
    claim = await prisma.claim.update({
      where: { id },
      data: {
        followUpAnswers: JSON.stringify(answers),
        triageResult: JSON.stringify(triage),
        status: "SUBMITTED",
      },
      include: { files: true },
    });
    await addTimelineEvent(id, {
      type: "triage_complete",
      title: "Triage recommendation generated",
      detail: "Completed at submission for routing readiness.",
      actor: "system",
    });
  } else {
    claim = await prisma.claim.update({
      where: { id },
      data: {
        followUpAnswers: JSON.stringify(answers),
        status: "SUBMITTED",
      },
      include: { files: true },
    });
  }

  await addTimelineEvent(id, {
    type: "submitted",
    title: "Claim submitted",
    detail: "Intake package sent to operations queue.",
    actor: "claimant",
  });

  await addTimelineEvent(id, {
    type: "notification_mock",
    title: "Notification queued (demo)",
    detail: "Email/SMS: We received your claim and will review shortly.",
    actor: "system",
  });

  return c.json(await serializeClaim(claim));
});

const noteSchema = z.object({ body: z.string().min(1) });

app.post("/api/claims/:id/notes", async (c) => {
  const id = c.req.param("id");
  const parsed = noteSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const note = await prisma.internalNote.create({
    data: { claimId: id, body: parsed.data.body },
  });

  await addTimelineEvent(id, {
    type: "internal_note",
    title: "Internal note added",
    actor: "reviewer",
  });

  return c.json({
    id: note.id,
    body: note.body,
    createdAt: note.createdAt.toISOString(),
  });
});

const port = Number(process.env.PORT ?? 3001);
serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://localhost:${port}`);
});
