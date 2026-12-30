import { test, expect } from "@playwright/test";
import { allocateRepayment, summarizeRepayment } from "../../src/lib/margin-repay";

test.describe("margin repay FIFO allocation", () => {
  test("applies interest before principal on oldest row first", () => {
    const rows = [
      { id: "1", createdAt: "2026-01-01T00:00:00Z", asset: "USDT", principal: 100, interest: 2, status: "open" },
      { id: "2", createdAt: "2026-01-02T00:00:00Z", asset: "USDT", principal: 50, interest: 1, status: "open" },
    ];
    const res = allocateRepayment(rows, 30);
    expect(res.appliedInterest).toBe(2);
    expect(res.appliedPrincipal).toBe(28);
    expect(res.rows[0].remainingInterest).toBe(0);
    expect(res.rows[0].remainingPrincipal).toBe(72);
    expect(res.rows[1].appliedInterest + res.rows[1].appliedPrincipal).toBe(0);
    expect(res.remainingDebt).toBe(123);
  });

  test("crosses row boundary FIFO", () => {
    const rows = [
      { id: "1", createdAt: "2026-01-01T00:00:00Z", asset: "USDT", principal: 100, interest: 2, status: "open" },
      { id: "2", createdAt: "2026-01-02T00:00:00Z", asset: "USDT", principal: 50, interest: 1, status: "open" },
    ];
    const res = allocateRepayment(rows, 120);
    expect(res.rows[0].cleared).toBeTruthy();
    expect(res.rows[0].remainingPrincipal).toBe(0);
    expect(res.rows[0].remainingInterest).toBe(0);
    expect(res.rows[1].appliedInterest).toBe(1);
    expect(res.rows[1].appliedPrincipal).toBe(17);
    expect(res.rows[1].remainingPrincipal).toBe(33);
    expect(res.remainingDebt).toBe(33);
  });

  test("full repayment clears all rows and caps overpay", () => {
    const rows = [
      { id: "1", createdAt: "2026-01-01T00:00:00Z", asset: "USDT", principal: 10, interest: 0.5, status: "open" },
    ];
    const res = summarizeRepayment(rows, 999);
    expect(res.appliedTotal).toBe(10.5);
    expect(res.projectedDebt).toBe(0);
    expect(res.rows[0].cleared).toBeTruthy();
  });
});
