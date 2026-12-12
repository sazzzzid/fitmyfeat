#!/usr/bin/env node
// Fails when a server secret is present where `next build` can read it: the build environment or
// the .env files Next.js loads. NEXT_PUBLIC_* values are copied into browser JavaScript.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DENIED = [
  { pattern: /_API_KEY$/, reason: "looks like an API key" },
  { pattern: /_SECRET$/, reason: "looks like a secret" },
  { pattern: /^DATABASE_URL$/, reason: "is a database URL" },
  { pattern: /^JWT_/, reason: "is a JWT setting" },
];
const PUBLIC_DENIED_WORDS = ["SECRET", "KEY", "TOKEN"];
export const ENV_FILES = [".env", ".env.local", ".env.production", ".env.production.local"];

/** Names that must not be in a frontend build, each with the reason. */
export function deniedNames(names) {
  const found = [];
  for (const name of names) {
    const denied = DENIED.find((rule) => rule.pattern.test(name));
    if (denied) {
      found.push({ name, reason: denied.reason });
      continue;
    }
    if (name.startsWith("NEXT_PUBLIC_")) {
      const word = PUBLIC_DENIED_WORDS.find((item) => name.includes(item));
      if (word) {
        found.push({ name, reason: `is public and contains ${word}` });
      }
    }
  }
  return found;
}

/** Variable names assigned in a .env file. Comments and blank lines are skipped. */
export function envFileNames(text) {
  const names = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
    if (match?.[1]) {
      names.push(match[1]);
    }
  }
  return names;
}

function main() {
  const problems = deniedNames(Object.keys(process.env)).map((item) => `environment: ${item.name} ${item.reason}`);
  for (const file of ENV_FILES) {
    const path = join(process.cwd(), file);
    if (existsSync(path)) {
      for (const item of deniedNames(envFileNames(readFileSync(path, "utf8")))) {
        problems.push(`${file}: ${item.name} ${item.reason}`);
      }
    }
  }
  if (problems.length > 0) {
    console.error("check-env: remove these from the frontend build. Secrets belong to the API.");
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    process.exit(1);
  }
  console.log("check-env: no secrets in the build environment.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
