export type PhaseStatus = "done" | "active" | "queued";

export type ProjectPhase = {
  id: number;
  name: string;
  shortName: string;
  description: string;
  status: PhaseStatus;
  completedTasks: number;
  totalTasks: number;
  tasks: string[];
};

export const projectPhases: ProjectPhase[] = [
  {
    id: 0,
    name: "Quy trình & nền tảng",
    shortName: "Process & foundation",
    description: "Bản đồ vận hành, ứng dụng nền, design system, PWA, cấu hình và kiểm thử.",
    status: "done",
    completedTasks: 8,
    totalTasks: 8,
    tasks: [
      "Sơ đồ quy trình vận hành",
      "Khởi tạo Next.js, TypeScript và Tailwind",
      "Thiết lập ngôn ngữ và nhận diện Bơ Store",
      "Tạo màn hình đo lường tiến độ",
      "Kết nối Supabase an toàn",
      "Thiết lập PWA và chế độ ngoại tuyến",
      "Thiết lập Vitest",
      "Hoàn thiện tài liệu môi trường",
    ],
  },
  {
    id: 1,
    name: "Đăng nhập & Master Data",
    shortName: "Auth & master data",
    description: "Phân quyền và quản lý sản phẩm, vật tư, đơn vị, danh mục, đối tác và người dùng.",
    status: "active",
    completedTasks: 6,
    totalTasks: 8,
    tasks: ["Đăng nhập", "Phân quyền", "Hub Master Data", "Sản phẩm", "Vật tư", "Đơn vị & danh mục", "Nhà cung cấp & khách hàng", "Người dùng"],
  },
  {
    id: 2,
    name: "BOM & đóng gói",
    shortName: "BOM & production",
    description: "Phiên bản định mức, nhu cầu vật tư, lệnh đóng gói và truy xuất lô.",
    status: "queued",
    completedTasks: 3,
    totalTasks: 6,
    tasks: ["Schema BOM", "Màn hình định mức", "Kích hoạt phiên bản", "Lệnh đóng gói", "Hoàn thành transaction", "Truy xuất lô"],
  },
  {
    id: 3,
    name: "Mua hàng",
    shortName: "Purchasing",
    description: "Đơn mua sản phẩm/vật tư, nhận hàng theo lô và trả nhà cung cấp.",
    status: "active",
    completedTasks: 3,
    totalTasks: 4,
    tasks: ["Đơn mua", "Nhận hàng", "Tạo lô sản phẩm/vật tư", "Trả nhà cung cấp"],
  },
  {
    id: 4,
    name: "Bán hàng",
    shortName: "Sales",
    description: "POS, đơn online, FEFO, trả hàng và bán công nợ.",
    status: "active",
    completedTasks: 5,
    totalTasks: 6,
    tasks: ["POS", "Phân bổ FEFO", "Thanh toán", "Đơn online", "Trả hàng", "Công nợ khách"],
  },
  {
    id: 5,
    name: "Tồn kho",
    shortName: "Inventory",
    description: "Theo dõi lô, hao hụt, kiểm kê và đối soát định mức tháng.",
    status: "done",
    completedTasks: 6,
    totalTasks: 6,
    tasks: ["Tổng quan tồn", "Cảnh báo", "Hao hụt", "Kiểm kê", "Đối soát tháng", "Xuất CSV"],
  },
  {
    id: 6,
    name: "Sổ quỹ, P&L & phân tích",
    shortName: "Finance",
    description: "Phiếu thu/chi chuẩn hóa, dòng tiền và báo cáo lãi lỗ; công nợ quản lý tại Đối tác.",
    status: "done",
    completedTasks: 3,
    totalTasks: 3,
    tasks: ["Sổ quỹ", "Mã khoản mục", "Lãi lỗ"],
  },
  {
    id: 7,
    name: "Dashboard & báo cáo",
    shortName: "Reports",
    description: "Chỉ số vận hành, biểu đồ doanh thu và báo cáo xuất CSV.",
    status: "done",
    completedTasks: 4,
    totalTasks: 4,
    tasks: ["Dashboard", "Biểu đồ", "Báo cáo", "Xuất dữ liệu"],
  },
  {
    id: 8,
    name: "Quản trị & hoàn thiện",
    shortName: "Admin & release",
    description: "Nhật ký, cài đặt, seed data, QA và tài liệu triển khai.",
    status: "queued",
    completedTasks: 4,
    totalTasks: 6,
    tasks: ["Nhật ký", "Cài đặt", "Seed data", "QA", "README", "Kiểm tra phát hành"],
  },
];

export const progressSummary = projectPhases.reduce(
  (summary, phase) => ({
    completed: summary.completed + phase.completedTasks,
    total: summary.total + phase.totalTasks,
  }),
  { completed: 0, total: 0 },
);
