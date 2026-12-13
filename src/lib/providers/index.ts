import { MockProvider } from "./mock-provider";
import type { MarketplaceProvider } from "./types";

let providerInstance: MarketplaceProvider | null = null;

/**
 * Single integration seam for swapping MockProvider with a real
 * marketplace affiliate API or external FastAPI backend later.
 */
export function getMarketplaceProvider(): MarketplaceProvider {
  if (!providerInstance) {
    providerInstance = new MockProvider();
  }
  return providerInstance;
}

export * from "./types";
export * from "./offer-source";
export { MockProvider } from "./mock-provider";
