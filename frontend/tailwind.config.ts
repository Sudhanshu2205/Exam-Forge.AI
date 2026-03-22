import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#19253B",
        paper: "#FFFDF6",
        accent: "#C96F3B",
        sage: "#8B9D83",
      },
      boxShadow: {
        paper: "0 24px 60px rgba(25, 37, 59, 0.14)",
      },
      fontFamily: {
        display: ["Georgia", "serif"],
        body: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
