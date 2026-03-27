export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-surface-muted animate-pulse ${className}`} />
  );
}
