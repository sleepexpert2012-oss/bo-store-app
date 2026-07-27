import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quy trình vận hành",
  description: "Sơ đồ mô tả luồng hoạt động và dữ liệu của Bơ Store.",
};

type FlowStep = {
  number: string;
  title: string;
  owner: string;
  description: string;
  inputs: string[];
  outputs: string[];
  tone: "green" | "lime" | "amber" | "blue";
};

const coreFlow: FlowStep[] = [
  {
    number: "01",
    title: "Khởi tạo dữ liệu vận hành",
    owner: "Quản trị viên",
    description: "Sau giai đoạn thử nghiệm, quản trị viên xóa dữ liệu mang cờ demo rồi khai báo dữ liệu thật của cửa hàng.",
    inputs: ["Dữ liệu demo", "Thông tin cửa hàng thật"],
    outputs: ["Dữ liệu sạch", "Không ảnh hưởng người dùng & cấu hình"],
    tone: "green",
  },
  {
    number: "02",
    title: "Chuẩn hóa Master Data & BOM",
    owner: "Quản trị viên",
    description: "Khai báo món bán theo ly, bơ, nguyên liệu phụ, vật tư đóng gói, giá bán và BOM đang hiệu lực.",
    inputs: ["Sản phẩm theo ly", "NVL & bao bì", "Định lượng chuẩn"],
    outputs: ["Mã sản phẩm", "Mã vật tư", "BOM được phê duyệt"],
    tone: "blue",
  },
  {
    number: "03",
    title: "Đặt mua & nhận hàng",
    owner: "Nhân viên kho",
    description: "Mua bơ, sữa, trái cây, nguyên liệu phụ, ly, nắp và dụng cụ; ghi nhận lô, giá vốn và hạn dùng.",
    inputs: ["Đơn mua", "Hàng giao thực tế"],
    outputs: ["Lô nguyên liệu", "Nhập kho", "Công nợ nhà cung cấp"],
    tone: "lime",
  },
  {
    number: "04",
    title: "Quản lý nguyên liệu theo lô",
    owner: "Hệ thống",
    description: "Bơ và nguyên liệu có hạn dùng được quản lý theo lô; bao bì được theo dõi số lượng và tồn tối thiểu.",
    inputs: ["Lô vừa nhận", "Biến động kho"],
    outputs: ["Tồn NVL khả dụng", "Cảnh báo hạn dùng"],
    tone: "amber",
  },
  {
    number: "05",
    title: "Tạo đơn bán theo ly",
    owner: "Thu ngân",
    description: "Thu ngân chọn món và số ly; hệ thống kiểm tra BOM hiệu lực cùng lượng nguyên vật liệu khả dụng nhưng chưa trừ kho.",
    inputs: ["Món & số ly", "BOM hiệu lực", "Tồn khả dụng"],
    outputs: ["Đơn chờ thanh toán", "Số tiền cần trả"],
    tone: "green",
  },
  {
    number: "06",
    title: "Thanh toán & xác nhận tiền",
    owner: "Thu ngân + Hệ thống",
    description: "Tiền mặt được thu ngân xác nhận; QR/chuyển khoản dùng tài khoản ngân hàng đã gắn và chờ webhook hoặc kiểm tra tiền vào tài khoản.",
    inputs: ["Tổng đơn", "Tiền mặt / QR / chuyển khoản", "Tài khoản nhận tiền"],
    outputs: ["Thanh toán đã xác nhận", "Mã đối soát", "Đơn được phép hoàn tất"],
    tone: "blue",
  },
  {
    number: "07",
    title: "Trừ NVL theo BOM + FEFO",
    owner: "Hệ thống",
    description: "Chỉ sau khi thanh toán hợp lệ, hệ thống mới xuất bơ và NVL theo FEFO, đồng thời trừ ly, nắp, ống hút theo BOM.",
    inputs: ["Thanh toán đã xác nhận", "BOM", "Lô FEFO"],
    outputs: ["Đơn hoàn tất", "Xuất NVL", "Giá vốn thực tế mỗi ly"],
    tone: "green",
  },
  {
    number: "08",
    title: "Ghi phiếu thu/chi theo mã chuẩn",
    owner: "Kế toán / Quản trị viên",
    description: "Mọi phiếu bắt buộc chọn mã khoản mục; tên và nhóm P&L được khóa, ghi chú chỉ dùng để diễn giải.",
    inputs: ["Số tiền", "Tài khoản quỹ", "Mã như CP-MB-001"],
    outputs: ["Sổ quỹ chuẩn hóa", "Phân loại P&L nhất quán"],
    tone: "blue",
  },
  {
    number: "09",
    title: "Kiểm soát hao hụt",
    owner: "Nhân viên kho",
    description: "Ghi nhận bơ hư, dập, mất; kiểm kê số thực tế và tạo điều chỉnh tăng hoặc giảm.",
    inputs: ["Số đếm thực tế", "Hao hụt trong ngày"],
    outputs: ["wastage_out", "adjust_in/out", "Biên bản kiểm kê"],
    tone: "amber",
  },
  {
    number: "10",
    title: "Đối soát kho & tài chính",
    owner: "Quản trị viên",
    description: "So tồn lý thuyết với kiểm kê, đối chiếu QR/chuyển khoản với ngân hàng và kiểm tra các khoản thu chi chưa phân loại.",
    inputs: ["Sổ kho", "Sổ quỹ", "Webhook ngân hàng", "Kiểm kê"],
    outputs: ["Chênh lệch kho", "Chênh lệch tiền", "Danh sách cần xử lý"],
    tone: "lime",
  },
  {
    number: "11",
    title: "P&L, dashboard & quyết định",
    owner: "Chủ cửa hàng",
    description: "Doanh thu trừ giá vốn BOM tạo lợi nhuận gộp; sau đó trừ chi phí vận hành theo mã để ra lợi nhuận hoạt động.",
    inputs: ["Doanh thu", "Giá vốn BOM", "Chi phí theo mã", "Kho & công nợ"],
    outputs: ["P&L", "Biên lợi nhuận", "Dashboard", "Ưu tiên hành động"],
    tone: "blue",
  },
];

const toneClasses = {
  green: {
    number: "bg-primary text-white",
    line: "bg-primary",
    tag: "bg-primary/10 text-primary",
  },
  lime: {
    number: "bg-accent text-primary-strong",
    line: "bg-accent",
    tag: "bg-accent/15 text-[#4d6516]",
  },
  amber: {
    number: "bg-warning text-white",
    line: "bg-warning",
    tag: "bg-warning/10 text-[#80500e]",
  },
  blue: {
    number: "bg-[#3d7187] text-white",
    line: "bg-[#3d7187]",
    tag: "bg-[#3d7187]/10 text-[#315d6f]",
  },
};

const ledgerRules = [
  {
    title: "Một nguồn sự thật",
    text: "Mọi thay đổi bơ, nguyên liệu và bao bì đều phải tạo dòng material_stock_movements. Không sửa tồn độc lập.",
  },
  {
    title: "Thanh toán trước, trừ kho sau",
    text: "Đơn chỉ được hoàn tất và trừ BOM khi tiền mặt đã nhận hoặc chuyển khoản đã được xác nhận.",
  },
  {
    title: "Giá vốn được chụp",
    text: "Mỗi ly giữ tổng giá vốn thực tế của các lô nguyên liệu và vật tư đã tiêu hao tại thời điểm bán.",
  },
  {
    title: "Khoản mục tài chính có mã",
    text: "Phiếu thu/chi bắt buộc chọn mã chuẩn; mua NVL nhập kho không bị ghi trùng thành chi phí P&L.",
  },
  {
    title: "Đối soát chống ghi trùng",
    text: "Webhook ngân hàng có mã sự kiện duy nhất; cùng một giao dịch không thể được xác nhận hai lần.",
  },
  {
    title: "Mutation chạy phía server",
    text: "Quyền, validation và transaction được kiểm tra phía server trước khi ghi Supabase.",
  },
];

export default function WorkflowPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <section className="relative overflow-hidden rounded-[28px] bg-primary-strong px-6 py-8 text-white sm:px-9 sm:py-10 lg:px-12">
        <div className="absolute -right-20 -top-24 size-80 rounded-full border-[48px] border-white/5" />
        <div className="relative max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#bad75e]">00 · Bản đồ vận hành</p>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.04em] sm:text-4xl lg:text-[44px]">
            Một vòng đời hoàn chỉnh, từ quả bơ nhập kho đến quyết định kinh doanh.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c8d8cd] sm:text-base">
            Sơ đồ này cho biết ai thực hiện, dữ liệu đi đâu và hệ thống tạo ra kết quả gì tại từng bước.
          </p>
        </div>
        <div className="relative mt-8 grid gap-3 text-xs font-semibold sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/6 px-4 py-3">
            <span className="text-[#bad75e]">5 vai trò</span>
            <span className="ml-2 text-[#c8d8cd]">Chủ · Admin · Thu ngân · Kho · Kế toán</span>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/6 px-4 py-3">
            <span className="text-[#bad75e]">11 bước</span>
            <span className="ml-2 text-[#c8d8cd]">Một luồng khép kín</span>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/6 px-4 py-3">
            <span className="text-[#bad75e]">3 sổ chuẩn</span>
            <span className="ml-2 text-[#c8d8cd]">Kho · Tiền · P&amp;L</span>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,0.55fr)]">
        <div className="rounded-[24px] border bg-surface p-4 shadow-[0_14px_40px_rgba(32,54,41,0.05)] sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Luồng nghiệp vụ chính</p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.03em]">Quy trình hoạt động</h2>
            </div>
            <p className="text-xs font-medium text-muted">Đọc từ trên xuống · 01 → 11</p>
          </div>

          <ol className="mt-6">
            {coreFlow.map((step, index) => {
              const tone = toneClasses[step.tone];
              const isLast = index === coreFlow.length - 1;

              return (
                <li key={step.number} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-4 sm:grid-cols-[52px_minmax(0,1fr)] sm:gap-5">
                  <div className="flex flex-col items-center">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-xs font-bold tabular-nums sm:size-13 ${tone.number}`}>
                      {step.number}
                    </span>
                    {!isLast && <span className={`my-2 w-0.5 flex-1 rounded-full ${tone.line} opacity-30`} aria-hidden="true" />}
                  </div>

                  <article className={`min-w-0 rounded-[18px] border p-4 sm:p-5 ${isLast ? "" : "mb-4"}`}>
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <div>
                        <h3 className="text-base font-bold tracking-[-0.02em] sm:text-lg">{step.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted">{step.description}</p>
                      </div>
                      <span className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${tone.tag}`}>
                        {step.owner}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 lg:grid-cols-2">
                      <div className="rounded-xl bg-surface-soft/70 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Dữ liệu vào</p>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {step.inputs.map((input) => (
                            <li key={input} className="rounded-md border bg-white px-2 py-1 text-[11px] font-medium">
                              {input}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-primary/5 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">Kết quả</p>
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {step.outputs.map((output) => (
                            <li key={output} className="rounded-md border border-primary/15 bg-white px-2 py-1 text-[11px] font-semibold text-primary">
                              {output}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[24px] border bg-surface p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Luật xuyên suốt</p>
            <h2 className="mt-2 text-xl font-bold">Hệ thống bảo vệ dữ liệu thế nào?</h2>
            <div className="mt-5 divide-y">
              {ledgerRules.map((rule, index) => (
                <article key={rule.title} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3 py-4 first:pt-0 last:pb-0">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-[10px] font-bold text-primary tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">{rule.title}</h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted">{rule.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] bg-[#e9efe4] p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Công thức kho</p>
            <h2 className="mt-2 text-lg font-bold">Tồn cuối lý thuyết</h2>
            <div className="mt-4 rounded-2xl bg-white p-4 font-mono text-sm font-semibold leading-7 text-primary-strong">
              Tồn đầu
              <br />
              + Nhập trong kỳ
              <br />
              − Xuất bán
              <br />
              − Xuất khác
              <br />
              = Tồn lý thuyết
            </div>
            <p className="mt-4 text-xs leading-5 text-muted">
              Tồn thực tế từ kiểm kê được dùng để xác định hao hụt và so sánh với định mức của từng sản phẩm.
            </p>
            <div className="my-5 border-t border-primary/15" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Công thức P&amp;L</p>
            <div className="mt-4 rounded-2xl bg-white p-4 font-mono text-sm font-semibold leading-7 text-primary-strong">
              Doanh thu thuần
              <br />
              − Giá vốn BOM
              <br />
              = Lợi nhuận gộp
              <br />
              − Chi phí vận hành
              <br />
              = Lợi nhuận hoạt động
            </div>
          </section>

          <section className="rounded-[24px] border border-warning/30 bg-warning/8 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#80500e]">Điểm kiểm soát</p>
            <ul className="mt-4 space-y-3 text-xs font-medium leading-5 text-[#654515]">
              <li className="flex gap-2"><span aria-hidden="true">—</span> Không nhập số lượng âm.</li>
              <li className="flex gap-2"><span aria-hidden="true">—</span> Không bán nhiều hơn tồn khả dụng.</li>
              <li className="flex gap-2"><span aria-hidden="true">—</span> Không trừ BOM trước khi xác nhận thanh toán.</li>
              <li className="flex gap-2"><span aria-hidden="true">—</span> Không tự đặt tên khoản mục thu/chi ngoài danh mục mã.</li>
              <li className="flex gap-2"><span aria-hidden="true">—</span> Cảnh báo trước khi dùng lô hết hạn.</li>
              <li className="flex gap-2"><span aria-hidden="true">—</span> Mọi thay đổi quan trọng có audit log.</li>
            </ul>
          </section>
        </aside>
      </section>
    </main>
  );
}
