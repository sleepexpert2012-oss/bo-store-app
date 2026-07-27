import { describe, expect, it } from "vitest";
import { scaleBomRequirements } from "./domain";

describe("scaleBomRequirements", () => {
  it("co giãn định mức và cộng hao hụt quy trình", () => {
    const [component] = scaleBomRequirements(10, 25, [
      { id: "bo-sap", quantity: 10, wastagePercent: 3 },
    ]);

    expect(component.netQuantity).toBe(25);
    expect(component.requiredQuantity).toBeCloseTo(25.75);
  });

  it("từ chối sản lượng không hợp lệ", () => {
    expect(() =>
      scaleBomRequirements(0, 10, [{ id: "thung", quantity: 1, wastagePercent: 0 }]),
    ).toThrow(RangeError);
  });

  it("từ chối hao hụt lớn hơn 100% hoặc không hữu hạn", () => {
    expect(() =>
      scaleBomRequirements(1, 1, [{ id: "bo", quantity: 1, wastagePercent: 101 }]),
    ).toThrow(RangeError);
    expect(() =>
      scaleBomRequirements(1, 1, [{ id: "bo", quantity: 1, wastagePercent: Number.NaN }]),
    ).toThrow(RangeError);
  });
});
