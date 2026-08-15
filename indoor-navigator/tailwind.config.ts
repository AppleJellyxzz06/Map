import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ink: "#102a43", mist: "#f3f7fb" } } },
  plugins: []
};
export default config;
