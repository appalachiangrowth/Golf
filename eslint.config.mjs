import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Golf-Backend is the NestJS API (own tsconfig, lint and build) — keep it out of the Next.js checks.
    ignores: ["node_modules/**", ".next/**", "out/**", "next-env.d.ts", "Golf-Backend/**"],
  },
];

export default eslintConfig;
