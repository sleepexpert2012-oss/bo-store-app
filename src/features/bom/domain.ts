export type BomComponent = {
  id: string;
  quantity: number;
  wastagePercent: number;
};

export type ScaledBomComponent = BomComponent & {
  netQuantity: number;
  requiredQuantity: number;
};

export function scaleBomRequirements(
  outputQuantity: number,
  targetQuantity: number,
  components: BomComponent[],
): ScaledBomComponent[] {
  if (outputQuantity <= 0 || !Number.isFinite(outputQuantity)) {
    throw new RangeError("Sản lượng chuẩn của BOM phải lớn hơn 0.");
  }

  if (targetQuantity <= 0 || !Number.isFinite(targetQuantity)) {
    throw new RangeError("Sản lượng cần tính phải lớn hơn 0.");
  }

  const scale = targetQuantity / outputQuantity;

  return components.map((component) => {
    if (
      !Number.isFinite(component.quantity) ||
      !Number.isFinite(component.wastagePercent) ||
      component.quantity <= 0 ||
      component.wastagePercent < 0 ||
      component.wastagePercent > 100
    ) {
      throw new RangeError("Định mức thành phần không hợp lệ.");
    }

    const netQuantity = component.quantity * scale;
    const requiredQuantity = netQuantity * (1 + component.wastagePercent / 100);

    return {
      ...component,
      netQuantity,
      requiredQuantity,
    };
  });
}
