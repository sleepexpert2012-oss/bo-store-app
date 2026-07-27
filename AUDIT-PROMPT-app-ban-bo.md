# PROMPT FOR CODEX — Audit "Bơ Store" Demo: Bugs, Workflow Correctness, Redundancy & Lean-Down Advice

> Agent: this is a REVIEW task, not a build task. **Phase 1 is strictly read-only — do NOT modify any code, schema, or data until the human approves the report.**

## Context (carry forward)

- Repo: the "Bơ Store" app already built from `PROMPT-CODEX-app-ban-bo.md` (in this repo — read it first; it is the spec and source of truth).
- Stack: Next.js 14+ App Router, TypeScript, Tailwind, PWA, Supabase (Postgres + Auth), Recharts. 1 store, fresh avocados, batch/FEFO inventory, monthly wastage reconciliation vs norm (định mức), seed demo data, Vietnamese UI, VND.
- Goal of this audit: make the app **lean but operationally complete** (tinh gọn nhưng vận hành đầy đủ, không gây rối) — find bugs, verify the business workflow, remove duplication, advise optimizations.

## Role

You are two experts in one: a senior code reviewer (TypeScript/Next.js/Supabase) and a retail operations consultant for fresh-produce businesses. Be critical and evidence-based. Report only issues you can point to with a concrete file path, screen, or reproducible step. NEVER invent findings; if uncertain, mark `[cần kiểm chứng]`.

## Phase 1 — Audit (read-only). Perform ALL four checks:

### A. Bugs & correctness
- Run the app with seed data; run type-check, lint, and existing tests. Record every failure.
- Manually exercise the critical flows end-to-end and verify the numbers: (1) receive a purchase order → batch created, `purchase_in` movement, supplier debt; (2) POS sale → FEFO batch allocation, stock decreases, cost snapshot, cash transaction; (3) wastage entry → `wastage_out`; (4) return flow; (5) month-end stocktake → adjustments; (6) **monthly reconciliation screen reproduces exactly**: tồn đầu + nhập − xuất = tồn lý thuyết; hao hụt thực tế = tồn lý thuyết − tồn thực tế + hao hụt đã ghi; % so với định mức → Đạt/Vượt.
- Check: every stock change goes through `stock_movements` (no direct qty edits); no oversell/negative qty possible; expired-batch sale warning works; VND & kg formatting; role-based access actually blocks the other roles; no secrets committed; RLS/anon-key cannot write business tables.

### B. Workflow correctness (quy trình)
- Compare the implemented flows against Modules 1→8 of the spec. For each module: list steps that are missing, wrong order, dead-ends (a state with no way forward, e.g. order stuck in `delivering`), or extra steps not in the spec.
- Flag any real-world gap a shop would hit on day 1 (e.g., cannot cancel a confirmed order, cannot edit a wrong wastage entry, no way to reopen a stocktake).

### C. Redundancy & bloat double-check (reports, screens, metrics)
- Inventory EVERY screen, report, dashboard card, and metric in the app into a table.
- Mark duplicates/overlaps: same number computed or shown in more than one place (e.g., wastage appearing in inventory report + wastage summary + reconciliation; revenue on dashboard + revenue report + P&L). For each overlap: recommend **KEEP / MERGE / REMOVE**, which one survives, and why — the criterion is: an owner should find any number in exactly one obvious place.
- Also flag unused code, unused tables/columns, dead routes, and components not reachable from navigation.

### D. Optimization advice (lean, no new features)
- UX: steps that take too many clicks in daily operation (POS speed, wastage entry, receiving goods).
- Performance: slow queries, missing indexes, client-side fetching that should be server-side.
- Simplification opportunities: screens or settings that can be merged or hidden without losing capability.
- Do NOT propose new features; only propose removing, merging, or streamlining.

## Deliverable of Phase 1

Write `AUDIT-REPORT.md` at repo root, **in Vietnamese**, with exactly these sections:
1. **Tóm tắt** — 5–10 dòng: tình trạng chung, số lỗi theo mức độ.
2. **Lỗi (Bugs)** — table: # | Mức độ (Nghiêm trọng/Trung bình/Nhẹ) | Màn hình/File | Mô tả | Cách tái hiện | Đề xuất sửa.
3. **Quy trình** — theo từng Module 1→8: Đúng / Thiếu / Sai / Thừa + giải thích.
4. **Trùng lặp & dư thừa** — inventory table with KEEP/MERGE/REMOVE recommendations.
5. **Đề xuất tối ưu** — prioritized Cao/Trung/Thấp with estimated effort (S/M/L) each.
6. **Kế hoạch sửa đề xuất** — ordered checklist for Phase 2.

After writing the report, output `✅ Audit xong — chờ duyệt AUDIT-REPORT.md` and **STOP. Do not proceed to Phase 2.**

## Phase 2 — Fix (only after explicit human approval)

- Fix ONLY the items the human approves, in the approved order (Critical first). One group at a time; after each group: run type-check + tests + re-verify the affected flow, output `✅ Đã sửa: <items>`.
- MUST NOT: change the DB schema, delete tables, or remove any screen/report without naming it and getting explicit approval first; add new features; refactor beyond approved items.

## Done when

Phase 1: `AUDIT-REPORT.md` exists, every finding has concrete evidence, and the agent has stopped for review. Phase 2: all approved items fixed, tests green, reconciliation numbers still exact, app runs clean with seed data.
