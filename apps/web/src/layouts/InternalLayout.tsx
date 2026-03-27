import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

const SESSION_KEY = "aii_internal_ok";

function configuredPin(): string | undefined {
  const v = import.meta.env.VITE_INTERNAL_PIN;
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

export function InternalLayout() {
  const [gate, setGate] = useState<"loading" | "locked" | "open">("loading");
  const [input, setInput] = useState("");
  const [attemptErr, setAttemptErr] = useState(false);

  useEffect(() => {
    const pin = configuredPin();
    if (!pin) setGate("open");
    else setGate(sessionStorage.getItem(SESSION_KEY) === "1" ? "open" : "locked");
  }, []);

  function unlock() {
    const pin = configuredPin();
    if (!pin) return;
    if (input === pin) {
      sessionStorage.setItem(SESSION_KEY, "1");
      setGate("open");
      setAttemptErr(false);
      setInput("");
    } else {
      setAttemptErr(true);
    }
  }

  if (gate === "loading") {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-sm text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
        Opening operations…
      </div>
    );
  }

  if (gate === "locked") {
    return (
      <div className="mx-auto max-w-md py-16">
        <Card glow>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-overlay">
              <Lock className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Operations access</h1>
              <p className="text-sm text-ink-muted mt-0.5">
                Enter the demo PIN from <code className="text-xs text-accent">VITE_INTERNAL_PIN</code> in{" "}
                <code className="text-xs text-accent">apps/web/.env</code>.
              </p>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <Input
              type="password"
              autoComplete="one-time-code"
              placeholder="PIN"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setAttemptErr(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && unlock()}
              error={attemptErr ? "Incorrect PIN" : undefined}
            />
            <Button className="w-full" onClick={unlock}>
              Unlock workspace
            </Button>
          </div>
          <p className="mt-4 text-[11px] text-ink-faint leading-relaxed">
            Client-side gate for demos only. Use real authentication and server authorization in production.
          </p>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
