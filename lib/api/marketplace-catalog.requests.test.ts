import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/api/client";
import { createCatalogProduct, publishCatalogProduct, updateCatalogProduct } from "@/lib/api/marketplace-catalog";
import {
  createGymMarketplaceProduct,
  publishGymMarketplaceProduct,
  updateGymMarketplaceProduct,
} from "@/lib/api/marketplace";

/**
 * Every request the owner product wrappers send, recorded at the adapter, after the client's
 * interceptors. `lib/api/marketplace.ts` had a second, unused copy of create, update and publish.
 * The duplicate merge removes that copy, and these requests must not change.
 */
interface Recorded {
  method: string | undefined;
  url: string;
  params: unknown;
  body: unknown;
  headers: Record<string, unknown>;
  withCredentials: boolean | undefined;
}

let sent: Recorded[] = [];
const realAdapter = apiClient.defaults.adapter;

function record(config: InternalAxiosRequestConfig): Recorded {
  return {
    method: config.method,
    url: apiClient.getUri(config),
    params: config.params,
    body: config.data,
    headers: config.headers.toJSON(),
    withCredentials: config.withCredentials,
  };
}

beforeEach(() => {
  sent = [];
  apiClient.defaults.adapter = async (config) => {
    sent.push(record(config));
    return { data: { id: "p1" }, status: 200, statusText: "", headers: {}, config } as AxiosResponse;
  };
});

afterEach(() => {
  apiClient.defaults.adapter = realAdapter;
  vi.unstubAllEnvs();
});

const JSON_HEADERS = { Accept: "application/json, text/plain, */*", "Content-Type": "application/json" };
/** Axios sets this content type on a POST with no body. Recorded as sent. */
const NO_BODY_HEADERS = { Accept: "application/json, text/plain, */*", "Content-Type": "application/x-www-form-urlencoded" };

const EXPECTED = {
  create: {
    method: "post",
    url: "http://localhost:3000/gym-marketplace/products",
    params: undefined,
    body: '{"name":"Whey","categoryId":"c1"}',
    headers: JSON_HEADERS,
    withCredentials: true,
  },
  update: {
    method: "patch",
    url: "http://localhost:3000/gym-marketplace/products/p1",
    params: undefined,
    body: '{"name":"Whey 2","categoryId":"c2"}',
    headers: JSON_HEADERS,
    withCredentials: true,
  },
  publish: {
    method: "post",
    url: "http://localhost:3000/gym-marketplace/products/p1/publish",
    params: undefined,
    body: undefined,
    headers: NO_BODY_HEADERS,
    withCredentials: true,
  },
} satisfies Record<string, Recorded>;

async function sendWith(wrappers: {
  create: (body: { name: string; categoryId: string }) => Promise<unknown>;
  update: (id: string, body: { name: string; categoryId: string }) => Promise<unknown>;
  publish: (id: string) => Promise<unknown>;
}): Promise<Recorded[]> {
  sent = [];
  await wrappers.create({ name: "Whey", categoryId: "c1" });
  await wrappers.update("p1", { name: "Whey 2", categoryId: "c2" });
  await wrappers.publish("p1");
  return sent;
}

const KEPT = { create: createCatalogProduct, update: updateCatalogProduct, publish: publishCatalogProduct };
const DUPLICATE = { create: createGymMarketplaceProduct, update: updateGymMarketplaceProduct, publish: publishGymMarketplaceProduct };

describe("owner product requests", () => {
  it("the catalog wrappers send these requests", async () => {
    expect(await sendWith(KEPT)).toEqual([EXPECTED.create, EXPECTED.update, EXPECTED.publish]);
  });

  it("the catalog wrappers add the CSRF header to every write when it is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEND_CSRF_HEADER", "true");
    const csrf = { "X-Requested-With": "fitmyfeat" };
    expect(await sendWith(KEPT)).toEqual([
      { ...EXPECTED.create, headers: { ...JSON_HEADERS, ...csrf } },
      { ...EXPECTED.update, headers: { ...JSON_HEADERS, ...csrf } },
      { ...EXPECTED.publish, headers: { ...NO_BODY_HEADERS, ...csrf } },
    ]);
  });

  it("the duplicate wrappers send exactly the same requests", async () => {
    expect(await sendWith(DUPLICATE)).toEqual(await sendWith(KEPT));
    vi.stubEnv("NEXT_PUBLIC_SEND_CSRF_HEADER", "true");
    expect(await sendWith(DUPLICATE)).toEqual(await sendWith(KEPT));
  });
});
