import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Environment variables may already be provided by the shell or deployment.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const accounts = [
  { email: "admin@bostore.vn", full_name: "Chủ cửa hàng", role: "admin" },
  { email: "thungan@bostore.vn", full_name: "Nhân viên thu ngân", role: "cashier" },
  { email: "kho@bostore.vn", full_name: "Nhân viên kho", role: "warehouse" },
];

const suppliers = [
  { code: "NCC-001", name: "Vườn Bơ Đắk Lắk", phone: "0903218456", address: "Đắk Lắk", is_active: true },
  { code: "NCC-002", name: "Sữa Việt Food", phone: "0918540226", address: "TP. Hồ Chí Minh", is_active: true },
  { code: "NCC-003", name: "Bao Bì Xanh", phone: "02838123399", address: "TP. Hồ Chí Minh", is_active: true },
  { code: "NCC-004", name: "Trái Cây Cao Nguyên", phone: "0974228118", address: "Lâm Đồng", is_active: true },
];

const customers = [
  { name: "Nguyễn Minh Anh", phone: "0908112233", type: "retail", loyalty_points: 128, is_active: true },
  { name: "Công ty An Nhiên", phone: "02839392211", type: "wholesale", loyalty_points: 420, is_active: true },
  { name: "Trần Hoàng Nam", phone: "0932445890", type: "retail", loyalty_points: 86, is_active: true },
  { name: "Phòng gym FitGo", phone: "0902117770", type: "wholesale", loyalty_points: 310, is_active: true },
];

const materials = [
  ["NL-BO-SAP", "Bơ sáp chín", "Nguyên liệu chính", "kg", 58000, true, true, true],
  ["NL-SUA-DAC", "Sữa đặc", "Nguyên liệu phụ", "ml", 48, true, true, false],
  ["NL-SUA-TUOI", "Sữa tươi không đường", "Nguyên liệu phụ", "ml", 36, true, true, false],
  ["NL-SUA-DUA", "Sữa dừa", "Nguyên liệu phụ", "ml", 62, true, true, false],
  ["NL-CA-PHE", "Cốt cà phê", "Nguyên liệu phụ", "ml", 95, true, true, false],
  ["NL-SAU-RIENG", "Cơm sầu riêng", "Nguyên liệu phụ", "kg", 185000, true, true, false],
  ["NL-CACAO", "Bột cacao", "Nguyên liệu phụ", "g", 380, true, true, false],
  ["NL-KEM-DUA", "Kem dừa", "Nguyên liệu phụ", "g", 210, true, true, false],
  ["NL-XOAI", "Xoài chín", "Nguyên liệu phụ", "kg", 42000, true, true, false],
  ["NL-CHUOI", "Chuối chín", "Nguyên liệu phụ", "kg", 28000, true, true, false],
  ["NL-WHEY", "Bột whey vanilla", "Nguyên liệu phụ", "g", 820, true, true, false],
  ["NL-DUONG", "Nước đường", "Nguyên liệu phụ", "ml", 12, true, true, false],
  ["NL-DA", "Đá viên tinh khiết", "Nguyên liệu phụ", "g", 2, false, false, false],
  ["VT-LY-500", "Ly nhựa 500 ml", "Vật tư đóng gói", "cai", 1350, true, false, false],
  ["VT-LY-400", "Ly nhựa 400 ml", "Vật tư đóng gói", "cai", 1150, true, false, false],
  ["VT-NAP", "Nắp cầu", "Vật tư đóng gói", "cai", 650, true, false, false],
  ["VT-ONG-HUT", "Ống hút lớn", "Vật tư đóng gói", "cai", 320, false, false, false],
  ["VT-MUONG", "Muỗng nhựa", "Vật tư đóng gói", "cai", 280, false, false, false],
].map(([sku, name, category, uom_code, default_unit_cost, track_by_batch, requires_expiry, tracks_ripeness]) => ({
  sku, name, category, uom_code, default_unit_cost, track_by_batch, requires_expiry, tracks_ripeness,
  material_type: String(sku).startsWith("VT-") ? "packaging" : "ingredient",
  min_stock_alert: String(sku).startsWith("VT-") ? 100 : 5,
  is_active: true, is_demo: true,
}));

const products = [
  ["LY-BO-01", "Sinh tố bơ truyền thống", "Sinh tố bơ", 45000, "500 ml"],
  ["LY-BO-02", "Sinh tố bơ sữa dừa", "Sinh tố bơ", 52000, "500 ml"],
  ["LY-BO-03", "Sinh tố bơ cà phê", "Sinh tố bơ", 55000, "500 ml"],
  ["LY-BO-04", "Bơ dầm sữa", "Bơ dầm", 49000, "400 ml"],
  ["LY-BO-05", "Bơ dầm sầu riêng", "Bơ dầm", 65000, "500 ml"],
  ["LY-BO-06", "Sinh tố bơ cacao", "Sinh tố bơ", 55000, "500 ml"],
  ["LY-BO-07", "Bơ kem dừa", "Bơ kem", 59000, "500 ml"],
  ["LY-BO-08", "Sinh tố bơ xoài", "Sinh tố trái cây", 55000, "500 ml"],
  ["LY-BO-09", "Sinh tố bơ chuối", "Sinh tố trái cây", 49000, "500 ml"],
  ["LY-BO-10", "Sinh tố bơ protein", "Dinh dưỡng", 69000, "500 ml"],
].map(([sku, name, category, sale_price, serving_size]) => ({
  sku, name, category, sale_price, serving_size,
  unit: "ly", product_type: "packed", fulfillment_mode: "made_to_order",
  wholesale_price: Math.round(Number(sale_price) * 0.9),
  min_stock_alert: 0, wastage_norm_percent: 5, is_active: true,
  is_demo: true,
}));

const common = [
  ["NL-SUA-DAC", 35, 1],
  ["NL-SUA-TUOI", 80, 1],
  ["NL-DUONG", 15, 1],
  ["NL-DA", 180, 3],
  ["VT-LY-500", 1, 0],
  ["VT-NAP", 1, 0],
  ["VT-ONG-HUT", 1, 0],
];

const bomLines = {
  "LY-BO-01": [["NL-BO-SAP", 0.18, 4], ...common],
  "LY-BO-02": [["NL-BO-SAP", 0.17, 4], ["NL-SUA-DUA", 70, 1], ...common.filter(([sku]) => sku !== "NL-SUA-TUOI")],
  "LY-BO-03": [["NL-BO-SAP", 0.17, 4], ["NL-CA-PHE", 35, 2], ...common],
  "LY-BO-04": [["NL-BO-SAP", 0.22, 4], ["NL-SUA-DAC", 45, 1], ["NL-DA", 100, 3], ["VT-LY-400", 1, 0], ["VT-NAP", 1, 0], ["VT-MUONG", 1, 0]],
  "LY-BO-05": [["NL-BO-SAP", 0.18, 4], ["NL-SAU-RIENG", 0.08, 5], ["NL-SUA-DAC", 40, 1], ["NL-DA", 120, 3], ["VT-LY-500", 1, 0], ["VT-NAP", 1, 0], ["VT-MUONG", 1, 0]],
  "LY-BO-06": [["NL-BO-SAP", 0.17, 4], ["NL-CACAO", 12, 2], ...common],
  "LY-BO-07": [["NL-BO-SAP", 0.17, 4], ["NL-KEM-DUA", 60, 2], ...common],
  "LY-BO-08": [["NL-BO-SAP", 0.12, 4], ["NL-XOAI", 0.09, 5], ...common],
  "LY-BO-09": [["NL-BO-SAP", 0.13, 4], ["NL-CHUOI", 0.1, 4], ...common],
  "LY-BO-10": [["NL-BO-SAP", 0.16, 4], ["NL-WHEY", 30, 1], ...common.filter(([sku]) => sku !== "NL-SUA-DAC")],
};

const openingStock = new Map([
  ["NL-BO-SAP", 72.5], ["NL-SUA-DAC", 18000], ["NL-SUA-TUOI", 24000],
  ["NL-SUA-DUA", 9500], ["NL-CA-PHE", 3200], ["NL-SAU-RIENG", 8.4],
  ["NL-CACAO", 2400], ["NL-KEM-DUA", 4800], ["NL-XOAI", 15.8],
  ["NL-CHUOI", 12.2], ["NL-WHEY", 2100], ["NL-DUONG", 12000],
  ["NL-DA", 48000], ["VT-LY-500", 620], ["VT-LY-400", 280],
  ["VT-NAP", 740], ["VT-ONG-HUT", 880], ["VT-MUONG", 410],
]);

async function ensureAccounts() {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  const byEmail = new Map(data.users.map((user) => [user.email, user]));
  const profiles = [];

  for (const account of accounts) {
    let user = byEmail.get(account.email);
    if (!user) {
      const result = await supabase.auth.admin.createUser({
        email: account.email,
        password: "Demo@123",
        email_confirm: true,
      });
      if (result.error) throw result.error;
      user = result.data.user;
    }
    profiles.push({ id: user.id, full_name: account.full_name, role: account.role, is_active: true });
  }

  const result = await supabase.from("profiles").upsert(profiles);
  if (result.error) throw result.error;
  return profiles.find((profile) => profile.role === "admin").id;
}

async function seed() {
  console.log("Đang tạo tài khoản demo...");
  const adminId = await ensureAccounts();

  for (const tableData of [
    ["suppliers", suppliers, "code"],
    ["customers", customers, "phone"],
    ["materials", materials, "sku"],
    ["products", products, "sku"],
  ]) {
    const [table, rows, onConflict] = tableData;
    const result = await supabase.from(table).upsert(rows, { onConflict });
    if (result.error) throw result.error;
  }

  const [{ data: productRows, error: productError }, { data: materialRows, error: materialError }] =
    await Promise.all([
      supabase.from("products").select("id, sku").in("sku", products.map((item) => item.sku)),
      supabase.from("materials").select("id, sku").in("sku", materials.map((item) => item.sku)),
    ]);
  if (productError) throw productError;
  if (materialError) throw materialError;

  const productIds = new Map(productRows.map((item) => [item.sku, item.id]));
  const materialIds = new Map(materialRows.map((item) => [item.sku, item.id]));

  for (const material of materials) {
    const materialId = materialIds.get(material.sku);
    const batchCode = `OPEN-${material.sku}-20260727`;
    const existingBatch = await supabase
      .from("material_batches")
      .select("id")
      .eq("material_id", materialId)
      .eq("batch_code", batchCode)
      .maybeSingle();
    if (existingBatch.error) throw existingBatch.error;
    if (existingBatch.data) continue;

    const quantity = openingStock.get(material.sku);
    const batch = await supabase
      .from("material_batches")
      .insert({
        material_id: materialId,
        batch_code: batchCode,
        received_date: "2026-07-27",
        expiry_date: material.requires_expiry ? "2027-07-27" : null,
        ripeness: material.tracks_ripeness ? "chin" : null,
        unit_cost: material.default_unit_cost,
        qty_received: quantity,
        qty_remaining: quantity,
      })
      .select("id")
      .single();
    if (batch.error) throw batch.error;

    const movement = await supabase.from("material_stock_movements").insert({
      material_id: materialId,
      material_batch_id: batch.data.id,
      type: "adjust_in",
      qty: quantity,
      reason: "Tồn đầu kỳ dữ liệu demo",
      ref_table: "seed",
      ref_id: batch.data.id,
      created_by: adminId,
    });
    if (movement.error) throw movement.error;
  }

  for (const product of products) {
    const productId = productIds.get(product.sku);
    const existing = await supabase.from("boms").select("id").eq("product_id", productId).eq("version", 1).maybeSingle();
    if (existing.error) throw existing.error;

    let bomId = existing.data?.id;
    if (!bomId) {
      const created = await supabase.from("boms").insert({
        product_id: productId,
        version: 1,
        status: "active",
        output_qty: 1,
        effective_from: "2026-07-01",
        created_by: adminId,
        approved_by: adminId,
        approved_at: new Date().toISOString(),
        is_demo: true,
      }).select("id").single();
      if (created.error) throw created.error;
      bomId = created.data.id;
    } else {
      const marked = await supabase.from("boms").update({ is_demo: true }).eq("id", bomId);
      if (marked.error) throw marked.error;
    }

    const removed = await supabase.from("bom_items").delete().eq("bom_id", bomId);
    if (removed.error) throw removed.error;
    const lines = bomLines[product.sku].map(([sku, qty, process_wastage_percent], index) => ({
      bom_id: bomId,
      material_id: materialIds.get(sku),
      qty,
      process_wastage_percent,
      sequence: index + 1,
    }));
    const inserted = await supabase.from("bom_items").insert(lines);
    if (inserted.error) throw inserted.error;
  }

  console.log("✅ Seed hoàn tất: 3 tài khoản, 4 NCC, 4 khách hàng, 18 NVL/vật tư có tồn đầu kỳ, 10 sản phẩm và 10 BOM.");
}

seed().catch((error) => {
  console.error("Seed thất bại:", error.message ?? error);
  process.exit(1);
});
