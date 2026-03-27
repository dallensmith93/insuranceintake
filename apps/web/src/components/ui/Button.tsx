import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary:
    "bg-accent text-surface font-medium shadow-glow hover:brightness-110 active:scale-[0.98]",
  secondary:
    "bg-surface-muted text-ink border border-line hover:bg-surface-overlay",
  ghost: "text-ink-muted hover:text-ink hover:bg-white/5",
  danger: "bg-red-500/15 text-danger border border-red-500/30 hover:bg-red-500/25",
};

export function Button({
  variant = "primary",
  className = "",
  children,
  loading,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <button
      type={props.type ?? "button"}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none disabled:active:scale-100 ${styles[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}
