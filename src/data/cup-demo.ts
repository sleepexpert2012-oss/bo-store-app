export type DemoMaterial = {
  sku: string;
  name: string;
  category: "Nguyên liệu chính" | "Nguyên liệu phụ" | "Vật tư đóng gói";
  unit: "kg" | "g" | "ml" | "cái";
  cost: number;
  stock: number;
  minimum: number;
  batch: boolean;
  expiry: boolean;
};

export type DemoBomLine = {
  materialSku: string;
  quantity: number;
  wastagePercent: number;
};

export type DemoCupProduct = {
  number: number;
  sku: string;
  name: string;
  size: "400 ml" | "500 ml";
  price: number;
  category: string;
  bomVersion: string;
  effective: string;
  lines: DemoBomLine[];
};

export const demoMaterials: DemoMaterial[] = [
  { sku: "NL-BO-SAP", name: "Bơ sáp chín", category: "Nguyên liệu chính", unit: "kg", cost: 58_000, stock: 72.5, minimum: 20, batch: true, expiry: true },
  { sku: "NL-SUA-DAC", name: "Sữa đặc", category: "Nguyên liệu phụ", unit: "ml", cost: 48, stock: 18_000, minimum: 5_000, batch: true, expiry: true },
  { sku: "NL-SUA-TUOI", name: "Sữa tươi không đường", category: "Nguyên liệu phụ", unit: "ml", cost: 36, stock: 24_000, minimum: 6_000, batch: true, expiry: true },
  { sku: "NL-SUA-DUA", name: "Sữa dừa", category: "Nguyên liệu phụ", unit: "ml", cost: 62, stock: 9_500, minimum: 3_000, batch: true, expiry: true },
  { sku: "NL-CA-PHE", name: "Cốt cà phê", category: "Nguyên liệu phụ", unit: "ml", cost: 95, stock: 3_200, minimum: 1_000, batch: true, expiry: true },
  { sku: "NL-SAU-RIENG", name: "Cơm sầu riêng", category: "Nguyên liệu phụ", unit: "kg", cost: 185_000, stock: 8.4, minimum: 3, batch: true, expiry: true },
  { sku: "NL-CACAO", name: "Bột cacao", category: "Nguyên liệu phụ", unit: "g", cost: 380, stock: 2_400, minimum: 600, batch: true, expiry: true },
  { sku: "NL-KEM-DUA", name: "Kem dừa", category: "Nguyên liệu phụ", unit: "g", cost: 210, stock: 4_800, minimum: 1_500, batch: true, expiry: true },
  { sku: "NL-XOAI", name: "Xoài chín", category: "Nguyên liệu phụ", unit: "kg", cost: 42_000, stock: 15.8, minimum: 5, batch: true, expiry: true },
  { sku: "NL-CHUOI", name: "Chuối chín", category: "Nguyên liệu phụ", unit: "kg", cost: 28_000, stock: 12.2, minimum: 4, batch: true, expiry: true },
  { sku: "NL-WHEY", name: "Bột whey vanilla", category: "Nguyên liệu phụ", unit: "g", cost: 820, stock: 2_100, minimum: 700, batch: true, expiry: true },
  { sku: "NL-DUONG", name: "Nước đường", category: "Nguyên liệu phụ", unit: "ml", cost: 12, stock: 12_000, minimum: 3_000, batch: true, expiry: true },
  { sku: "NL-DA", name: "Đá viên tinh khiết", category: "Nguyên liệu phụ", unit: "g", cost: 2, stock: 48_000, minimum: 15_000, batch: false, expiry: false },
  { sku: "VT-LY-500", name: "Ly nhựa 500 ml", category: "Vật tư đóng gói", unit: "cái", cost: 1_350, stock: 620, minimum: 200, batch: true, expiry: false },
  { sku: "VT-LY-400", name: "Ly nhựa 400 ml", category: "Vật tư đóng gói", unit: "cái", cost: 1_150, stock: 280, minimum: 120, batch: true, expiry: false },
  { sku: "VT-NAP", name: "Nắp cầu", category: "Vật tư đóng gói", unit: "cái", cost: 650, stock: 740, minimum: 250, batch: true, expiry: false },
  { sku: "VT-ONG-HUT", name: "Ống hút lớn", category: "Vật tư đóng gói", unit: "cái", cost: 320, stock: 880, minimum: 300, batch: false, expiry: false },
  { sku: "VT-MUONG", name: "Muỗng nhựa", category: "Vật tư đóng gói", unit: "cái", cost: 280, stock: 410, minimum: 180, batch: false, expiry: false },
];

const common500: DemoBomLine[] = [
  { materialSku: "NL-SUA-DAC", quantity: 35, wastagePercent: 1 },
  { materialSku: "NL-SUA-TUOI", quantity: 80, wastagePercent: 1 },
  { materialSku: "NL-DUONG", quantity: 15, wastagePercent: 1 },
  { materialSku: "NL-DA", quantity: 180, wastagePercent: 3 },
  { materialSku: "VT-LY-500", quantity: 1, wastagePercent: 0 },
  { materialSku: "VT-NAP", quantity: 1, wastagePercent: 0 },
  { materialSku: "VT-ONG-HUT", quantity: 1, wastagePercent: 0 },
];

export const demoCupProducts: DemoCupProduct[] = [
  { number: 1, sku: "LY-BO-01", name: "Sinh tố bơ truyền thống", size: "500 ml", price: 45_000, category: "Sinh tố bơ", bomVersion: "v1", effective: "01/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.18, wastagePercent: 4 }, ...common500] },
  { number: 2, sku: "LY-BO-02", name: "Sinh tố bơ sữa dừa", size: "500 ml", price: 52_000, category: "Sinh tố bơ", bomVersion: "v1", effective: "01/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.17, wastagePercent: 4 }, { materialSku: "NL-SUA-DUA", quantity: 70, wastagePercent: 1 }, ...common500.filter((line) => line.materialSku !== "NL-SUA-TUOI")] },
  { number: 3, sku: "LY-BO-03", name: "Sinh tố bơ cà phê", size: "500 ml", price: 55_000, category: "Sinh tố bơ", bomVersion: "v1", effective: "05/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.17, wastagePercent: 4 }, { materialSku: "NL-CA-PHE", quantity: 35, wastagePercent: 2 }, ...common500] },
  { number: 4, sku: "LY-BO-04", name: "Bơ dầm sữa", size: "400 ml", price: 49_000, category: "Bơ dầm", bomVersion: "v1", effective: "05/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.22, wastagePercent: 4 }, { materialSku: "NL-SUA-DAC", quantity: 45, wastagePercent: 1 }, { materialSku: "NL-DA", quantity: 100, wastagePercent: 3 }, { materialSku: "VT-LY-400", quantity: 1, wastagePercent: 0 }, { materialSku: "VT-NAP", quantity: 1, wastagePercent: 0 }, { materialSku: "VT-MUONG", quantity: 1, wastagePercent: 0 }] },
  { number: 5, sku: "LY-BO-05", name: "Bơ dầm sầu riêng", size: "500 ml", price: 65_000, category: "Bơ dầm", bomVersion: "v1", effective: "10/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.18, wastagePercent: 4 }, { materialSku: "NL-SAU-RIENG", quantity: 0.08, wastagePercent: 5 }, { materialSku: "NL-SUA-DAC", quantity: 40, wastagePercent: 1 }, { materialSku: "NL-DA", quantity: 120, wastagePercent: 3 }, { materialSku: "VT-LY-500", quantity: 1, wastagePercent: 0 }, { materialSku: "VT-NAP", quantity: 1, wastagePercent: 0 }, { materialSku: "VT-MUONG", quantity: 1, wastagePercent: 0 }] },
  { number: 6, sku: "LY-BO-06", name: "Sinh tố bơ cacao", size: "500 ml", price: 55_000, category: "Sinh tố bơ", bomVersion: "v1", effective: "10/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.17, wastagePercent: 4 }, { materialSku: "NL-CACAO", quantity: 12, wastagePercent: 2 }, ...common500] },
  { number: 7, sku: "LY-BO-07", name: "Bơ kem dừa", size: "500 ml", price: 59_000, category: "Bơ kem", bomVersion: "v1", effective: "12/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.17, wastagePercent: 4 }, { materialSku: "NL-KEM-DUA", quantity: 60, wastagePercent: 2 }, ...common500] },
  { number: 8, sku: "LY-BO-08", name: "Sinh tố bơ xoài", size: "500 ml", price: 55_000, category: "Sinh tố trái cây", bomVersion: "v1", effective: "15/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.12, wastagePercent: 4 }, { materialSku: "NL-XOAI", quantity: 0.09, wastagePercent: 5 }, ...common500] },
  { number: 9, sku: "LY-BO-09", name: "Sinh tố bơ chuối", size: "500 ml", price: 49_000, category: "Sinh tố trái cây", bomVersion: "v1", effective: "15/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.13, wastagePercent: 4 }, { materialSku: "NL-CHUOI", quantity: 0.1, wastagePercent: 4 }, ...common500] },
  { number: 10, sku: "LY-BO-10", name: "Sinh tố bơ protein", size: "500 ml", price: 69_000, category: "Dinh dưỡng", bomVersion: "v1", effective: "20/07/2026", lines: [{ materialSku: "NL-BO-SAP", quantity: 0.16, wastagePercent: 4 }, { materialSku: "NL-WHEY", quantity: 30, wastagePercent: 1 }, ...common500.filter((line) => line.materialSku !== "NL-SUA-DAC")] },
];

export function getDemoMaterial(sku: string) {
  return demoMaterials.find((material) => material.sku === sku);
}

export function calculateDemoBomCost(product: DemoCupProduct) {
  return product.lines.reduce((total, line) => {
    const material = getDemoMaterial(line.materialSku);
    if (!material) return total;
    return total + line.quantity * (1 + line.wastagePercent / 100) * material.cost;
  }, 0);
}
