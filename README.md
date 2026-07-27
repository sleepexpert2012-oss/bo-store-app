# Bơ Store

Ứng dụng quản lý cửa hàng đồ uống từ bơ: mua bơ và nguyên liệu, quản lý lô/hạn dùng, định mức BOM theo từng ly, POS, vật tư đóng gói, hao hụt, công nợ và báo cáo.

## Công nghệ

- Next.js App Router, TypeScript và Tailwind CSS.
- Supabase Postgres và Supabase Auth.
- Recharts, Zod và Vitest.
- PWA cài được trên điện thoại.

## Yêu cầu

- Node.js 22 trở lên.
- npm.
- Một dự án Supabase.
- Supabase CLI nếu muốn chạy database local.

## Chạy giao diện local

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Khi chưa cấu hình Supabase, app tự dùng chế độ giao diện demo.

Trên macOS có thể nhấp đúp `XEM-APP-LOCAL.command`.

## Tạo dự án Supabase

1. Tạo project mới tại Supabase Dashboard.
2. Mở phần Project Settings/API.
3. Sao chép `.env.example` thành `.env.local`.
4. Điền các biến:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

`SUPABASE_SERVICE_ROLE_KEY` chỉ được dùng phía server. Không đưa khóa này vào trình duyệt hoặc Git.

## Chạy migrations

Đăng nhập và liên kết Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Các migration nằm trong `supabase/migrations/`. Mọi bảng public đều bật RLS; business data chỉ được ghi phía server.

## Tạo dữ liệu demo

Sau khi migration đã chạy:

```bash
npm run seed
```

Seed có tính idempotent và tạo:

- Ba tài khoản demo.
- 18 nguyên liệu/vật tư.
- 10 sản phẩm bán theo ly.
- Một BOM đang hoạt động cho mỗi sản phẩm.

Tài khoản:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị | `admin@bostore.vn` | `Demo@123` |
| Thu ngân | `thungan@bostore.vn` | `Demo@123` |
| Kho | `kho@bostore.vn` | `Demo@123` |

## Quy trình BOM và bán hàng

1. Khai báo sản phẩm bán theo đơn vị `ly`.
2. Khai báo bơ, sữa, trái cây, nguyên liệu phụ và bao bì.
3. Tạo BOM cho một ly, gồm định mức và tỷ lệ hao hụt từng thành phần.
4. Khi hoàn tất đơn POS, hệ thống co giãn BOM theo số ly.
5. Nguyên liệu có hạn dùng được xuất theo FEFO.
6. Ly, nắp, ống hút hoặc muỗng được trừ theo BOM.
7. Giá vốn sản phẩm là tổng giá trị thực tế của các lô đã tiêu hao.

## Kiểm tra dự án

```bash
npm test
npm run lint
npm run build
```

## Các màn hình chính

- `/quy-trinh`: sơ đồ hoạt động.
- `/tong-quan`: dashboard.
- `/ban-hang`: POS theo ly.
- `/mua-hang`: mua và nhận nguyên liệu.
- `/san-xuat`: lệnh chuẩn bị cho đơn số lượng lớn.
- `/ton-kho`: tồn kho, lô và FEFO.
- `/du-lieu-nen`: Master Data.
- `/vat-tu`: nguyên liệu và vật tư.
- `/bom`: định mức cho 10 sản phẩm.
- `/tai-chinh`: sổ quỹ và công nợ.
- `/bao-cao`: báo cáo vận hành.
- `/quan-tri`: người dùng, cài đặt và audit log.
- `/tien-do`: tiến độ xây dựng.

## Deploy Vercel

1. Đẩy repository lên GitHub.
2. Import repository vào Vercel.
3. Thêm ba biến môi trường giống `.env.local`.
4. Chạy migration và seed trên Supabase trước.
5. Deploy project.

Không commit `.env.local`, khóa service role hoặc bất kỳ thông tin đăng nhập thật nào.

## Giấy phép

MIT — xem `LICENSE`.
