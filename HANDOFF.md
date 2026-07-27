# Bàn giao dự án Bơ Store

Cập nhật gần nhất: 27/07/2026  
Tiến độ đã xác minh: **82% — 42/51 đầu việc**

## 1. Mở dự án ở tài khoản Codex mới

1. Clone repository và mở đúng thư mục dự án.
2. Đọc `AGENTS.md`, `PROMPT-CODEX-app-ban-bo.md` và `AUDIT-REPORT.md`.
3. Chạy `npm install`.
4. Tạo `.env.local` từ `.env.example`; lấy khóa của đúng Supabase project từ chủ dự án.
5. Chạy `npm run dev`, sau đó mở `http://localhost:3000`.
6. Trước khi sửa code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` theo yêu cầu ở `AGENTS.md`.

Không gửi khóa bí mật qua chat và không commit `.env.local`.

## 2. Kiến trúc hiện tại

- Next.js 16.2.12, React 19, TypeScript, Tailwind CSS.
- Supabase Auth, PostgreSQL, RLS và RPC transaction.
- Supabase project đã link: ref `fcvocqtjulzogeysxpny`.
- Migrations: `supabase/migrations/`.
- Seed idempotent: `scripts/seed.mjs`.
- Local launcher: `XEM-APP-LOCAL.command`.
- Theo dõi tiến độ: `src/data/project-progress.ts` và route `/tien-do`.

## 3. Luồng đã hoạt động với Supabase thật

- Đăng nhập và phân quyền `admin`, `cashier`, `warehouse`.
- Menu, route, Server Action và RPC được kiểm tra theo vai trò.
- Mua hàng: tạo PO, nhận hàng theo lô, accepted/rejected, nhập kho, tiền/nợ NCC.
- POS: thanh toán, BOM active, FEFO, trừ nguyên liệu, COGS, tiền hoặc công nợ.
- Trả hàng từ đơn gốc, hoàn tiền/cấn công nợ, không nhập lại nguyên liệu đồ uống đã pha.
- Tồn kho: hao hụt, kiểm kê, adjustment và ledger.
- Công nợ: thu khách hàng và trả NCC.
- Đối soát hao hụt tháng từ ledger và xuất CSV.
- Sổ quỹ/P&L taxonomy đã có migration chuẩn hóa.
- 10 sản phẩm bán theo ly, 18 nguyên liệu/vật tư và 10 BOM demo.

## 4. Trạng thái kiểm thử gần nhất

- `npm run lint`: đạt.
- `npm test`: 16/16 test đạt.
- `npm run build`: đạt.
- RLS hồ sơ: cả admin, cashier và warehouse chỉ đọc được hồ sơ của chính mình.
- Màn hình tiến độ local trả HTTP 200.

Hãy chạy lại ba lệnh kiểm tra sau mọi thay đổi đáng kể:

```bash
npm run lint
npm test
npm run build
```

## 5. Việc còn lại

Nguồn ưu tiên chính là checklist Phase 2 trong `AUDIT-REPORT.md`.

- Hoàn thiện seed giao dịch 30 ngày và kiểm tra idempotency đầy đủ.
- Hoàn thiện production/đóng gói state flow nếu cửa hàng thực sự sử dụng.
- Nối toàn bộ BOM, Master Data, Sổ quỹ và Quản trị còn hard-code với Server Actions.
- Hoàn thiện đơn online.
- Sửa dead links, trạng thái loading/error/empty/pending và accessibility chart.
- Full regression: DB advisors, RLS/secret check, desktop/mobile E2E và README fresh setup.

Không tăng phần trăm tiến độ nếu đầu việc chưa có mutation thật, kiểm thử và production build thành công.

## 6. An toàn dữ liệu

- Dữ liệu nghiệp vụ nằm trong Supabase project, không phụ thuộc tài khoản Codex.
- Đổi tài khoản Codex không làm mất dữ liệu Supabase hoặc source đã push lên GitHub.
- Tài khoản Codex mới phải được kết nối lại GitHub/Supabase hoặc được cung cấp quyền phù hợp.
- `.env.local`, service-role key và `supabase/.temp/` không được đưa lên GitHub.
- Trước khi dùng dữ liệu thật, đổi mật khẩu tài khoản demo và dùng chức năng xóa dữ liệu demo trong Quản trị.
