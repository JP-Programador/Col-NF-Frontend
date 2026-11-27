/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        colgate: {
          red: "#C8102E",
          "red-dark": "#A50D26",
          blue: "#005EB8",
          "blue-dark": "#004A93",
          graphite: "#14233F", // cor de texto principal
          navy: "#102B50",
          "navy-dark": "#0A1D38",
          bg: "#F4F7FC",
        },
        // Escala de cinzas com leve tom azulado (alinhada ao texto secundario #718096).
        gray: {
          50: "#F7F9FD",
          100: "#EAF0F8",
          200: "#DCE4F0",
          300: "#C3CEDF",
          400: "#8A98AE",
          500: "#718096",
          600: "#4F5E78",
          700: "#34435E",
          800: "#1F2E49",
          900: "#14233F",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(16, 43, 80, 0.04), 0 6px 20px -10px rgba(16, 43, 80, 0.12)",
        "card-hover": "0 8px 24px -8px rgba(16, 43, 80, 0.18)",
      },
    },
  },
  plugins: [],
};
