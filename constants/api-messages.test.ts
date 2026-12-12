import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { API_MESSAGES } from "@/constants/api-messages";

const ROOT = join(__dirname, "..");
const SOURCE_DIRS = ["app", "components", "constants", "hooks", "lib", "providers", "types"];
const OWN_FILE = join("constants", "api-messages.ts");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("API_MESSAGES", () => {
  it("is the only place a recognized backend message is written as a string literal", () => {
    const files = SOURCE_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)));
    const literals = Object.values(API_MESSAGES).map(
      (message) => [message, new RegExp(`["'\`]${escape(message)}["'\`]`)] as const,
    );
    const found: string[] = [];
    for (const file of files) {
      const path = relative(ROOT, file);
      if (path === OWN_FILE) {
        continue;
      }
      const text = readFileSync(file, "utf8");
      for (const [message, pattern] of literals) {
        if (pattern.test(text)) {
          found.push(`${path}: "${message}"`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it("has no duplicate messages", () => {
    const values = Object.values(API_MESSAGES);
    expect(new Set(values).size).toBe(values.length);
  });
});
