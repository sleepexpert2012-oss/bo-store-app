export const financeCategories = [
  { code: "DT-BH-001", name: "Doanh thu bán lẻ", type: "Thu", section: "Doanh thu" },
  { code: "DT-BH-002", name: "Doanh thu bán sỉ", type: "Thu", section: "Doanh thu" },
  { code: "DT-KH-001", name: "Thu nhập khác", type: "Thu", section: "Thu nhập khác" },
  { code: "TC-VAY-001", name: "Thu tiền vay", type: "Thu", section: "Không vào P&L" },
  { code: "TS-HTK-001", name: "Mua nguyên vật liệu nhập kho", type: "Chi", section: "Không vào P&L" },
  { code: "CP-MB-001", name: "Phí thuê mặt bằng", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-NS-001", name: "Lương và nhân công", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-DN-001", name: "Chi phí điện", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-DN-002", name: "Chi phí nước", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-VC-001", name: "Phí vận chuyển", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-MKT-001", name: "Chi phí marketing", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-CC-001", name: "Công cụ dụng cụ nhỏ", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-KH-001", name: "Khấu hao tài sản", type: "Chi", section: "Chi phí vận hành" },
  { code: "CP-KH-002", name: "Chi phí khác", type: "Chi", section: "Chi phí khác" },
  { code: "TS-TSC-001", name: "Mua tài sản cố định", type: "Chi", section: "Không vào P&L" },
  { code: "TC-VAY-002", name: "Trả gốc vay", type: "Chi", section: "Không vào P&L" },
] as const;

export const pnlLines = [
  { code: "DT", name: "Doanh thu thuần", amount: 286_400_000, level: 0, strong: true },
  { code: "GV", name: "Giá vốn theo BOM", amount: -104_800_000, level: 1 },
  { code: "LN-GOP", name: "Lợi nhuận gộp", amount: 181_600_000, level: 0, strong: true },
  { code: "CP-MB", name: "Phí thuê mặt bằng", amount: -24_000_000, level: 1 },
  { code: "CP-NS", name: "Lương và nhân công", amount: -28_500_000, level: 1 },
  { code: "CP-DN", name: "Điện, nước", amount: -7_600_000, level: 1 },
  { code: "CP-VC", name: "Vận chuyển", amount: -4_800_000, level: 1 },
  { code: "CP-MKT", name: "Marketing", amount: -5_200_000, level: 1 },
  { code: "CP-KH", name: "Chi phí khác", amount: -2_500_000, level: 1 },
  { code: "LN-HD", name: "Lợi nhuận hoạt động", amount: 109_000_000, level: 0, strong: true },
];

export const pnlTrend = [
  { month: "T2", revenue: 228, profit: 72 },
  { month: "T3", revenue: 244, profit: 81 },
  { month: "T4", revenue: 238, profit: 76 },
  { month: "T5", revenue: 263, profit: 93 },
  { month: "T6", revenue: 274, profit: 101 },
  { month: "T7", revenue: 286.4, profit: 109 },
];
