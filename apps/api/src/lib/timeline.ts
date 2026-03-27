import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma.js";

export async function addTimelineEvent(
  claimId: string,
  data: { type: string; title: string; detail?: string; actor: "system" | "claimant" | "reviewer" }
) {
  await prisma.timelineEvent.create({
    data: {
      claimId,
      type: data.type,
      title: data.title,
      detail: data.detail,
      actor: data.actor,
    },
  });
}

export function timelineSelect(): Prisma.TimelineEventSelect {
  return {
    id: true,
    type: true,
    title: true,
    detail: true,
    actor: true,
    createdAt: true,
  };
}
