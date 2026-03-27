import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  FileText,
  Loader2,
  StickyNote,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ClaimDetail } from "@/lib/api";
import { api } from "@/lib/api";

const STATUS_OPTIONS = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_MORE_INFO",
  "ESCALATED",
  "RESOLVED",
] as const;

const HANDOFF_SNIPPETS = [
  "Called claimant — awaiting police report #.",
  "Desk review scheduled; no field visit yet.",
  "Reviewed evidence on file; follow up if additional photos arrive.",
  "See triage flags — consider senior review before external parties.",
] as const;

export function InternalClaimDetail() {
  const { id } = useParams<{ id: string }>();
  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    if (!id) return;
    const c = await api.getClaim(id);
    setClaim(c);
  }

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    void refresh()
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function setStatus(s: (typeof STATUS_OPTIONS)[number]) {
    if (!id) return;
    setBusy(true);
    try {
      await api.patchClaim(id, { status: s });
      await refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function addNote() {
    if (!id || !note.trim()) return;
    setBusy(true);
    try {
      await api.addNote(id, note.trim());
      setNote("");
      await refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Note failed");
    } finally {
      setBusy(false);
    }
  }

  if (!id) return null;
  if (loading || !claim) {
    return (
      <div className="space-y-8 animate-pulse">
        <Skeleton className="h-4 w-32" />
        <div className="flex justify-between gap-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 space-y-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </Card>
          <Card className="space-y-4">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-16 w-full" />
          </Card>
        </div>
        <div className="flex min-h-[120px] items-center justify-center gap-2 text-ink-muted text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading claim…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          to="/internal"
          className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> All claims
        </Link>
      </div>

      {err ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {err}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Claim detail</h1>
          <p className="font-mono text-xs text-ink-faint mt-2 break-all">{claim.id}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge kind={claim.status}>{claim.status.replace(/_/g, " ")}</Badge>
          <select
            disabled={busy}
            className="rounded-xl border border-line bg-surface-overlay px-3 py-2 text-sm"
            value={claim.status}
            onChange={(e) =>
              void setStatus(e.target.value as (typeof STATUS_OPTIONS)[number])
            }
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Set: {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <User className="h-4 w-4 text-accent" /> Claimant
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-ink-faint text-xs uppercase">Name</div>
              <div>{claim.claimantName ?? "—"}</div>
            </div>
            <div>
              <div className="text-ink-faint text-xs uppercase">Email</div>
              <div>{claim.claimantEmail ?? "—"}</div>
            </div>
            <div>
              <div className="text-ink-faint text-xs uppercase">Phone</div>
              <div>{claim.claimantPhone ?? "—"}</div>
            </div>
            <div>
              <div className="text-ink-faint text-xs uppercase">Category</div>
              <div className="capitalize">{claim.claimCategory?.replace(/_/g, " ") ?? "—"}</div>
            </div>
          </div>
          <div>
            <div className="text-ink-faint text-xs uppercase mb-2">Incident narrative</div>
            <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-wrap">
              {claim.incidentDescription ?? "—"}
            </p>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText className="h-4 w-4 text-accent" /> Evidence
          </div>
          {claim.files && claim.files.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {claim.files.map((f) => (
                <li key={f.id} className="flex justify-between gap-2">
                  <span className="truncate">{f.fileName}</span>
                  <a
                    href={api.fileUrl(claim.id, f.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent text-xs shrink-0"
                  >
                    Open
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-ink-faint">No files uploaded.</p>
          )}
        </Card>
      </div>

      {claim.extractedData ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-medium">AI extraction</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <div className="text-xs text-ink-faint uppercase">Summary</div>
              <p className="mt-1 text-ink-muted">{claim.extractedData.summary}</p>
            </div>
            <div>
              <div className="text-xs text-ink-faint uppercase">Likely type</div>
              <p className="mt-1 capitalize">{claim.extractedData.likelyClaimType}</p>
            </div>
            <div>
              <div className="text-xs text-ink-faint uppercase">Severity hint</div>
              <Badge kind={claim.extractedData.severityHint}>
                {claim.extractedData.severityHint}
              </Badge>
            </div>
            <div>
              <div className="text-xs text-ink-faint uppercase">Missing at extraction</div>
              <p className="mt-1 text-ink-muted">
                {claim.extractedData.missingDataPoints.join(", ") || "None flagged"}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {claim.followUpQuestions && claim.followUpQuestions.length > 0 ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-medium">Follow-up Q&amp;A</h2>
          <ul className="space-y-4">
            {claim.followUpQuestions.map((q) => {
              const ans = claim.followUpAnswers?.find((a) => a.questionId === q.id);
              return (
                <li key={q.id} className="border-b border-line pb-4 last:border-0">
                  <p className="text-sm font-medium">{q.question}</p>
                  <p className="mt-2 text-sm text-ink-muted whitespace-pre-wrap">
                    {ans?.answer?.trim() ? ans.answer : "—"}
                  </p>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      {claim.triageResult ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-medium">Triage recommendation</h2>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div>
              <div className="text-xs text-ink-faint uppercase">Urgency</div>
              <Badge kind={claim.triageResult.urgency}>{claim.triageResult.urgency}</Badge>
            </div>
            <div>
              <div className="text-xs text-ink-faint uppercase">Complexity</div>
              <p className="mt-1 capitalize">{claim.triageResult.complexity}</p>
            </div>
            <div className="sm:col-span-1">
              <div className="text-xs text-ink-faint uppercase">Routing</div>
              <p className="mt-1">{claim.triageResult.routingPath}</p>
            </div>
          </div>
          <p className="text-sm text-ink-muted">{claim.triageResult.recommendedNextStep}</p>
          {claim.triageResult.riskFlags.length > 0 ? (
            <div className="space-y-2">
              {claim.triageResult.riskFlags.map((r) => (
                <div key={r.code} className="flex gap-2 rounded-lg border border-line p-3 text-sm">
                  <AlertTriangle className="h-4 w-4 text-warn shrink-0" />
                  <div>
                    <div className="font-medium">{r.label}</div>
                    <div className="text-xs text-ink-muted">{r.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <p className="text-xs text-ink-faint">{claim.triageResult.rationale}</p>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Clock className="h-4 w-4 text-accent" /> Timeline
          </div>
          {claim.timeline.length === 0 ? (
            <p className="text-xs text-ink-faint">No events yet.</p>
          ) : (
            <ul className="space-y-3">
              {claim.timeline.map((e) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border-l-2 border-line pl-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{e.title}</span>
                    <span className="text-[10px] uppercase text-ink-faint">{e.actor}</span>
                  </div>
                  {e.detail ? <p className="text-xs text-ink-muted mt-1">{e.detail}</p> : null}
                  <p className="text-[10px] text-ink-faint mt-1">
                    {new Date(e.createdAt).toLocaleString()}
                  </p>
                </motion.li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <StickyNote className="h-4 w-4 text-accent" /> Internal notes
          </div>
          <p className="text-[11px] text-ink-faint">Quick handoff lines — tap to append, edit, then add.</p>
          <div className="flex flex-wrap gap-2">
            {HANDOFF_SNIPPETS.map((s) => (
              <button
                key={s}
                type="button"
                className="rounded-lg border border-line bg-surface-overlay px-2.5 py-1.5 text-left text-[11px] text-ink-muted transition hover:border-accent/30 hover:text-ink"
                onClick={() =>
                  setNote((prev) => {
                    const next = prev.trim() ? `${prev.trim()}\n${s}` : s;
                    return next;
                  })
                }
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Handoff context for the next reviewer…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button loading={busy} onClick={() => void addNote()}>
              Add
            </Button>
          </div>
          {claim.notes.length === 0 ? (
            <p className="text-xs text-ink-faint">No internal notes.</p>
          ) : (
            <ul className="space-y-3">
              {claim.notes.map((n) => (
                <li key={n.id} className="rounded-lg border border-line p-3 text-sm text-ink-muted">
                  {n.body}
                  <div className="text-[10px] text-ink-faint mt-2">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
