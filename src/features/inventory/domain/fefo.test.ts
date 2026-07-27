import { describe, expect, it } from "vitest";
import { allocateFefo, InsufficientStockError } from "./fefo";

describe("allocateFefo", () => {
  it("xuất lô hết hạn sớm nhất trước", () => {
    const result = allocateFefo(
      [
        { id: "late", expiryDate: "2026-08-10", receivedDate: "2026-07-20", quantityRemaining: 5 },
        { id: "early", expiryDate: "2026-08-01", receivedDate: "2026-07-22", quantityRemaining: 2 },
      ],
      4,
    );

    expect(result).toEqual([
      { batchId: "early", quantity: 2 },
      { batchId: "late", quantity: 2 },
    ]);
  });

  it("chặn xuất vượt tồn", () => {
    expect(() =>
      allocateFefo(
        [{ id: "only", expiryDate: "2026-08-01", receivedDate: "2026-07-20", quantityRemaining: 1 }],
        2,
      ),
    ).toThrow(InsufficientStockError);
  });

  it("cùng hạn dùng thì ưu tiên ngày nhận, sau đó mã lô", () => {
    const result = allocateFefo(
      [
        { id: "b", expiryDate: "2026-08-01", receivedDate: "2026-07-20", quantityRemaining: 1 },
        { id: "c", expiryDate: "2026-08-01", receivedDate: "2026-07-21", quantityRemaining: 1 },
        { id: "a", expiryDate: "2026-08-01", receivedDate: "2026-07-20", quantityRemaining: 1 },
      ],
      3,
    );

    expect(result.map((item) => item.batchId)).toEqual(["a", "b", "c"]);
  });
});
