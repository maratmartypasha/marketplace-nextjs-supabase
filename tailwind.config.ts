import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7f4",
          100: "#d7ede4",
          500: "#14b8a6",
          600: "#0f9c8d",
          700: "#0c7f74",
        },
      },
    },
  },
  plugins: [],
};
export default config;
