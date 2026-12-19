import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/cdk.out/**",
      "**/.next/**",
      "**/.next-e2e/**",
      "**/.build-web/**",
      "**/out/**",
      "**/coverage/**",
      "**/next-env.d.ts",
      "**/test-results/**",
      "**/playwright-report/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    files: ["**/*.mjs", "**/*.cjs", "**/*.js"],
    languageOptions: { globals: { process: "readonly", module: "writable", require: "readonly" } },
  },
  {
    // Components copied from React Bits, kept as published.
    files: ["web/components/bits/**"],
    rules: { "@typescript-eslint/ban-ts-comment": "off", "no-empty": "off" },
  },
);
