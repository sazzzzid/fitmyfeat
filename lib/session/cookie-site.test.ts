import { describe, expect, it } from "vitest";
import { cookieSiteProblem } from "@/lib/session/cookie-site";

const apexes = ["fitmyfeat.com", "localhost"];

describe("cookieSiteProblem", () => {
  it("accepts an API under the web parent domain and on localhost", () => {
    expect(cookieSiteProblem("https://api.fitmyfeat.com", apexes)).toBeNull();
    expect(cookieSiteProblem("https://fitmyfeat.com/api", apexes)).toBeNull();
    expect(cookieSiteProblem("http://localhost:3000", apexes)).toBeNull();
  });

  it("reports an API on another site", () => {
    expect(cookieSiteProblem("https://fitmyfeat-api.onrender.com", apexes)).toContain("fitmyfeat-api.onrender.com");
    expect(cookieSiteProblem("https://evilfitmyfeat.com", apexes)).not.toBeNull();
    expect(cookieSiteProblem("http://127.0.0.1:3000", apexes)).not.toBeNull();
  });

  it("reports a missing or broken URL", () => {
    expect(cookieSiteProblem(undefined, apexes)).toBe("NEXT_PUBLIC_API_URL is not set.");
    expect(cookieSiteProblem("nope", apexes)).toContain("not a URL");
  });
});
