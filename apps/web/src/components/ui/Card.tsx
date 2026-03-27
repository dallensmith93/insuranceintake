import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  glow,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl border border-line bg-surface-raised/80 p-6 shadow-card backdrop-blur-sm ${
        glow ? "shadow-glow" : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
