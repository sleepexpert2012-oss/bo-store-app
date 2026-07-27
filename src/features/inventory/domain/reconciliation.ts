export type ReconciliationInput = {
  openingStock: number;
  purchasedIn: number;
  productionIn: number;
  soldOut: number;
  productionOut: number;
  otherOut: number;
  actualClosing: number;
  recordedWastage: number;
  normPercent: number;
  unitCost: number;
};

export type ReconciliationResult = {
  theoreticalClosing: number;
  actualWastage: number;
  wastagePercent: number;
  status: "dat" | "vuot_dinh_muc";
  overLimitQuantity: number;
  overLimitValue: number;
};

export function reconcileMonthlyWastage(input: ReconciliationInput): ReconciliationResult {
  const values = Object.values(input);
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new RangeError("Dữ liệu đối soát phải là số không âm.");
  }

  const inboundBase = input.openingStock + input.purchasedIn + input.productionIn;
  const theoreticalClosing =
    input.openingStock +
    input.purchasedIn +
    input.productionIn -
    input.soldOut -
    input.productionOut -
    input.otherOut;
  const actualWastage =
    theoreticalClosing - input.actualClosing + input.recordedWastage;
  const wastagePercent = inboundBase > 0 ? (actualWastage / inboundBase) * 100 : 0;
  const allowedQuantity = inboundBase * (input.normPercent / 100);
  const overLimitQuantity = Math.max(0, actualWastage - allowedQuantity);

  return {
    theoreticalClosing,
    actualWastage,
    wastagePercent,
    status: wastagePercent <= input.normPercent ? "dat" : "vuot_dinh_muc",
    overLimitQuantity,
    overLimitValue: overLimitQuantity * input.unitCost,
  };
}
