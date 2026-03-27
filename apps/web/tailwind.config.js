/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#0b0f14",
          raised: "#111822",
          overlay: "#151d2a",
          muted: "#1c2636",
        },
        accent: {
          DEFAULT: "#5eead4",
          dim: "#2dd4bf",
          glow: "rgba(94, 234, 212, 0.35)",
        },
        ink: {
          DEFAULT: "#e8edf5",
          muted: "#94a3b8",
          faint: "#64748b",
        },
        line: "rgba(148, 163, 184, 0.12)",
        danger: "#f87171",
        warn: "#fbbf24",
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 0 0 1px rgba(148,163,184,0.08), 0 24px 48px -24px rgba(0,0,0,0.65)",
        glow: "0 0 40px -10px rgba(94, 234, 212, 0.25)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(11,15,20,0.2), #0b0f14), radial-gradient(ellipse 80% 50% at 50% -20%, rgba(45, 212, 191, 0.12), transparent)",
      },
      keyframes: {
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.2s infinite",
      },
    },
  },
  plugins: [],
};
