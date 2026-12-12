import { describe, expect, it } from "vitest";
import { deniedNames, envFileNames } from "@/scripts/check-env.mjs";

describe("deniedNames", () => {
  it("rejects backend secrets", () => {
    expect(deniedNames(["RESEND_API_KEY", "JWT_SECRET", "DATABASE_URL", "SESSION_SECRET"]).map((item) => item.name)).toEqual([
      "RESEND_API_KEY",
      "JWT_SECRET",
      "DATABASE_URL",
      "SESSION_SECRET",
    ]);
  });

  it("rejects a public name that contains SECRET, KEY, or TOKEN", () => {
    expect(deniedNames(["NEXT_PUBLIC_STRIPE_KEY", "NEXT_PUBLIC_TOKEN_URL", "NEXT_PUBLIC_APP_SECRET"])).toHaveLength(3);
  });

  it("allows the variables the frontend uses", () => {
    expect(
      deniedNames([
        "NEXT_PUBLIC_API_URL",
        "NEXT_PUBLIC_SEND_CSRF_HEADER",
        "SITE_APEX_DOMAIN",
        "CSP_MODE",
        "GITHUB_SHA",
        "PATH",
        "NODE_ENV",
      ]),
    ).toEqual([]);
  });
});

describe("envFileNames", () => {
  it("reads assigned names and skips comments and blank lines", () => {
    const text = "# comment\nNEXT_PUBLIC_API_URL=http://localhost:3000\n\nexport RESEND_API_KEY=re_x\n  CSP_MODE = enforce\nnot a line\n";
    expect(envFileNames(text)).toEqual(["NEXT_PUBLIC_API_URL", "RESEND_API_KEY", "CSP_MODE"]);
  });
});
