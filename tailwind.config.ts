import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#fbf6ea",
        sand: "#f3ead6",
        sandDeep: "#e7d9bb",
        ink: "#14251f",
        inkSoft: "#3f5249",
        inkMuted: "#6b7a71",
        emerald: {
          DEFAULT: "#0e4d3a",
          deep: "#0a3a2c",
          soft: "#e3efe8",
        },
        teal: {
          DEFAULT: "#0f766e",
          soft: "#e0f2f0",
        },
        marigold: {
          DEFAULT: "#e39a2b",
          deep: "#a56a00",
          soft: "#fdf1dc",
        },
        rose: {
          DEFAULT: "#b83a52",
          deep: "#8a2439",
          soft: "#fbe7eb",
        },
        sky: {
          DEFAULT: "#1f6f9c",
          soft: "#e3f0f8",
        },
        leaf: {
          DEFAULT: "#247348",
          soft: "#e3f1e7",
        },
        line: "#e6dcc6",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-ui)", "ui-sans-serif", "system-ui", "sans-serif"],
        urdu: ["var(--font-urdu)", "serif"],
      },
      borderRadius: {
        card: "22px",
        tile: "18px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 14px 40px rgba(20, 37, 31, 0.07)",
        lift: "0 20px 48px rgba(20, 37, 31, 0.12)",
        soft: "0 6px 18px rgba(20, 37, 31, 0.06)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.75" },
          "80%, 100%": { transform: "scale(1.9)", opacity: "0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        draw: {
          "0%": { strokeDashoffset: "1400" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s linear infinite",
        "pulse-ring": "pulse-ring 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        float: "float 5s ease-in-out infinite",
        draw: "draw 1.8s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
