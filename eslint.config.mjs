import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Import boundaries for the feature-based structure. See docs/feature-structure.md.
// Phase 7 of the restructure switches this to "error".
const BOUNDARY_SEVERITY = "warn";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = "**/*.{ts,tsx,mts}";
/** Features made of sub-features. Each sub-feature is its own boundary with its own index.ts. */
const GROUPED_FEATURES = ["marketplace"];

function folders(dir) {
  try {
    return fs
      .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

/** "members", "marketplace/catalog", … read from the folders that exist, so a new feature is covered at once. */
const FEATURES = folders("features").flatMap((name) =>
  GROUPED_FEATURES.includes(name) ? folders(`features/${name}`).map((sub) => `${name}/${sub}`) : [name],
);

const NO_FEATURES = {
  group: ["@/features", "@/features/**", "@/app", "@/app/**"],
  message: "Shared code (components, lib, hooks, constants, types, providers) must not import features/ or app/. Move the shared piece down instead.",
};
const NO_APP = { group: ["@/app", "@/app/**"], message: "Only Next.js imports app/." };
const NO_SHELL = {
  group: ["@/features/shell", "@/features/shell/**"],
  message: "Only app/ may import features/shell.",
};
/** Another feature only through its index.ts: `@/features/<name>`, or `@/features/marketplace/<sub>`. */
function noDeepImports(own) {
  return {
    group: [
      "@/features/*/**",
      ...GROUPED_FEATURES.map((name) => `!@/features/${name}/*`),
      ...(own ? [`!@/features/${own}/**`] : []),
    ],
    message: "Import another feature only through its index.ts (@/features/<name>).",
  };
}
const NO_API_CLIENT = {
  name: "@/lib/api/client",
  importNames: ["apiClient", "publicApiClient"],
  message: "Components and pages call feature hooks, never the API client.",
};
const NO_UI = { group: ["@/components/**", "@/providers/**"], message: "This layer does no UI work." };
const NO_REACT = {
  group: ["react", "react-dom", "@tanstack/**", "next", "next/**"],
  message: "Fetchers and keys are plain functions, usable from server code: no React, TanStack Query or Next.js.",
};
const NO_NAVIGATION = {
  group: ["next/navigation"],
  message: "Hooks don't navigate. Toasts, dialogs and redirects stay in components.",
};
const ownComponents = (own) => ({
  group: [`@/features/${own}/components/**`],
  message: "Data access (api/) must not import the feature's components.",
});

function restrict(files, patterns, paths = []) {
  return { files, rules: { "no-restricted-imports": [BOUNDARY_SEVERITY, { patterns, paths }] } };
}

/** UI files also may not import the API client. Their tests may, to stub requests. */
function restrictUi(files, patterns) {
  return [restrict(files, patterns), { ...restrict(files, patterns, [NO_API_CLIENT]), ignores: ["**/*.test.{ts,tsx}"] }];
}

function featureBlocks(own) {
  const base = `features/${own}`;
  const shared = [noDeepImports(own), NO_APP, ...(own === "shell" ? [] : [NO_SHELL])];
  return [
    restrict([`${base}/${SOURCE}`], shared),
    ...restrictUi([`${base}/components/${SOURCE}`], shared),
    restrict([`${base}/**/*.fetchers.ts`, `${base}/**/*.keys.ts`], [...shared, NO_REACT, NO_UI, ownComponents(own)]),
    restrict([`${base}/**/*.queries.ts`], [...shared, NO_UI, ownComponents(own)]),
    restrict([`${base}/**/*.hooks.ts`], [...shared, NO_UI, NO_NAVIGATION, ownComponents(own)]),
  ];
}

/**
 * Domain code that has not moved into features/ yet. Until its phase moves it, it may use a moved
 * feature through that feature's index.ts, the same way another feature would. Each phase removes
 * the folders it empties; Phase 7 removes this list.
 */
const LEGACY_UI = [
  ...["admin", "communications", "finance", "marketplace", "owner", "public"].map((name) => `components/${name}/${SOURCE}`),
  // The shell files go to features/shell, last in Phase 4.
  ...["dashboard-shell", "app-sidebar", "mobile-sidebar", "header"].map((name) => `components/layout/${name}.tsx`),
];
const LEGACY_LOGIC = [`lib/marketplace/${SOURCE}`];
const LEGACY = [noDeepImports(null), NO_APP, NO_SHELL];

const boundaries = [
  restrict(["lib", "hooks", "constants", "types", "providers"].map((layer) => `${layer}/${SOURCE}`), [NO_FEATURES]),
  ...restrictUi([`components/${SOURCE}`], [NO_FEATURES]),
  restrict(LEGACY_LOGIC, LEGACY),
  ...restrictUi(LEGACY_UI, LEGACY),
  ...restrictUi([`app/${SOURCE}`], [noDeepImports(null)]),
  ...GROUPED_FEATURES.map((name) => restrict([`features/${name}/*.{ts,tsx}`], [noDeepImports(null), NO_APP, NO_SHELL])),
  ...FEATURES.flatMap(featureBlocks),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...boundaries,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
