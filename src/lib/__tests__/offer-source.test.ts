import { describe, expect, it } from "vitest";
import {
  DefaultOfferSourceProvider,
  detectMarketplaceFromUrl,
  type OfferSourceProvider,
} from "@/lib/providers/offer-source";

describe("OfferSourceProvider & hostname marketplace detection", () => {
  it("detects Shopee, Tokopedia, Lazada, Blibli, Bukalapak, TikTok Shop, and falls back to Marketplace lain", () => {
    expect(detectMarketplaceFromUrl("https://shopee.co.id/product/123")).toBe(
      "Shopee"
    );
    expect(
      detectMarketplaceFromUrl("https://www.tokopedia.com/toko/item-abc")
    ).toBe("Tokopedia");
    expect(detectMarketplaceFromUrl("https://www.lazada.co.id/products/x")).toBe(
      "Lazada"
    );
    expect(detectMarketplaceFromUrl("https://www.blibli.com/p/item/ps")).toBe(
      "Blibli"
    );
    expect(detectMarketplaceFromUrl("https://www.bukalapak.com/p/item")).toBe(
      "Bukalapak"
    );
    expect(
      detectMarketplaceFromUrl("https://shop.tiktok.com/view/product/123")
    ).toBe("TikTok Shop");
    expect(detectMarketplaceFromUrl("https://vt.tiktok.com/ZS1234/")).toBe(
      "TikTok Shop"
    );
    expect(detectMarketplaceFromUrl("https://www.amazon.com/dp/B09XS7JWHH")).toBe(
      "Marketplace lain"
    );
    expect(detectMarketplaceFromUrl("not-a-url")).toBeNull();
  });

  it("DefaultOfferSourceProvider returns status unsupported with detected marketplace", async () => {
    const provider = new DefaultOfferSourceProvider();
    const res = await provider.resolveFromUrl("https://www.blibli.com/p/earpad");
    expect(res.status).toBe("unsupported");
    expect(res.marketplace).toBe("Blibli");
    expect(res.offer).toBeUndefined();
  });

  it("supports plugging in a custom OfferSourceProvider returning status ok with price and shipping", async () => {
    const backendProvider: OfferSourceProvider = {
      async resolveFromUrl(url: string) {
        const marketplace = detectMarketplaceFromUrl(url) ?? "Marketplace lain";
        return {
          status: "ok",
          marketplace,
          offer: {
            storeName: "Toko Backend",
            listedPrice: 145000,
            shippingFee: 12000,
            serviceFee: 2000,
            voucherDiscount: 10000,
            importFee: 0,
          },
        };
      },
    };

    const res = await backendProvider.resolveFromUrl(
      "https://www.lazada.co.id/products/bantalan"
    );
    expect(res.status).toBe("ok");
    expect(res.marketplace).toBe("Lazada");
    expect(res.offer?.listedPrice).toBe(145000);
    expect(res.offer?.shippingFee).toBe(12000);
  });
});
