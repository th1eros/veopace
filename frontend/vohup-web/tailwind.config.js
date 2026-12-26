export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "var(--primary)",
          strong: "var(--primary-strong)",
          soft: "var(--surface-soft)"
        },
        app: {
          bg: "var(--bg)",
          surface: "var(--surface)",
          border: "var(--border)"
        },
        text: {
          DEFAULT: "var(--text)",
          muted: "var(--text-muted)"
        },
        status: {
          success: "var(--success)",
          warning: "var(--warning)",
          danger: "var(--danger)",
          info: "var(--info)"
        }
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        pill: "var(--radius-pill)"
      },
      boxShadow: {
        soft: "var(--shadow-soft)",
        card: "var(--shadow-card)"
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"]
      },
      backgroundImage: {
        "gradient-cta": "var(--gradient-cta)"
      }
    }
  },
  plugins: []
};