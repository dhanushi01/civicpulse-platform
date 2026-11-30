/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#132e2b",
        forest: "#176b5b",
        mint: "#eaf4ef",
        canvas: "#f6f8f6",
        amber: "#e9a43b"
      },
      boxShadow: {
        card: "0 10px 35px rgba(27, 54, 46, 0.06)"
      }
    }
  },
  plugins: []
};
