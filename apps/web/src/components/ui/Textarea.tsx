import type { TextareaHTMLAttributes } from "react";

export function Textarea({
  className = "",
  label,
  hint,
  error,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
}) {
  const cid = id ?? props.name;
  return (
    <label className="block space-y-1.5">
      {label ? (
        <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">{label}</span>
      ) : null}
      <textarea
        id={cid}
        className={`min-h-[140px] w-full resize-y rounded-xl border bg-surface-overlay px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-accent/50 focus:ring-2 focus:ring-accent/20 ${
          error ? "border-danger/50" : "border-line"
        } ${className}`}
        {...props}
      />
      {hint && !error ? <p className="text-xs text-ink-faint">{hint}</p> : null}
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </label>
  );
}
