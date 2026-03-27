import type {
  ClaimSummary,
  ExtractedClaimData,
  FollowUpAnswer,
  FollowUpQuestion,
  TriageResult,
} from "@aii/shared";

function apiBase(): string {
  const raw = import.meta.env.VITE_API_BASE_URL?.trim() ?? "";
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

const base = apiBase();

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch (e) {
    const hint =
      base === ""
        ? " Start the stack with pnpm dev (API + web), or run the API on port 3001. Preview needs the API running too."
        : ` Check VITE_API_BASE_URL (${base}) and CORS on the API.`;
    throw new Error(
      e instanceof TypeError && e.message === "Failed to fetch"
        ? `Could not reach the claims API.${hint}`
        : e instanceof Error
          ? e.message
          : "Network error"
    );
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: unknown };
    const msg =
      typeof err.error === "string"
        ? err.error
        : err.error !== undefined && typeof err.error === "object"
          ? JSON.stringify(err.error)
          : res.statusText;
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export type ClaimDetail = ClaimSummary & {
  timeline: {
    id: string;
    type: string;
    title: string;
    detail?: string;
    actor: "system" | "claimant" | "reviewer";
    createdAt: string;
  }[];
  notes: { id: string; body: string; createdAt: string }[];
};

export const api = {
  health: () => req<{ ok: boolean }>("/api/health"),
  createClaim: () => req<ClaimSummary>("/api/claims", { method: "POST" }),
  listClaims: (params?: { q?: string; status?: string }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.status) sp.set("status", params.status);
    const q = sp.toString();
    return req<{ claims: ClaimSummary[] }>(`/api/claims${q ? `?${q}` : ""}`);
  },
  getClaim: (id: string) => req<ClaimDetail>(`/api/claims/${id}`),
  patchClaim: (id: string, body: Record<string, unknown>) =>
    req<ClaimSummary>(`/api/claims/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  uploadFile: async (claimId: string, file: File) => {
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch(`${base}/api/claims/${claimId}/files`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{
      id: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      createdAt: string;
    }>;
  },
  fileUrl: (claimId: string, fileId: string) =>
    `${apiBase()}/api/claims/${claimId}/files/${fileId}`,
  extract: (id: string) =>
    req<{ claim: ClaimSummary; extracted: ExtractedClaimData; followUps: FollowUpQuestion[] }>(
      `/api/claims/${id}/extract`,
      { method: "POST" }
    ),
  triage: (id: string) =>
    req<{ claim: ClaimSummary; triage: TriageResult }>(`/api/claims/${id}/triage`, {
      method: "POST",
    }),
  submit: (id: string, followUpAnswers: FollowUpAnswer[]) =>
    req<ClaimSummary>(`/api/claims/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ followUpAnswers }),
    }),
  addNote: (id: string, body: string) =>
    req<{ id: string; body: string; createdAt: string }>(`/api/claims/${id}/notes`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
};
