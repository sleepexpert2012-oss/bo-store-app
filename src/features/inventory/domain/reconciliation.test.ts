import { describe, expect, it } from "vitest";
import { reconcileMonthlyWastage } from "./reconciliation";

describe("reconcileMonthlyWastage", () => {
  it("tính đúng trường hợp đạt định mức", () => {
    const result = reconcileMonthlyWastage({
      openingStock: 100,
      purchasedIn: 50,
      productionIn: 10,
      soldOut: 100,
      productionOut: 5,
      otherOut: 5,
      actualClosing: 40,
      recordedWastage: 2,
      normPercent: 5,
      unitCost: 40_000,
    });

    expect(result.theoreticalClosing).toBe(50);
    expect(result.actualWastage).toBe(12);
    expect(result.wastagePercent).toBeCloseTo(7.5, 3);
    expect(result.status).toBe("vuot_dinh_muc");
  });

  it("tính đúng trường hợp đạt định mức", () => {
    const result = reconcileMonthlyWastage({
      openingStock: 100,
      purchasedIn: 50,
      productionIn: 0,
      soldOut: 100,
      productionOut: 0,
      otherOut: 5,
      actualClosing: 40,
      recordedWastage: 2,
      normPercent: 5,
      unitCost: 40_000,
    });

    expect(result.status).toBe("dat");
  });

  it("tính lượng và giá trị vượt định mức", () => {
    const result = reconcileMonthlyWastage({
      openingStock: 80,
      purchasedIn: 20,
      productionIn: 0,
      soldOut: 60,
      productionOut: 0,
      otherOut: 0,
      actualClosing: 30,
      recordedWastage: 2,
      normPercent: 5,
      unitCost: 30_000,
    });

    expect(result.actualWastage).toBe(12);
    expect(result.overLimitQuantity).toBe(7);
    expect(result.overLimitValue).toBe(210_000);
    expect(result.status).toBe("vuot_dinh_muc");
  });

  it("xử lý mẫu số đầu vào bằng 0", () => {
    const result = reconcileMonthlyWastage({
      openingStock: 0,
      purchasedIn: 0,
      productionIn: 0,
      soldOut: 0,
      productionOut: 0,
      otherOut: 0,
      actualClosing: 0,
      recordedWastage: 0,
      normPercent: 5,
      unitCost: 40_000,
    });

    expect(result.wastagePercent).toBe(0);
    expect(result.status).toBe("dat");
    expect(result.overLimitValue).toBe(0);
  });

  it("từ chối dữ liệu âm hoặc không hữu hạn", () => {
    expect(() => reconcileMonthlyWastage({
      openingStock: -1,
      purchasedIn: 0,
      productionIn: 0,
      soldOut: 0,
      productionOut: 0,
      otherOut: 0,
      actualClosing: 0,
      recordedWastage: 0,
      normPercent: 5,
      unitCost: 1,
    })).toThrow(RangeError);
  });
});
