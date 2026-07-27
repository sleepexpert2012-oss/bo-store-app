import { describe, expect, it } from "vitest";
import { assertRole, canAccessPath, landingPathForRole } from "./authorization";

describe("authorization", () => {
  it("admin được truy cập toàn bộ module", () => {
    expect(canAccessPath("admin", "/quan-tri")).toBe(true);
    expect(canAccessPath("admin", "/mua-hang")).toBe(true);
  });

  it("thu ngân chỉ vào bán hàng và khu vực dùng chung", () => {
    expect(canAccessPath("cashier", "/ban-hang")).toBe(true);
    expect(canAccessPath("cashier", "/doi-tac")).toBe(true);
    expect(canAccessPath("cashier", "/quan-tri")).toBe(false);
    expect(canAccessPath("cashier", "/mua-hang")).toBe(false);
  });

  it("nhân viên kho vào mua hàng, chuẩn bị và tồn kho", () => {
    expect(canAccessPath("warehouse", "/mua-hang")).toBe(true);
    expect(canAccessPath("warehouse", "/san-xuat")).toBe(true);
    expect(canAccessPath("warehouse", "/ton-kho")).toBe(true);
    expect(canAccessPath("warehouse", "/ban-hang")).toBe(false);
    expect(canAccessPath("warehouse", "/tai-chinh")).toBe(false);
  });

  it("mutation admin-only từ chối role khác", () => {
    expect(() => assertRole("cashier", ["admin"])).toThrow("FORBIDDEN");
    expect(() => assertRole("warehouse", ["admin"])).toThrow("FORBIDDEN");
    expect(() => assertRole("admin", ["admin"])).not.toThrow();
  });

  it("chọn đúng màn hình mặc định theo vai trò", () => {
    expect(landingPathForRole("cashier")).toBe("/ban-hang");
    expect(landingPathForRole("warehouse")).toBe("/ton-kho");
    expect(landingPathForRole("admin")).toBe("/tong-quan");
  });
});
