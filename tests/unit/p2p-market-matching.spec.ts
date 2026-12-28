import { expect, test } from "@playwright/test";
import { findBestP2PListing, type P2PMatchCandidate } from "../../src/lib/p2p-market-matching";
import { requireP2PSuccess } from "../../src/lib/p2p-response";

const sell = (id: string, price: number, extra: Partial<P2PMatchCandidate> = {}): P2PMatchCandidate => ({
  id, price, type: "Sell", active: true, minQuantity: 1, maxQuantity: 10,
  availableQuantity: 8, advertiser: { id: `merchant-${id}` }, ...extra,
});

test("quick buy selects the cheapest eligible listing and excludes own ads", () => {
  const ads = [sell("a", 100), sell("b", 90), sell("c", 80), sell("d", 95, { active: false })];
  expect(findBestP2PListing(ads, 450, "BUY", "merchant-c")?.id).toBe("b");
  expect(ads.map((ad) => ad.id)).toEqual(["a", "b", "c", "d"]);
});

test("limits, side, availability and invalid amounts are respected", () => {
  expect(findBestP2PListing([sell("a", 100)], 900, "BUY")).toBeUndefined();
  expect(findBestP2PListing([sell("a", 100)], 50, "BUY")).toBeUndefined();
  expect(findBestP2PListing([sell("a", 100)], 200, "SELL")).toBeUndefined();
  expect(findBestP2PListing([sell("a", 100)], NaN, "BUY")).toBeUndefined();
  const buys = [sell("a", 100, { type: "Buy" }), sell("b", 110, { type: "Buy" })];
  expect(findBestP2PListing(buys, 330, "SELL")?.id).toBe("b");
});

test("failed API envelopes never count as successful mutations", () => {
  expect(() => requireP2PSuccess({ data: { success: false, message: "Rejected" } })).toThrow("Rejected");
  expect(() => requireP2PSuccess({ data: { data: { statusCode: 403 } } })).toThrow();
  const success = { data: { success: true, data: { id: "1" } } };
  expect(requireP2PSuccess(success)).toBe(success);
});
