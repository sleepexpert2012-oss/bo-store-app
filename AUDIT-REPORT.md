# 1. Tóm tắt

Ứng dụng hiện chạy tốt ở mức **demo giao diện**: `type-check`, lint, build và 6 unit test đều đạt; 20 route chính/PWA resource được smoke-test và trả HTTP 200 (route `/` trả 307 đúng thiết kế). Tuy nhiên, trạng thái hiện tại chưa đạt mục tiêu “vận hành đầy đủ” của đặc tả: phần lớn màn hình đọc dữ liệu hard-code và mutation chỉ cập nhật React state, không ghi Supabase. Có **8 lỗi Nghiêm trọng, 8 lỗi Trung bình và 5 lỗi Nhẹ** được xác nhận. Sáu luồng database trọng yếu (nhận hàng, POS, hao hụt, trả hàng, kiểm kê, đối soát tháng) không thể chạy end-to-end; `npm run seed` dừng vì thiếu `.env.local`, đồng thời code cũng chưa có các RPC transaction tương ứng. RLS/revoke trên các bảng public được khai báo tương đối nhất quán và không phát hiện secret thật trong cây file, nhưng chưa thể kiểm chứng trên một Supabase đã migrate. Lỗi tính toán rõ nhất là đối soát tháng đang bỏ qua `production_in` và `production_out`, nên sai công thức nguồn. Tổ chức thông tin còn trùng doanh thu/xếp hạng/chi phí giữa Tổng quan, Báo cáo và P&L. Khuyến nghị Phase 2 ưu tiên transaction database và tính đúng trước, sau đó mới tinh gọn màn hình.

# 2. Lỗi (Bugs)

| # | Mức độ | Màn hình/File | Mô tả | Cách tái hiện | Đề xuất sửa |
|---|---|---|---|---|---|
| 1 | Nghiêm trọng | `src/features/pos/pos-screen.tsx:73-96` | “Thanh toán & trừ nguyên vật liệu” chỉ xóa giỏ và hiện thông báo; không tạo `sales_orders`, consumption, movement, COGS hoặc cash transaction. | Thêm món → thanh toán → tải lại trang; đơn và tồn kho không thay đổi. | Tạo RPC checkout có row lock, FEFO, consumption, movement, COGS và payment trong một transaction; gọi qua Server Action. |
| 2 | Nghiêm trọng | `src/features/purchasing/purchasing-screen.tsx:36-60` | Tạo/nhận đơn mua chỉ cập nhật state; không tạo batch, `purchase_in`, nợ NCC hoặc phiếu chi. | Tạo đơn → Nhận hàng → tải lại; đơn biến mất, kho/nợ không đổi. | RPC nhận hàng nguyên tử, nhập số đạt/từ chối, batch/hạn dùng/độ chín, ledger và debt/cash. |
| 3 | Nghiêm trọng | `supabase/migrations/*`; tìm kiếm chỉ thấy `set_updated_at` và `cleanup_demo_data` | Không có RPC transaction bắt buộc cho receiving, checkout, return, wastage, stocktake close, debt payment, production completion. | `rg 'create.*function|\\.rpc\\('`; không có các hàm nghiệp vụ trên. | Bổ sung từng RPC theo ranh giới transaction trong spec, kèm kiểm thử database/concurrency. |
| 4 | Nghiêm trọng | `src/features/inventory/domain/reconciliation.ts:1-27` | Công thức đối soát thiếu `production_in` và `production_out`; mẫu input cũng không có hai trường này. | Đối chiếu với công thức spec; hàm chỉ dùng opening + purchased − sold − other. | Mở rộng input và công thức đúng; thêm test có cả production in/out và zero denominator. |
| 5 | Nghiêm trọng | `src/app/(store)/ton-kho/page.tsx:12-19` | Nút Ghi hao hụt/Mở kiểm kê là nút tĩnh; không có luồng `wastage_out`, stocktake hoặc adjustment. | Nhấn hai nút, không có modal/navigation/mutation. | Tạo form + Server Action/RPC; khóa kiểm kê đã đóng và ghi movement nguyên tử. |
| 6 | Nghiêm trọng | Không có route/action trả hàng; `sales_orders` chỉ có schema | Không thể xử lý hoàn/trả hàng, refund, nhập lại hoặc ghi hao hụt. | Kiểm kê route và action; không có màn hình hay mutation return. | Thêm luồng trả từ đơn gốc đúng phạm vi spec, không tạo màn hình độc lập nếu có thể dùng drawer chi tiết đơn. |
| 7 | Nghiêm trọng | `src/app/(store)/layout.tsx:4-6`, `src/features/auth/session.ts:49-52` | Chỉ kiểm tra “có profile”, không có route-level RBAC; cashier/warehouse có thể mở mọi module nếu biết URL. | Đăng nhập từng role trên Supabase rồi mở `/quan-tri`, `/bom`, `/mua-hang` `[cần kiểm chứng runtime]`; code không có predicate role. | Policy route/module và kiểm tra role lại trong mọi Server Action/RPC. |
| 8 | Nghiêm trọng | `scripts/seed.mjs:120-182` | Seed chỉ tạo 3 user, 18 vật tư, 10 sản phẩm, 10 BOM; thiếu 30 ngày giao dịch, lô, PO, production, 60 sales, debt, wastage, stocktake, reconciliation. | Chạy/đọc seed; log cuối xác nhận chỉ bốn nhóm dữ liệu. | Hoàn thiện seed idempotent đúng dữ liệu acceptance và thêm bước verify counts. |
| 9 | Trung bình | `src/features/bom/bom-builder-dialog.tsx:37-42,70-71` | Lưu/kích hoạt BOM chỉ hiện thông báo demo; không version, approval hoặc deactivate BOM cũ. | Tạo BOM v2 → đóng/tải lại; danh sách vẫn v1. | Server validation + RPC activate; active BOM bất biến, admin-only, lưu audit. |
| 10 | Trung bình | `src/app/(store)/san-xuat/page.tsx:16-19` | Production/chuẩn bị chỉ là trang tĩnh; không có state machine hoặc hoàn tất tiêu hao. | Nhấn Tạo lệnh chuẩn bị; không xảy ra gì. | Hoàn thiện draft → released → in_progress → completed/cancelled và transaction completion. |
| 11 | Trung bình | `src/features/finance/cash-voucher-form.tsx:53-66` | Nút lưu phiếu thu/chi là `type="button"` không handler; sổ quỹ/P&L vẫn hard-code. | Mở modal → điền → Lưu; không phản hồi/không ghi dữ liệu. | Server Action Zod + insert `cash_transactions` với `finance_category_id`; reload data server-side. |
| 12 | Trung bình | `src/app/(store)/quan-tri/page.tsx:39-66` | Thêm user, lưu settings, thêm tài khoản ngân hàng chưa hoạt động; nút ngân hàng bị disabled cố định. | Nhấn các nút hoặc nhập form; không lưu. | Tách admin actions có authorization; không lưu secret ngân hàng; phản hồi lỗi inline. |
| 13 | Trung bình | `src/app/(store)/san-pham/page.tsx:16,59`, `src/app/(store)/vat-tu/page.tsx:18,62`, `src/app/(store)/doi-tac/page.tsx:10` | CRUD Master Data là nút tĩnh; không có search/pagination/error/empty state như spec. | Nhấn Thêm/Sửa; không có form. | Một pattern drawer CRUD dùng chung, repository server-side và soft-disable thay vì xóa. |
| 14 | Trung bình | `src/app/(store)/bao-cao/page.tsx:12-17` | Bộ lọc kỳ và Xuất CSV không hoạt động; chart/table dùng mảng hard-code. | Nhấn Tháng 07/2026 hoặc Xuất CSV; không có hành vi. | Query report server-side theo kỳ; export cùng dataset đang hiển thị. |
| 15 | Trung bình | `supabase/migrations/20260727040809_initial_schema.sql:332-334`; không có mutation transaction | Service role có toàn quyền bảng và `qty_remaining` có thể bị update trực tiếp; chưa có cơ chế DB đảm bảo ledger và cache luôn đồng bộ. | Kiểm tra grants và absence của mutation RPC/trigger invariant. | Chỉ cho application mutation qua RPC; row lock + movement/cache update cùng transaction; test rollback. |
| 16 | Trung bình | `npm run seed`; `.env.example` | Audit runtime DB bị chặn vì thiếu `.env.local`; không thể xác nhận migrations/RLS/FEFO concurrency. | Chạy `npm run seed` → “Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY”. | Chuẩn bị project/local Supabase audit riêng; chạy fresh migration + seed + DB tests. |
| 17 | Nhẹ | `src/app/(store)/bom/page.tsx:31-34` | Card sản phẩm 02–10 trỏ tới anchor không tồn tại (`#san-pham-N`), nên không đổi chi tiết. | Nhấn card sản phẩm thứ hai; nội dung vẫn là LY-BO-01. | Dùng route/query selection hoặc Client state; không dùng anchor giả. |
| 18 | Nhẹ | `src/app/(store)/du-lieu-nen/page.tsx:30,38,70` | Link Đơn vị/Danh mục/Người dùng trỏ tới ID không tồn tại trên trang. | Nhấn các card; viewport không đến nội dung tương ứng. | Trỏ tới CRUD thật hoặc bỏ link/card cho đến khi có đích. |
| 19 | Nhẹ | `src/features/inventory/domain/fefo.test.ts` | Thiếu test tie-breaker như acceptance; không kiểm tra lô hết hạn/warning. | Chạy test: chỉ có “expiry sớm” và “không đủ tồn”. | Thêm test cùng expiry theo received/id; test expired override + audit. |
| 20 | Nhẹ | `src/features/bom/domain.ts:28` | Chỉ chặn hao hụt âm, không chặn `>100` hoặc `NaN`; UI có max nhưng domain không bảo vệ. | Gọi `scaleBomRequirements` với `wastagePercent=Infinity/101`. | Validate finite và 0–100 trong domain/server. |
| 21 | Nhẹ | `README.md` | Danh sách route/tính năng đã lệch UI mới (Tài chính/Sổ quỹ, Nạp Dữ Liệu) và mô tả app như đã vận hành. | So README với sidebar/routes hiện tại. | Cập nhật README sau Phase 2, ghi rõ chế độ demo và yêu cầu Supabase. |

Kết quả chạy lệnh:

- `npx tsc --noEmit`: đạt.
- `npm run lint`: đạt.
- `npm test`: đạt 3 file / 6 test.
- `npm run build`: đạt, 22 page.
- `npm run seed`: thất bại do thiếu biến môi trường.
- Smoke test production demo: `/` trả 307; 19 route/resource còn lại trả 200.
- Secret scan: không thấy credential thật; `.env.example` chỉ có placeholder. Repo hiện không có metadata Git nên không thể xác minh “secret đã từng được track”.

# 3. Quy trình

| Module | Đánh giá | Đúng | Thiếu / Sai / Thừa |
|---|---|---|---|
| Module 1 — Authentication, roles, Master Data | **Thiếu** | Có Supabase SSR login, profile active, demo fallback, schema products/materials/UOM/categories/partners/users. | Không có RBAC theo route; CRUD, search, filter, pagination, empty/loading/error chưa có. “Nạp Dữ Liệu” chứa card anchor chết. Demo fallback mặc định cấp admin là phù hợp xem UI nhưng không phải kiểm chứng authorization. |
| Module 2 — BOM và production | **Thiếu nghiêm trọng** | Có schema BOM/version, partial unique active, form demo ngăn duplicate cơ bản và tính giá vốn; schema production. | Save/activate không ghi DB, không approval/immutable/history; card không chọn sản phẩm; production order không có state flow, requirement, shortage, completion, variance, traceability. |
| Module 3 — Purchasing | **Thiếu nghiêm trọng** | UI tạo PO nhiều dòng, tính tổng, lọc trạng thái; schema PO/material batch. | “Nhận hàng” chỉ đổi state; không accepted/rejected, batch metadata, purchase ledger, debt/cash, supplier return. Đơn có thể chuyển thẳng từ “Đã đặt” sang “Đã nhận” không kiểm soát. |
| Module 4 — Sales | **Thiếu nghiêm trọng** | POS mobile-friendly cơ bản; chọn ly, số lượng, discount đơn, check shortage từ dữ liệu demo, chọn payment. | Không customer/loyalty, line discount, receipt, online, return, debt collection. Checkout không gọi active BOM từ DB, không FEFO transaction, không COGS/cash/debt; xác nhận chuyển khoản là checkbox thủ công. |
| Module 5 — Inventory & reconciliation | **Sai + Thiếu nghiêm trọng** | Có domain FEFO thuần và test cơ bản; schema movement/batch/stocktake; UI lô demo. | Hao hụt/kiểm kê/adjustment không hoạt động; không unified product/material tabs; không close stocktake RPC; reconciliation thiếu production in/out và không có màn hình tháng/CSV. Sáu bước audit E2E không thể chạy. |
| Module 6 — Finance | **Thiếu** | Có taxonomy mã khoản mục, schema cash/debt, UI Sổ quỹ và P&L dễ đọc. | Phiếu không lưu; số dư/P&L hard-code; không filter/running balance; debt chỉ là số demo ở Đối tác, không payment flow; production cost report thiếu. Việc tách Công nợ khỏi Sổ quỹ là hợp lý về IA nhưng dữ liệu chưa hoạt động. |
| Module 7 — Dashboard & reports | **Thiếu + Trùng** | Có KPI, so cùng kỳ, revenue chart, Top sản phẩm, alerts và P&L chart. | Toàn bộ hard-code; dashboard dùng 7 ngày thay vì 30 ngày; report chỉ một phần danh sách bắt buộc; CSV/filter/tooltip không hoạt động; revenue và ranking lặp ở hai màn hình. |
| Module 8 — Administration | **Thiếu** | Có UI users/settings/audit, schema audit/settings, action xóa demo kiểm tra admin. | Add user/settings/bank chưa lưu; audit log là mảng hard-code; không cấu hình quyền duyệt BOM. Cleanup demo là tính năng ngoài spec nhưng phục vụ chuyển demo→thật; nên giữ ẩn trong danger zone nếu được duyệt. |

Đánh giá sáu luồng trọng yếu:

1. Nhận PO → batch → `purchase_in` → nợ NCC: **không thực hiện được**; UI state only.
2. POS → FEFO → stock → cost snapshot → cash: **không thực hiện được**; UI state only.
3. Hao hụt → `wastage_out`: **không có mutation**.
4. Return: **không có luồng**.
5. Month-end stocktake → adjustments: **không có mutation**.
6. Reconciliation đúng công thức: **không đạt** do thiếu production in/out.

# 4. Trùng lặp & dư thừa

## Kiểm kê màn hình, báo cáo, card và metric

| Màn hình / route | Nội dung và metric hiện có | Trùng lặp / vấn đề | Khuyến nghị |
|---|---|---|---|
| Quy trình `/quy-trinh` | 11 bước, luật ledger, công thức kho và P&L | Có mô tả chức năng chưa thực thi, dễ tạo cảm giác đã hoàn thành | **KEEP**, nhưng gắn trạng thái “đã có/chưa có” hoặc cập nhật sau Phase 2. |
| Tổng quan `/tong-quan` | Doanh thu, lợi nhuận gộp, tồn bơ, cảnh báo; revenue 7 ngày; Top theo lượng/doanh thu; alerts | Revenue/ranking lặp Báo cáo; gross profit lặp P&L | **MERGE**: giữ KPI hôm nay + alerts + Top 5; chi tiết chuyển Báo cáo/P&L. |
| POS `/ban-hang` | Menu 10 ly, giỏ, BOM cost, payment | Cost BOM cũng có ở BOM/Sản phẩm nhưng tại POS chỉ là hỗ trợ quyết định | **KEEP**, ẩn cost khỏi cashier nếu không cần quyền xem margin. |
| Mua hàng `/mua-hang` | KPI trạng thái, PO list, create/receive demo | Không trùng; nhưng “nhận” thiếu chi tiết | **KEEP**. |
| Đóng gói `/san-xuat` | KPI lệnh, nhu cầu BOM, planned vs actual | Normal cup sale đã làm made-to-order tại POS; production optional | **KEEP/HIDE**: ẩn khỏi cashier và chỉ hiện khi cửa hàng dùng prep/sỉ. |
| Tồn kho `/ton-kho` | Giá trị tồn, lô FEFO, vật tư, alerts | Alert lặp Tổng quan; inventory cost/cost structure lặp Báo cáo | **KEEP** làm nguồn chi tiết; Tổng quan chỉ teaser/link. |
| BOM `/bom` | BOM list, cost/ly, margin, detail | Cost/margin lặp Sản phẩm và P&L | **KEEP** cost chuẩn ở BOM; Sản phẩm chỉ giá bán/trạng thái, P&L dùng actual COGS. |
| Đối tác `/doi-tac` | NCC, khách, phải trả, tổng mua | Debt summary được spec đặt ở Finance/Reports; hiện số nợ chỉ ở đây | **MERGE**: giữ debt theo từng đối tác ở đây; báo cáo chỉ tổng hợp/aging có link drill-down. |
| Sổ quỹ `/tai-chinh` | Opening, thu, chi, closing, transaction list | Không còn lặp debt/P&L sau chỉnh gần đây | **KEEP** là nguồn dòng tiền duy nhất. |
| P&L `/phan-tich-pnl` | Revenue, gross profit, OPEX, operating profit, trend, expense mix | Chi phí/revenue lặp Báo cáo/Tổng quan | **KEEP** là nguồn lợi nhuận duy nhất; bỏ “Cơ cấu chi phí” khỏi Báo cáo. |
| Báo cáo `/bao-cao` | Revenue 10 ngày, cost mix, product ranking | Trùng trực tiếp Tổng quan và P&L | **MERGE**: chỉ giữ báo cáo vận hành chi tiết (inventory, consumption, wastage, yield); revenue ranking dùng một nguồn report có dashboard teaser. |
| Nạp Dữ Liệu `/du-lieu-nen` | Counts/readiness, link products/materials/partners/BOM/users | Lặp navigation sang nhiều module; ba card anchor chết | **MERGE**: biến thành import/readiness hub thật hoặc bỏ các card không có import. |
| Sản phẩm `/san-pham` | List, price, BOM cost, margin | BOM cost/margin lặp `/bom` | **KEEP** CRUD; **REMOVE** chi tiết cost/margin khỏi list nếu không phục vụ master-data edit. |
| Vật tư `/vat-tu` | List, cost, stock/min, tracking | Stock lặp `/ton-kho` | **KEEP** thuộc tính master; **REMOVE** tồn động khỏi đây, link tới Tồn kho. |
| Quản trị `/quan-tri` | Users, settings, bank, cleanup demo, audit | Users cũng có card trong Nạp Dữ Liệu | **KEEP** users/settings/audit tại đây; **REMOVE** card Users khỏi Nạp Dữ Liệu. |
| Tiến độ `/tien-do` | % phát triển và phase | Không phải chức năng vận hành; route ngoài shell | **REMOVE/HIDE** khỏi production build sau nghiệm thu; giữ nội bộ trong giai đoạn build. |
| Đăng nhập `/dang-nhap` | Login và demo mode | Không trùng | **KEEP**. |
| Root `/` | Redirect theo môi trường | Không trùng | **KEEP**. |

## Code/bảng/route dư hoặc chưa được dùng

| Thành phần | Bằng chứng | Khuyến nghị |
|---|---|---|
| `recharts` | Dependency có trong `package.json` nhưng không có import; chart đang dựng bằng div/CSS. | **REMOVE** nếu quyết định giữ CSS chart, hoặc dùng thống nhất trong report thật; không giữ dependency vô dụng. |
| `src/lib/supabase/client.ts` | Không tìm thấy nơi import browser client. | **KEEP tạm** nếu sắp có read-only client need; nếu business data server-only hoàn toàn thì **REMOVE** sau Phase 2. |
| `stock_movements`, product `batches`, `wastage_records` | Schema tồn tại nhưng nghiệp vụ demo mới dùng materials/made-to-order; không có repository/action. | **KEEP** vì spec yêu cầu product component/resale, nhưng chỉ sau khi có flow; không xóa schema khi chưa duyệt. |
| `cash_transactions.category` enum cũ | Migration finance thêm `finance_category_id` và comment trường cũ chỉ để tương thích. | **MERGE** sau migration data: ngừng ghi enum cũ, lên kế hoạch bỏ ở migration được duyệt. |
| Payment tables | `bank_accounts`, `payment_requests`, `payment_webhook_events` có schema nhưng không có repository/webhook. | **KEEP** nếu tích hợp thanh toán đã được duyệt; nếu không, ẩn UI và đánh dấu chưa vận hành. |
| Hard-code demo ở `src/data/*` | Được import trực tiếp bởi hầu hết route. | **KEEP** chỉ làm fixture/story demo; production screen phải dùng repository, tránh hai nguồn sự thật. |
| BOM anchors và Nạp Dữ Liệu anchors | Đích không tồn tại. | **REMOVE/FIX** ngay nhóm lỗi nhẹ. |

# 5. Đề xuất tối ưu

| Ưu tiên | Effort | Đề xuất | Lý do |
|---|---|---|---|
| Cao | L | Xây lần lượt 6 RPC nguyên tử: receive, checkout, wastage, return, stocktake close, debt payment; production completion sau đó. | Đây là nền tảng tính đúng và chống âm kho/concurrency, không phải feature mới. |
| Cao | M | Sửa domain reconciliation đúng production in/out, zero denominator; dựng query/màn hình từ ledger và test fixture chuẩn. | Lỗi số liệu trực tiếp, ảnh hưởng quyết định hao hụt. |
| Cao | M | Áp RBAC ở route và mọi mutation; thêm test admin-only + warehouse mutation. | Ngăn truy cập sai vai trò và service-role abuse. |
| Cao | L | Hoàn thiện seed 30 ngày và fresh-setup test. | Cần để kiểm chứng toàn bộ app/reconciliation, đồng thời biến demo thành dữ liệu có ý nghĩa. |
| Cao | M | Thay client state/hard-code của PO, BOM, POS, cash bằng Server Action + repository; giữ UI hiện tại. | Giảm làm lại UI, đưa app từ prototype sang vận hành. |
| Trung | M | Tinh gọn dashboard/report: Tổng quan = hôm nay + cảnh báo + Top 5; Báo cáo = chi tiết vận hành; P&L = lợi nhuận duy nhất. | Chủ cửa hàng tìm mỗi số ở một nơi rõ ràng. |
| Trung | M | Tách tồn động khỏi Master Data: Vật tư chỉ thuộc tính; Tồn kho là nguồn số lượng/giá trị. | Tránh hai màn hình hiển thị tồn lệch nhau. |
| Trung | S | Biến Nạp Dữ Liệu thành hub import/readiness thật hoặc ẩn card không có đích; chuyển User về Quản trị. | Loại dead-end và giảm menu nhận thức. |
| Trung | M | Receiving/POS/wastage tối ưu số click: default ngày/tài khoản, scan/search, giữ bàn phím số; vẫn xác nhận bước tài chính/kho. | Ba tác vụ dùng hàng ngày cần nhanh nhưng không bỏ kiểm soát. |
| Trung | M | Query server-side có index: active BOM `(product_id,effective_from)`, movement history, pending payment; pagination trên bảng dài. | Tránh tải toàn bộ và tính client khi dữ liệu tăng. |
| Thấp | S | Sửa anchor chết, disabled/stub button phải có nhãn “Đang phát triển” hoặc ẩn. | Không để nút có vẻ hoạt động nhưng không làm gì. |
| Thấp | S | Chọn một giải pháp chart; bỏ Recharts nếu không dùng, hoặc dùng tooltip/legend/table accessible đúng spec. | Giảm bundle hoặc tăng chất lượng, không duy trì hai cách. |
| Thấp | S | Ẩn `/tien-do` trong production sau nghiệm thu và cập nhật README. | Tinh gọn app vận hành, tránh lộ trạng thái nội bộ. |

# 6. Kế hoạch sửa đề xuất

- [ ] P2.1 — Dựng Supabase audit environment; chạy fresh migrations, seed hiện tại, RLS/anon write tests và DB advisors.
- [x] P2.2 — Sửa reconciliation domain/query/test để có `production_in`, `production_out`, zero denominator và fixture Đạt/Vượt.
- [x] P2.3 — Thêm RBAC route/action và hai test role bắt buộc.
- [ ] P2.4 — Hoàn thiện seed đúng spec để mở khóa E2E validation.
- [x] P2.5 — Implement RPC nhận hàng + supplier debt/cash + batch/ledger; đã xác minh rollback, duplicate completion, thanh toán tiền mặt và chặn role thu ngân.
- [x] P2.6 — Implement RPC POS checkout + FEFO row lock + consumption/COGS/payment; test oversell/concurrency/expired warning.
- [x] P2.7 — Implement wastage, return, stocktake close và debt payment RPC; kiểm tra mọi stock change có movement.
- [ ] P2.8 — Implement production state flow/completion và traceability, chỉ giữ menu nếu cửa hàng dùng prep/sỉ.
- [ ] P2.9 — Nối BOM/Master Data/Sổ quỹ/Admin với Server Actions; thay hard-code bằng repository.
- [ ] P2.10 — Tinh gọn Dashboard/Báo cáo/P&L và Master Data/Tồn kho theo bảng KEEP/MERGE/REMOVE, sau khi được duyệt từng màn hình.
- [ ] P2.11 — Sửa dead links, CSV/filter, loading/error/empty/pending states và accessibility chart.
- [ ] P2.12 — Full regression: type-check, lint, unit + DB tests, build, seed idempotency, desktop/mobile E2E, secret/RLS check, README fresh setup.
