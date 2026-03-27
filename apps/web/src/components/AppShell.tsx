import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { Shield } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const loc = useLocation();
  const isInternal = loc.pathname.startsWith("/internal");

  return (
    <div className="min-h-screen bg-grid-fade">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-ink no-underline">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-raised border border-line">
              <Shield className="h-5 w-5 text-accent" strokeWidth={1.5} />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight">AII Claims</div>
              <div className="text-[11px] text-ink-faint">Intake & triage</div>
            </div>
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link
              to="/"
              className={`rounded-lg px-3 py-2 transition hover:bg-white/5 ${
                loc.pathname === "/" ? "text-accent" : "text-ink-muted"
              }`}
            >
              Product
            </Link>
            <Link
              to="/internal"
              className={`rounded-lg px-3 py-2 transition hover:bg-white/5 ${
                isInternal ? "text-accent" : "text-ink-muted"
              }`}
            >
              Operations
            </Link>
          </nav>
        </div>
      </header>
      <motion.main
        key={loc.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6"
      >
        {children}
      </motion.main>
      <footer className="border-t border-line/60 py-8 text-center text-xs text-ink-faint">
        Preparatory intake only — not coverage or legal adjudication. Human reviewers make routing
        decisions.
      </footer>
    </div>
  );
}
