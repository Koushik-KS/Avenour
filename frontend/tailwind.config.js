/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: "#080a0f",
          900: "#0d1117",
          850: "#121721",
          800: "#171d28",
          700: "#222b3a",
        },
        cyanAccent: {
          400: "#22d3ee",
          500: "#06b6d4",
          600: "#0891b2",
        },
        redAccent: {
          400: "#fb7185",
          500: "#ef4444",
          600: "#dc2626",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        glowCyan: "0 0 24px rgba(6, 182, 212, 0.16)",
        glowRed: "0 0 24px rgba(239, 68, 68, 0.16)",
      },
    },
  },
  plugins: [],
};
