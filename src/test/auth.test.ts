import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireRole } from "@/lib/auth";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), eq: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: () => ({ select: () => ({ eq: mocks.eq }) }),
  },
}));
describe("SpareBay role guards", () => {
  beforeEach(() => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "test-user" } }, error: null });
  });
  it.each(["owner", "business", "admin"] as const)(
    "allows the %s role into its page",
    async (role) => {
      mocks.eq.mockResolvedValue({ data: [{ role }], error: null });
      await expect(requireRole(role)).resolves.toEqual({ role, userId: "test-user" });
    },
  );
  it.each([
    ["owner", "admin", "/owner"],
    ["owner", "business", "/owner"],
    ["business", "owner", "/search"],
    ["business", "admin", "/search"],
    ["admin", "owner", "/admin"],
    ["admin", "business", "/admin"],
  ] as const)("blocks %s from %s pages", async (actual, wanted, home) => {
    mocks.eq.mockResolvedValue({ data: [{ role: actual }], error: null });
    await expect(requireRole(wanted)).rejects.toMatchObject({ options: { to: home } });
  });
  it("blocks signed-out visitors", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(requireRole("owner")).rejects.toMatchObject({ options: { to: "/auth" } });
  });
});
