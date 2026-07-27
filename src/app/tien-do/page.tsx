import type { Metadata } from "next";
import { ArrowIcon, CheckIcon, ClockIcon, LeafIcon } from "@/components/icons";
import { progressSummary, projectPhases, type PhaseStatus } from "@/data/project-progress";

export const metadata: Metadata = {
  title: "Tiến độ xây dựng",
  description: "Theo dõi tiến độ phát triển ứng dụng Bơ Store theo từng phase.",
};

const statusMeta: Record<PhaseStatus, { label: string; badge: string; dot: string }> = {
  done: {
    label: "Hoàn thành",
    badge: "bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  active: {
    label: "Đang thực hiện",
    badge: "bg-warning/10 text-[#8a5710]",
    dot: "bg-warning",
  },
  queued: {
    label: "Chờ thực hiện",
    badge: "bg-surface-soft text-muted",
    dot: "bg-[#aab4ac]",
  },
};

export default function ProgressPage() {
  const percentage = Math.round((progressSummary.completed / progressSummary.total) * 100);
  const activePhase = projectPhases.find((phase) => phase.status === "active");

  return (
    <main id="main-content" className="min-h-dvh">
      <a
        href="#phase-list"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Chuyển đến danh sách phase
      </a>

      <header className="border-b bg-surface/90 backdrop-blur">
        <div className="mx-auto flex min-h-18 max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-primary text-white shadow-[0_8px_24px_rgba(36,84,58,0.18)]">
              <LeafIcon className="size-6" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-[-0.02em] text-primary-strong">Bơ Store</p>
              <p className="text-xs font-medium text-muted">Trung tâm tiến độ dự án</p>
            </div>
          </div>
          <span className="rounded-full border bg-white px-3 py-2 text-xs font-semibold text-muted tabular-nums">
            Cập nhật: 27/07/2026
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.75fr)]">
          <div className="relative overflow-hidden rounded-[28px] bg-primary-strong px-6 py-8 text-white shadow-[0_24px_60px_rgba(23,59,40,0.18)] sm:px-9 sm:py-10">
            <div className="absolute -right-14 -top-20 size-64 rounded-full border-[42px] border-white/5" />
            <div className="relative max-w-3xl">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#dbe9d4]">
                <span className="size-2 rounded-full bg-[#bad75e]" />
                Đang xây dựng
              </p>
              <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl lg:text-[42px]">
                Theo dõi từng bước để Bơ Store sẵn sàng vận hành.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[#c8d8cd] sm:text-base">
                Tiến độ được chia theo đúng 7 module trong đặc tả. Mỗi đầu việc chỉ được
                đánh dấu hoàn thành sau khi đã build và kiểm tra.
              </p>
            </div>

            <div className="relative mt-9">
              <div className="mb-3 flex items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#c8d8cd]">Tiến độ tổng thể</p>
                  <p className="mt-1 text-4xl font-bold tracking-[-0.04em] tabular-nums">{percentage}%</p>
                </div>
                <p className="pb-1 text-right text-sm font-semibold text-[#dbe9d4] tabular-nums">
                  {progressSummary.completed}/{progressSummary.total} đầu việc
                </p>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-white/12"
                role="progressbar"
                aria-label="Tiến độ tổng thể"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
              >
                <div
                  className="h-full rounded-full bg-[#bad75e] transition-[width] duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          </div>

          <aside className="rounded-[28px] border bg-surface p-6 shadow-[0_16px_44px_rgba(32,54,41,0.07)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Trọng tâm</p>
                <h2 className="mt-2 text-xl font-bold tracking-[-0.02em]">Đang làm lúc này</h2>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-warning/10 text-[#9a6011]">
                <ClockIcon className="size-5" />
              </span>
            </div>
            {activePhase && (
              <>
                <p className="mt-7 text-sm font-semibold text-primary">Phase {activePhase.id}</p>
                <p className="mt-1 text-lg font-bold">{activePhase.name}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{activePhase.description}</p>
                <div className="mt-6 border-t pt-5">
                  <p className="text-sm font-semibold">Bước kế tiếp</p>
                  <p className="mt-2 flex items-start gap-2.5 text-sm leading-6 text-muted">
                    <ArrowIcon className="mt-0.5 size-5 shrink-0 text-accent" />
                    {activePhase.tasks[activePhase.completedTasks]}
                  </p>
                </div>
              </>
            )}
          </aside>
        </section>

        <section id="phase-list" className="mt-10 scroll-mt-6" aria-labelledby="phase-heading">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Lộ trình</p>
              <h2 id="phase-heading" className="mt-2 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                Tiến độ theo từng phase
              </h2>
            </div>
            <p className="text-sm text-muted">9 chặng · cập nhật sau mỗi lần kiểm thử</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {projectPhases.map((phase) => {
              const meta = statusMeta[phase.status];
              const phasePercentage = Math.round((phase.completedTasks / phase.totalTasks) * 100);

              return (
                <article
                  key={phase.id}
                  className={`rounded-[22px] border bg-surface p-5 transition-shadow duration-200 sm:p-6 ${
                    phase.status === "active"
                      ? "border-warning/50 shadow-[0_12px_36px_rgba(90,69,22,0.09)]"
                      : "hover:shadow-[0_12px_32px_rgba(32,54,41,0.07)]"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`grid size-11 shrink-0 place-items-center rounded-2xl font-bold tabular-nums ${
                        phase.status === "active"
                          ? "bg-warning text-white"
                          : phase.status === "done"
                            ? "bg-primary text-white"
                            : "bg-surface-soft text-muted"
                      }`}
                    >
                      {phase.status === "done" ? <CheckIcon className="size-5" /> : phase.id}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-muted">{phase.shortName}</p>
                          <h3 className="mt-0.5 text-lg font-bold tracking-[-0.02em]">{phase.name}</h3>
                        </div>
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${meta.badge}`}>
                          <span className={`mr-1.5 inline-block size-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-muted">{phase.description}</p>
                      <div className="mt-5">
                        <div className="mb-2 flex justify-between text-xs font-semibold">
                          <span className="text-muted">Hoàn thành</span>
                          <span className="tabular-nums">
                            {phase.completedTasks}/{phase.totalTasks}
                          </span>
                        </div>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-surface-soft"
                          role="progressbar"
                          aria-label={`Tiến độ ${phase.name}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={phasePercentage}
                        >
                          <div
                            className={`h-full rounded-full ${
                              phase.status === "active" ? "bg-warning" : "bg-primary"
                            }`}
                            style={{ width: `${phasePercentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="mt-10 flex flex-col justify-between gap-2 border-t py-6 text-xs text-muted sm:flex-row">
          <p>Dữ liệu tiến độ được quản lý cùng mã nguồn để luôn phản ánh bản build hiện tại.</p>
          <p className="font-semibold">Bơ Store · Xây đúng, kiểm tra kỹ</p>
        </footer>
      </div>
    </main>
  );
}
