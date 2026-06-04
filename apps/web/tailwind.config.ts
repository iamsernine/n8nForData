import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        node: {
          data: "#3b82f6",
          cleaning: "#06b6d4",
          transform: "#8b5cf6",
          ml: "#22c55e",
          eval: "#f59e0b",
          viz: "#ec4899",
        },
      },
    },
  },
  plugins: [],
};

export default config;
