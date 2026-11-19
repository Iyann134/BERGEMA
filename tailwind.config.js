/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sage: {
          50: "#F4F7F4",
          100: "#E5ECE5",
          200: "#CBD9CB",
          300: "#A5BEA5",
          400: "#7D9E7D",
          500: "#5C805C",
          600: "#476647",
          700: "#395239",
          800: "#2B3D2B",
          900: "#1F2D1F",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        soft: "0 2px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)",
        card: "0 4px 20px -2px rgba(31, 45, 31, 0.06)",
        "card-hover": "0 8px 30px -4px rgba(31, 45, 31, 0.12)",
      },
    },
  },
  plugins: [],
};
