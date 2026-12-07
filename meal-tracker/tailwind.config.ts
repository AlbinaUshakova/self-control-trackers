import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#eeeae6",
        shell: "#faf8f5",
        panel: "#ffffff",
        panelAlt: "#f5f2ef",
        line: "#e8e3e0",
        text: "#302a35",
        muted: "#756d79",
        accent: "#735692",
        accentSoft: "#f0eaf6",
        snack: "#9a5b32",
        snackSoft: "#faf0e5",
        danger: "#b54b57"
      },
      boxShadow: {
        shell: "0 16px 60px -24px rgba(64, 42, 54, 0.18)",
        panel: "0 3px 16px -8px rgba(64, 42, 54, 0.09)",
        accent: "0 4px 12px -4px rgba(115, 86, 146, 0.3)"
      },
      borderRadius: {
        app: "28px"
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"]
      }
    }
  },
  plugins: []
} satisfies Config;
