import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        fim: {
          forest: "#10513D",
          "forest-dark": "#0B3D2E",
          "forest-soft": "#E8F2EE",
          gold: "#D3BB82",
          "gold-deep": "#A98C47",
          "gold-soft": "#FBF6EA",
          cream: "#FDFEF8",
          "cream-alt": "#F9F7EA",
          border: "#E6E3D6",
          ink: "#16211D",
          muted: "#55665F",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(16, 81, 61, 0.06), 0 8px 24px -12px rgba(16, 81, 61, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
