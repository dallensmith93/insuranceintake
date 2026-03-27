import { Link, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function ClaimDone() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="mx-auto max-w-lg text-center space-y-8 py-12">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30">
        <CheckCircle2 className="h-8 w-8 text-accent" />
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Claim submitted</h1>
        <p className="mt-3 text-ink-muted text-sm leading-relaxed">
          Your intake package is in the operations queue. In production, you&apos;d receive confirmation
          by email or SMS — here we&apos;ve recorded a demo notification on the claim timeline.
        </p>
        {id ? (
          <p className="mt-4 font-mono text-xs text-ink-faint break-all">Reference: {id}</p>
        ) : null}
      </div>
      <Card>
        <p className="text-sm text-ink-muted">
          Our team uses structured summaries and triage hints to route your claim faster. Final
          decisions are always made by human reviewers.
        </p>
      </Card>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link to="/">
          <Button variant="secondary" className="w-full sm:w-auto">
            Back to product home
          </Button>
        </Link>
        <Link to="/internal">
          <Button className="w-full sm:w-auto">See in operations dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
