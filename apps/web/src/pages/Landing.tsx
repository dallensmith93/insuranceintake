import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Brain,
  FileStack,
  LineChart,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api } from "@/lib/api";

const features = [
  {
    icon: Brain,
    title: "Structured extraction",
    body: "Plain-language incidents become clean fields, summaries, and missing-data signals you can trust.",
  },
  {
    icon: MessageSquare,
    title: "Smart follow-ups",
    body: "Targeted questions close gaps before claims hit your queue — fewer back-and-forth emails.",
  },
  {
    icon: LineChart,
    title: "Triage-ready routing",
    body: "Urgency, complexity, and risk flags prepare ops for the right next step — not a final decision.",
  },
  {
    icon: FileStack,
    title: "Evidence in context",
    body: "Uploads stay attached with metadata so reviewers see the full picture immediately.",
  },
];

export function Landing() {
  const nav = useNavigate();
  const [starting, setStarting] = useState(false);
  const [startErr, setStartErr] = useState<string | null>(null);

  async function startClaim() {
    setStarting(true);
    setStartErr(null);
    try {
      const c = await api.createClaim();
      nav(`/claim/${c.id}`);
    } catch (e) {
      const fallback =
        "Could not start a claim. From the repo root run pnpm dev (starts API + web). If you use vite preview, keep the API on port 3001.";
      setStartErr(e instanceof Error ? e.message : fallback);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-20 pb-16">
      <section className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-raised/60 px-3 py-1 text-xs text-ink-muted"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Autonomous intake for modern carriers & TPAs
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]"
          >
            Insurance intake that feels{" "}
            <span className="text-accent">effortless</span> — and arrives triage-ready.
          </motion.h1>
          <p className="max-w-xl text-lg text-ink-muted leading-relaxed">
            Claimants describe what happened in their own words. The platform extracts structure,
            surfaces what&apos;s missing, and prepares routing intelligence so your team spends time
            on judgment — not transcription.
          </p>
          {startErr ? (
            <p className="text-sm text-danger max-w-md" role="alert">
              {startErr}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              className="px-6 py-3 text-base"
              loading={starting}
              disabled={starting}
              onClick={() => {
                void startClaim();
              }}
            >
              Start a claim <ArrowRight className="h-4 w-4" />
            </Button>
            <Link to="/internal">
              <Button variant="secondary" className="px-6 py-3 text-base">
                <Users className="h-4 w-4" /> Reviewer workspace
              </Button>
            </Link>
          </div>
          <p className="text-xs text-ink-faint max-w-md">
            Demo environment: data stays on this machine (local SQLite + disk). Use{" "}
            <code className="text-accent/90">pnpm dev</code> so the API is up — that is what makes
            “Start a claim” work. Not a claim approval system; reviewers decide outcomes.
          </p>
        </div>
        <Card glow className="relative overflow-hidden">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                Live flow preview
              </span>
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent">
                MVP
              </span>
            </div>
            <div className="space-y-3 rounded-xl border border-line bg-surface/50 p-4">
              <p className="text-sm text-ink-muted leading-relaxed">
                {`“Rear-ended at a light on Maple & 4th — bumper and sensors damaged, no injuries. Have photos and the other driver’s details.”`}
              </p>
              <div className="flex flex-wrap gap-2">
                {["Auto", "Priority queue", "2 follow-ups", "Evidence attached"].map((t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-surface-muted px-2 py-1 text-[11px] text-ink-muted"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface-overlay p-3">
                <div className="text-[11px] text-ink-faint">Extracted summary</div>
                <p className="mt-1 text-sm text-ink">Low-speed collision at intersection; property damage likely.</p>
              </div>
              <div className="rounded-xl border border-line bg-surface-overlay p-3">
                <div className="text-[11px] text-ink-faint">Triage hint</div>
                <p className="mt-1 text-sm text-ink">Route to auto desk — capture police report # if available.</p>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section className="space-y-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight">Built for operational velocity</h2>
          <p className="mt-2 text-ink-muted">
            Every step is designed to reduce manual intake load while keeping humans in control of
            outcomes.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="h-full">
                <f.icon className="h-8 w-8 text-accent mb-4" strokeWidth={1.25} />
                <h3 className="text-lg font-medium">{f.title}</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">{f.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
