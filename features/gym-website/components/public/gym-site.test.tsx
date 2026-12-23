import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { GymSite } from "@/features/gym-website/components/public/gym-site";
import type { PublicGymPage } from "@/features/gym-website/types/gym-website";

const ATTACK_IMG = "<img src=x onerror=alert(1)>";
const ATTACK_SCRIPT = "<script>alert(1)</script>";

const page: PublicGymPage = {
  gymName: `Iron ${ATTACK_SCRIPT}`,
  logoValue: null,
  primaryColor: "red;background:url(https://evil.test/x)",
  accentColor: "#c7ff3d",
  templateCode: "studio",
  headline: ATTACK_IMG,
  intro: ATTACK_SCRIPT,
  about: `<a href="javascript:alert(1)">about</a>`,
  contact: { phone: ATTACK_IMG, email: null, address: null, mapsUrl: "javascript:alert(1)" },
  facilities: [ATTACK_IMG],
  gallery: [],
  trainers: [{ id: "t1", fullName: ATTACK_SCRIPT, bio: ATTACK_IMG }],
  plans: [],
  testimonials: [{ id: "q1", name: ATTACK_SCRIPT, quote: ATTACK_IMG }],
  seo: { title: null, description: null },
  enquiriesEnabled: false,
  trialsEnabled: false,
};

const { getPublicWebsite } = vi.hoisted(() => ({ getPublicWebsite: vi.fn() }));

vi.mock("@/features/gym-website/api/gym-website.fetchers", () => ({
  getPublicWebsite: (...args: unknown[]) => getPublicWebsite(...args),
  getPublicGalleryImage: vi.fn(),
}));

function renderSite(content: PublicGymPage) {
  getPublicWebsite.mockResolvedValue(content);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return render(<GymSite subdomain="iron" />, { wrapper: Wrapper });
}

describe("public gym site content", () => {
  it("renders owner HTML as text and creates no script, image, or script link", async () => {
    const { container } = renderSite(page);
    await screen.findByRole("heading", { level: 1 });

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(ATTACK_IMG);
    expect(container.textContent).toContain(ATTACK_SCRIPT);
    expect(screen.queryByRole("link", { name: "Map" })).toBeNull();
  });

  it("drops a color that is not #rrggbb and keeps a valid one", async () => {
    const { container } = renderSite(page);
    await screen.findByRole("heading", { level: 1 });
    const main = container.querySelector("main");
    expect(main?.getAttribute("style") ?? "").not.toContain("evil.test");
    expect(main?.style.getPropertyValue("--gym-accent")).toBe("#c7ff3d");
  });

  it("opens an https map link in a new tab without opener or referrer", async () => {
    renderSite({ ...page, contact: { ...page.contact, mapsUrl: "https://maps.example/iron" } });
    const link = await screen.findByRole("link", { name: "Map" });
    expect(link.getAttribute("href")).toBe("https://maps.example/iron");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer nofollow");
  });
});
