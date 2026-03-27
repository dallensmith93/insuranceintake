import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Loader2, Search } from "lucide-react";
import type { ClaimSummary } from "@aii/shared";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

const statuses = [
  "",
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_MORE_INFO",
  "ESCALATED",
  "RESOLVED",
] as const;

function statusLabel(s: string) {
  if (!s) return "All statuses";
  return s.replace(/_/g, " ");
}

export function InternalClaims() {
  const [claims, setClaims] = useState<ClaimSummary[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      void api
        .listClaims({ q: q || undefined, status: status || undefined })
        .then((r) => {
          setClaims(r.claims);
          setErr(null);
        })
        .catch((e: Error) => setErr(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, status]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Claims dashboard</h1>
          <p className="text-sm text-ink-muted mt-1">
            Review intake quality, AI extraction, evidence, and triage recommendations.
          </p>
        </div>
      </div>

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input
            className="pl-10"
            placeholder="Search id, name, email, narrative…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className="rounded-xl border border-line bg-surface-overlay px-4 py-3 text-sm text-ink outline-none focus:ring-2 focus:ring-accent/20"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {statuses.map((s) => (
            <option key={s || "all"} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      </Card>

      {err ? (
        <p className="text-sm text-danger">{err}</p>
      ) : loading && !claims ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : claims && claims.length === 0 ? (
        <Card className="text-center py-16">
          <Inbox className="mx-auto h-10 w-10 text-ink-faint mb-4" />
          <h2 className="text-lg font-medium">No claims match</h2>
          <p className="text-sm text-ink-muted mt-2">
            Start an intake from the product home to see work appear here.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block text-sm text-accent underline-offset-2 hover:underline"
          >
            Open product home
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-ink-faint mb-2">
              <Loader2 className="h-3 w-3 animate-spin" /> Refreshing…
            </div>
          ) : null}
          {claims?.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Link to={`/internal/claim/${c.id}`} className="block no-underline">
                <Card className="hover:border-accent/25 transition cursor-pointer py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-ink-faint truncate">{c.id}</span>
                        <Badge kind={c.status}>{c.status.replace(/_/g, " ")}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-ink line-clamp-2">
                        {c.extractedData?.summary ?? c.incidentDescription ?? "No description yet"}
                      </p>
                      <p className="mt-1 text-xs text-ink-faint">
                        {[c.claimantName, c.claimantEmail].filter(Boolean).join(" · ") || "No contact"}
                      </p>
                    </div>
                    <div className="text-xs text-ink-faint shrink-0">
                      Updated {new Date(c.updatedAt).toLocaleString()}
                    </div>
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
