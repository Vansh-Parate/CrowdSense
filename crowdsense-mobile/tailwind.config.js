/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}", "./hooks/**/*.{js,jsx}", "./lib/**/*.{js,jsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        canvas: "var(--color-canvas)",
        surface: "var(--color-surface)",
        "surface-2": "var(--color-surface-2)",
        "surface-3": "var(--color-surface-3)",
        line: "var(--color-line)",
        "line-strong": "var(--color-line-strong)",
        indigo: "var(--color-indigo)",
        "indigo-soft": "var(--color-indigo-soft)",
        "indigo-mid": "var(--color-indigo-mid)",
        safe: "var(--color-safe)",
        "safe-bg": "var(--color-safe-bg)",
        warn: "var(--color-warn)",
        "warn-bg": "var(--color-warn-bg)",
        alert: "var(--color-alert)",
        "alert-bg": "var(--color-alert-bg)",
        ink: "var(--color-ink)",
        "ink-2": "var(--color-ink-2)",
        "ink-3": "var(--color-ink-3)",
        "ink-4": "var(--color-ink-4)",
      },
      fontFamily: {
        sans: ["DMSans_400Regular", "System"],
        mono: ["DMMono_400Regular", "Courier New"],
      },
    },
  },
  plugins: [],
};

