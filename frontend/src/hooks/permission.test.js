import { can, permissionsByRole } from "./permission";

describe("permissionsByRole", () => {
  it("defines admin, secretary and teacher roles", () => {
    expect(Object.keys(permissionsByRole).sort()).toEqual([
      "admin",
      "secretary",
      "teacher",
    ]);
  });
});

describe("can", () => {
  it("allows admin actions", () => {
    expect(can("admin", "add")).toBe(true);
    expect(can("admin", "delete")).toBe(true);
    expect(can("admin", "addPlanning")).toBe(false);
  });

  it("restricts secretary actions", () => {
    expect(can("secretary", "addPlanning")).toBe(true);
    expect(can("secretary", "add")).toBe(false);
    expect(can("secretary", "edit")).toBe(false);
    expect(can("secretary", "delete")).toBe(false);
    expect(can("secretary", "user")).toBe(false);
    expect(can("secretary", "profil")).toBe(true);
  });

  it("restricts teacher actions", () => {
    expect(can("teacher", "view")).toBe(true);
    expect(can("teacher", "class")).toBe(false);
    expect(can("teacher", "addPlanning")).toBe(false);
  });

  it("returns false for unknown roles and actions", () => {
    expect(can("unknown", "add")).toBe(false);
    expect(can("admin", "unknown")).toBe(false);
  });
});