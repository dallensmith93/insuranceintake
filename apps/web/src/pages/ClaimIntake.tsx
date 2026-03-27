import { motion, AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Loader2,
  Sparkles,
} from "lucide-react";
import type {
  ExtractedClaimData,
  FollowUpAnswer,
  FollowUpQuestion,
  TriageResult,
} from "@aii/shared";
import { CLAIM_CATEGORIES } from "@aii/shared";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";
import type { ClaimDetail } from "@/lib/api";
import { api } from "@/lib/api";

const STEPS = [
  "Incident",
  "Profile & type",
  "Evidence",
  "AI review",
  "Follow-ups",
  "Submit",
];

const catLabel: Record<string, string> = {
  auto: "Auto",
  property: "Property",
  liability: "Liability",
  workers_comp: "Workers' comp",
  health: "Health",
  travel: "Travel",
  other: "Other / unsure",
};

export function ClaimIntake() {
  const { id } = useParams<{ id: string }>();
  const loc = useLocation();
  const nav = useNavigate();
  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [description, setDescription] = useState("");
  const [claimantName, setClaimantName] = useState("");
  const [claimantEmail, setClaimantEmail] = useState("");
  const [claimantPhone, setClaimantPhone] = useState("");
  const [category, setCategory] = useState<string>("other");

  const [extracted, setExtracted] = useState<ExtractedClaimData | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [triage, setTriage] = useState<TriageResult | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const c = await api.getClaim(id);
    setClaim(c);
    setDescription(c.incidentDescription ?? "");
    setClaimantName(c.claimantName ?? "");
    setClaimantEmail(c.claimantEmail ?? "");
    setClaimantPhone(c.claimantPhone ?? "");
    setCategory(c.claimCategory ?? "other");
    if (c.extractedData) setExtracted(c.extractedData);
    if (c.followUpQuestions?.length) setFollowUps(c.followUpQuestions);
    if (c.followUpAnswers?.length) {
      const m: Record<string, string> = {};
      for (const a of c.followUpAnswers) m[a.questionId] = a.answer;
      setAnswers(m);
    }
    setTriage(c.triageResult ?? null);
  }, [id]);

  useEffect(() => {
    void load().catch((e: Error) => setErr(e.message));
  }, [load]);

  useEffect(() => {
    if (step === 4 && followUps.length === 0) setStep(5);
  }, [step, followUps.length]);

  const progress = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);

  async function saveBasics(nextStep?: number) {
    if (!id) return;
    setBusy(true);
    setErr(null);
    try {
      const updated = await api.patchClaim(id, {
        incidentDescription: description,
        claimantName,
        claimantEmail,
        claimantPhone,
        claimCategory: category,
      });
      setClaim((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              timeline: prev.timeline,
              notes: prev.notes,
            }
          : prev
      );
      if (nextStep !== undefined) setStep(nextStep);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function runExtract(nextStep?: number) {
    if (!id) return;
    setBusy(true);
    setErr(null);
    try {
      await api.patchClaim(id, {
        incidentDescription: description,
        claimCategory: category,
      });
      const res = await api.extract(id);
      setExtracted(res.extracted);
      setFollowUps(res.followUps);
      setClaim((prev) =>
        prev
          ? {
              ...prev,
              ...res.claim,
              timeline: prev.timeline,
              notes: prev.notes,
            }
          : prev
      );
      if (nextStep !== undefined) setStep(nextStep);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Extraction failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveExtracted(nextStep?: number) {
    if (!id || !extracted) return;
    setBusy(true);
    setErr(null);
    try {
      const updated = await api.patchClaim(id, { extractedData: extracted });
      setClaim((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              timeline: prev.timeline,
              notes: prev.notes,
            }
          : prev
      );
      if (nextStep !== undefined) setStep(nextStep);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function runTriageStep() {
    if (!id) return;
    setBusy(true);
    setErr(null);
    try {
      await api.patchClaim(id, { extractedData: extracted });
      const res = await api.triage(id);
      setTriage(res.triage);
      setClaim((prev) =>
        prev
          ? {
              ...prev,
              ...res.claim,
              timeline: prev.timeline,
              notes: prev.notes,
            }
          : prev
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Triage failed");
    } finally {
      setBusy(false);
    }
  }

  async function upload(f: File) {
    if (!id) return;
    setBusy(true);
    setErr(null);
    try {
      await api.uploadFile(id, f);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function finalizeSubmit() {
    if (!id) return;
    setBusy(true);
    setErr(null);
    try {
      const followUpAnswers: FollowUpAnswer[] = followUps.map((q) => ({
        questionId: q.id,
        answer: answers[q.id] ?? "",
      }));
      const updated = await api.submit(id, followUpAnswers);
      setClaim((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              timeline: prev.timeline,
              notes: prev.notes,
            }
          : prev
      );
      nav(`/claim/${id}/done`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  if (!id) return null;
  if (!claim) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading intake…
      </div>
    );
  }

  if (claim.status !== "DRAFT" && !loc.pathname.endsWith("/done")) {
    return (
      <Card>
        <p className="text-ink-muted">
          This claim is no longer editable here.{" "}
          <Link className="text-accent underline-offset-2 hover:underline" to="/internal">
            Open in operations
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Claimant intake
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">New claim</h1>
          <p className="text-sm text-ink-muted mt-1 font-mono text-xs">ID {claim.id}</p>
        </div>
        <Badge kind="DRAFT">Draft</Badge>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-ink-faint">
          <span>
            Step {step + 1} / {STEPS.length}
          </span>
          <span>{STEPS[step]}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <motion.div
            className="h-full rounded-full bg-accent"
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
      </div>

      {err ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          {err}
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.25 }}
        >
          {step === 0 && (
            <Card>
              <Textarea
                label="Describe what happened"
                hint="Use your own words. You can refine details later — this helps us understand the situation."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: On Tuesday morning my basement flooded after a pipe burst behind the washer..."
              />
              <div className="mt-6 flex justify-end">
                <Button
                  disabled={description.trim().length < 20 || busy}
                  onClick={() => void saveBasics(1)}
                  loading={busy}
                >
                  Continue <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" value={claimantName} onChange={(e) => setClaimantName(e.target.value)} />
                <Input
                  label="Email"
                  type="email"
                  value={claimantEmail}
                  onChange={(e) => setClaimantEmail(e.target.value)}
                />
                <Input
                  className="sm:col-span-2"
                  label="Phone (optional)"
                  value={claimantPhone}
                  onChange={(e) => setClaimantPhone(e.target.value)}
                />
              </div>
              <div className="mt-6">
                <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">
                  Claim type
                </span>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {CLAIM_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                        category === c
                          ? "border-accent/60 bg-accent/10 text-ink"
                          : "border-line bg-surface-overlay text-ink-muted hover:border-line"
                      }`}
                    >
                      {catLabel[c] ?? c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(0)}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </Button>
                <Button
                  disabled={!claimantName.trim() || !claimantEmail.trim() || busy}
                  onClick={() => void saveBasics(2)}
                  loading={busy}
                >
                  Continue <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-line bg-surface/40 p-6">
                <FileUp className="h-8 w-8 text-accent shrink-0" />
                <div>
                  <h3 className="font-medium">Upload evidence</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Photos, PDFs, or scans. Files stay with this claim for reviewers.
                  </p>
                  <label className="mt-4 inline-flex cursor-pointer">
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void upload(f);
                        e.target.value = "";
                      }}
                    />
                    <span className="rounded-xl border border-line bg-surface-muted px-4 py-2 text-sm hover:bg-surface-overlay">
                      Choose file
                    </span>
                  </label>
                </div>
              </div>
              {claim.files && claim.files.length > 0 ? (
                <ul className="mt-4 space-y-2 text-sm">
                  {claim.files.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center justify-between rounded-lg border border-line px-3 py-2"
                    >
                      <span className="truncate">{f.fileName}</span>
                      <a
                        className="text-accent text-xs shrink-0 ml-2"
                        href={api.fileUrl(id, f.id)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-xs text-ink-faint">No files yet — optional but helpful.</p>
              )}
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={() => setStep(3)}>Continue <ChevronRight className="h-4 w-4" /></Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card>
              {!extracted ? (
                <div className="text-center py-8">
                  <Sparkles className="mx-auto h-10 w-10 text-accent mb-4" />
                  <h3 className="text-lg font-medium">Generate structured intake</h3>
                  <p className="mt-2 text-sm text-ink-muted max-w-md mx-auto">
                    We&apos;ll extract a neutral summary, likely claim type, and missing fields. You can
                    edit everything before continuing — nothing is final until you submit.
                  </p>
                  <Button className="mt-6" loading={busy} onClick={() => void runExtract()}>
                    Run extraction
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="rounded-xl border border-line bg-surface/40 p-4 text-sm text-ink-muted">
                    <span className="text-accent font-medium">Transparency:</span> fields listed under
                    &quot;Inferred&quot; were interpreted from your narrative; &quot;Direct&quot; reflects what you
                    clearly stated.
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Likely claim type"
                      value={extracted.likelyClaimType}
                      onChange={(e) => setExtracted({ ...extracted, likelyClaimType: e.target.value })}
                    />
                    <Input
                      label="Date of incident"
                      value={extracted.dateOfIncident ?? ""}
                      onChange={(e) =>
                        setExtracted({ ...extracted, dateOfIncident: e.target.value || null })
                      }
                    />
                    <Input
                      className="sm:col-span-2"
                      label="Location"
                      value={extracted.location ?? ""}
                      onChange={(e) => setExtracted({ ...extracted, location: e.target.value || null })}
                    />
                    <Input
                      className="sm:col-span-2"
                      label="Affected item / asset"
                      value={extracted.affectedItem ?? ""}
                      onChange={(e) =>
                        setExtracted({ ...extracted, affectedItem: e.target.value || null })
                      }
                    />
                  </div>
                  <Textarea
                    label="Intake summary"
                    value={extracted.summary}
                    onChange={(e) => setExtracted({ ...extracted, summary: e.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs text-ink-faint w-full">Severity hint</span>
                    {(["low", "medium", "high", "unknown"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setExtracted({ ...extracted, severityHint: s })}
                        className={`rounded-lg px-3 py-1.5 text-xs capitalize ${
                          extracted.severityHint === s
                            ? "bg-accent/20 text-accent"
                            : "bg-surface-muted text-ink-muted"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 text-xs">
                    <div>
                      <div className="text-ink-faint uppercase tracking-wider mb-2">Inferred</div>
                      <div className="flex flex-wrap gap-1">
                        {extracted.inferredFields.map((f) => (
                          <span key={f} className="rounded-md bg-surface-muted px-2 py-0.5">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-faint uppercase tracking-wider mb-2">Direct</div>
                      <div className="flex flex-wrap gap-1">
                        {extracted.directFields.map((f) => (
                          <span key={f} className="rounded-md bg-surface-muted px-2 py-0.5">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <Button variant="ghost" onClick={() => setStep(2)}>
                      <ChevronLeft className="h-4 w-4" /> Back
                    </Button>
                    <Button
                      loading={busy}
                      onClick={() => void saveExtracted(followUps.length ? 4 : 5)}
                    >
                      {followUps.length ? "Continue" : "Skip to triage"}{" "}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {step === 4 && (
            <Card>
              <h3 className="text-lg font-medium">A few targeted questions</h3>
              <p className="mt-1 text-sm text-ink-muted">
                These close gaps before your claim reaches the operations team.
              </p>
              <div className="mt-6 space-y-6">
                {followUps.map((q) => (
                  <div key={q.id}>
                    <p className="text-sm font-medium">{q.question}</p>
                    {q.rationale ? (
                      <p className="text-xs text-ink-faint mt-1">{q.rationale}</p>
                    ) : null}
                    <Textarea
                      className="mt-2 min-h-[80px]"
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-8 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(3)}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={() => setStep(5)}>Continue <ChevronRight className="h-4 w-4" /></Button>
              </div>
            </Card>
          )}

          {step === 5 && (
            <Card>
              {!triage ? (
                <div className="text-center py-6">
                  <p className="text-sm text-ink-muted">
                    Generate a preparatory triage recommendation. This does not approve coverage.
                  </p>
                  <Button className="mt-4" loading={busy} onClick={() => void runTriageStep()}>
                    Run triage
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-line p-3">
                      <div className="text-[11px] text-ink-faint uppercase">Urgency</div>
                      <Badge kind={triage.urgency}>{triage.urgency}</Badge>
                    </div>
                    <div className="rounded-xl border border-line p-3">
                      <div className="text-[11px] text-ink-faint uppercase">Complexity</div>
                      <div className="mt-1 text-sm capitalize">{triage.complexity}</div>
                    </div>
                    <div className="rounded-xl border border-line p-3 sm:col-span-1">
                      <div className="text-[11px] text-ink-faint uppercase">Routing</div>
                      <p className="mt-1 text-sm">{triage.routingPath}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-line bg-surface/40 p-4">
                    <div className="text-xs text-ink-faint uppercase">Recommended next step</div>
                    <p className="mt-2 text-sm">{triage.recommendedNextStep}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface/40 p-4">
                    <div className="text-xs text-ink-faint uppercase">Rationale</div>
                    <p className="mt-2 text-sm text-ink-muted">{triage.rationale}</p>
                  </div>
                  {triage.riskFlags.length > 0 ? (
                    <div className="space-y-2">
                      <div className="text-xs text-ink-faint uppercase">Risk flags</div>
                      {triage.riskFlags.map((r) => (
                        <div
                          key={r.code}
                          className="flex gap-2 rounded-lg border border-line px-3 py-2 text-sm"
                        >
                          <AlertTriangle className="h-4 w-4 text-warn shrink-0" />
                          <div>
                            <div className="font-medium">{r.label}</div>
                            <div className="text-ink-muted text-xs">{r.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex justify-between items-center">
                    <Button variant="ghost" onClick={() => setStep(followUps.length ? 4 : 3)}>
                      <ChevronLeft className="h-4 w-4" /> Back
                    </Button>
                    <Button loading={busy} onClick={() => void finalizeSubmit()}>
                      Submit claim <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
