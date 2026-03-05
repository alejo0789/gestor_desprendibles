/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        premium: {
          dark: "#0f172a",
          gold: "#d4af37",
          blue: "#1e40af",
          light: "#f8fafc"
        }
      },
      glass: {
        background: "rgba(255, 255, 255, 0.1)",
        backdropFilter: "blur(10px)",
      }
    },
  },
  plugins: [],
}
