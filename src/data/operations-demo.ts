export const demoSuppliers = [
  { code: "NCC-001", name: "Vườn Bơ Đắk Lắk", phone: "0903 218 456", group: "Bơ tươi", debt: 8_450_000 },
  { code: "NCC-002", name: "Sữa Việt Food", phone: "0918 540 226", group: "Sữa & nguyên liệu", debt: 3_280_000 },
  { code: "NCC-003", name: "Bao Bì Xanh", phone: "028 3812 3399", group: "Ly, nắp, ống hút", debt: 1_760_000 },
  { code: "NCC-004", name: "Trái Cây Cao Nguyên", phone: "0974 228 118", group: "Trái cây phụ", debt: 0 },
];

export const demoCustomers = [
  { name: "Nguyễn Minh Anh", phone: "0908 112 233", type: "Khách lẻ", points: 128, spent: 2_840_000 },
  { name: "Công ty An Nhiên", phone: "028 3939 2211", type: "Khách sỉ", points: 420, spent: 12_600_000 },
  { name: "Trần Hoàng Nam", phone: "0932 445 890", type: "Khách lẻ", points: 86, spent: 1_920_000 },
  { name: "Phòng gym FitGo", phone: "0902 117 770", type: "Khách sỉ", points: 310, spent: 9_480_000 },
];

export const demoPurchaseOrders = [
  { code: "PO-260727-01", supplier: "Vườn Bơ Đắk Lắk", date: "27/07/2026", expected: "27/07/2026", lines: 2, total: 8_450_000, status: "Chờ nhận" },
  { code: "PO-260726-03", supplier: "Bao Bì Xanh", date: "26/07/2026", expected: "28/07/2026", lines: 4, total: 3_180_000, status: "Đã đặt" },
  { code: "PO-260725-02", supplier: "Sữa Việt Food", date: "25/07/2026", expected: "26/07/2026", lines: 5, total: 4_620_000, status: "Đã nhận" },
  { code: "PO-260723-01", supplier: "Trái Cây Cao Nguyên", date: "23/07/2026", expected: "23/07/2026", lines: 3, total: 2_940_000, status: "Đã nhận" },
  { code: "PO-260720-02", supplier: "Vườn Bơ Đắk Lắk", date: "20/07/2026", expected: "20/07/2026", lines: 1, total: 6_960_000, status: "Đã nhận" },
];

export const demoIngredientBatches = [
  { code: "BO-260727-A", material: "Bơ sáp chín", received: "27/07", expiry: "29/07", ripeness: "Chín", remaining: 18.5, unit: "kg", cost: 59_000, status: "Dùng trước" },
  { code: "BO-260726-B", material: "Bơ sáp chín", received: "26/07", expiry: "30/07", ripeness: "Gần chín", remaining: 24.0, unit: "kg", cost: 57_000, status: "Tốt" },
  { code: "BO-260725-C", material: "Bơ sáp chín", received: "25/07", expiry: "28/07", ripeness: "Chín", remaining: 8.2, unit: "kg", cost: 56_000, status: "Gấp" },
  { code: "SUA-260725", material: "Sữa tươi không đường", received: "25/07", expiry: "29/07", ripeness: "—", remaining: 8_400, unit: "ml", cost: 36, status: "Dùng trước" },
  { code: "SR-260724", material: "Cơm sầu riêng", received: "24/07", expiry: "31/07", ripeness: "—", remaining: 4.8, unit: "kg", cost: 185_000, status: "Tốt" },
];

export const demoCashTransactions = [
  { code: "PT-0727-028", time: "11:26", type: "Thu", category: "Bán hàng", account: "Tiền mặt", amount: 265_000, note: "POS-0727-028" },
  { code: "PT-0727-027", time: "11:18", type: "Thu", category: "Bán hàng", account: "Ngân hàng", amount: 159_000, note: "QR · POS-0727-027" },
  { code: "PC-0727-006", time: "10:05", type: "Chi", category: "Vận chuyển", account: "Tiền mặt", amount: 180_000, note: "Giao bơ từ kho" },
  { code: "PT-0727-026", time: "09:44", type: "Thu", category: "Bán hàng", account: "Tiền mặt", amount: 98_000, note: "POS-0727-026" },
  { code: "PC-0727-005", time: "08:20", type: "Chi", category: "Mua hàng", account: "Ngân hàng", amount: 2_500_000, note: "Thanh toán PO-260725-02" },
];

export const demoDebts = [
  { party: "Vườn Bơ Đắk Lắk", kind: "Phải trả", original: 8_450_000, remaining: 8_450_000, due: "02/08/2026", status: "Sắp đến hạn" },
  { party: "Sữa Việt Food", kind: "Phải trả", original: 4_620_000, remaining: 2_120_000, due: "30/07/2026", status: "Một phần" },
  { party: "Công ty An Nhiên", kind: "Phải thu", original: 3_260_000, remaining: 1_480_000, due: "25/07/2026", status: "Quá hạn" },
  { party: "Phòng gym FitGo", kind: "Phải thu", original: 2_850_000, remaining: 2_850_000, due: "05/08/2026", status: "Còn hạn" },
];
