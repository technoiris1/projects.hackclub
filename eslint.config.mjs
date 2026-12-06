import next from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", ".build/**", "node_modules/**", "next-env.d.ts", "drizzle/**"] },
  ...next,
  ...nextTs,
];

export default config;
