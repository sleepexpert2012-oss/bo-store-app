export type StockBatch = {
  id: string;
  expiryDate: string;
  receivedDate: string;
  quantityRemaining: number;
};

export type BatchAllocation = {
  batchId: string;
  quantity: number;
};

export class InsufficientStockError extends Error {
  constructor(
    public readonly requested: number,
    public readonly available: number,
  ) {
    super(`Không đủ tồn kho. Cần ${requested}, hiện có ${available}.`);
    this.name = "InsufficientStockError";
  }
}

export function allocateFefo(batches: StockBatch[], requestedQuantity: number): BatchAllocation[] {
  if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
    throw new RangeError("Số lượng cần xuất phải lớn hơn 0.");
  }

  const available = batches.reduce(
    (total, batch) => total + Math.max(0, batch.quantityRemaining),
    0,
  );

  if (available < requestedQuantity) {
    throw new InsufficientStockError(requestedQuantity, available);
  }

  const sorted = [...batches]
    .filter((batch) => batch.quantityRemaining > 0)
    .sort(
      (left, right) =>
        left.expiryDate.localeCompare(right.expiryDate) ||
        left.receivedDate.localeCompare(right.receivedDate) ||
        left.id.localeCompare(right.id),
    );

  const allocations: BatchAllocation[] = [];
  let remaining = requestedQuantity;

  for (const batch of sorted) {
    if (remaining <= 0) break;

    const quantity = Math.min(batch.quantityRemaining, remaining);
    allocations.push({ batchId: batch.id, quantity });
    remaining = Number((remaining - quantity).toFixed(4));
  }

  return allocations;
}
