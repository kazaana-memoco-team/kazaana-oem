import { describe, expect, it } from "vitest";
import { maskToken, resolveShopDomain, shouldPrintTokenToTerminal, stateCookieOptions } from "./oauth-helper";

describe("トークンをターミナルに出すのは開発のときだけ（本番はログにも出さない）", () => {
  it("development では出す", () => {
    expect(shouldPrintTokenToTerminal("development")).toBe(true);
  });
  it.each(["production", "test", "", undefined])("%s では出さない", (env) => {
    expect(shouldPrintTokenToTerminal(env as string | undefined)).toBe(false);
  });
});

describe("トークンは画面に出さない形にする", () => {
  it("先頭6文字と末尾4文字だけ残す", () => {
    // 本物のトークンの形をそのまま書くと GitHub の秘密の検出に止められるので、実行時に組み立てる
    const fake = ["shp", "at_", "0123456789", "abcdef".repeat(3), "wxyz"].join("");
    const masked = maskToken(fake);
    expect(masked).toBe("shpat_…wxyz");
    expect(masked).not.toContain("0123456789");
  });
  it("短いものは全部伏せる", () => {
    expect(maskToken("short")).toBe("****");
  });
});

describe("OAuth の店のドメイン（外のサイトへ転送しない）", () => {
  const ENV = "thebecos.myshopify.com";
  it("今の店（SHOPIFY_STORE_DOMAIN）はこれまでどおり使える", () => {
    expect(resolveShopDomain(null, ENV)).toBe("thebecos.myshopify.com");
    expect(resolveShopDomain("thebecos.myshopify.com", ENV)).toBe("thebecos.myshopify.com");
    expect(resolveShopDomain("thebecos", ENV)).toBe("thebecos.myshopify.com");
    expect(resolveShopDomain("TheBecos.myshopify.com", ENV)).toBe("thebecos.myshopify.com");
  });
  it("SHOPIFY_STORE_DOMAIN が店名だけでも同じに扱う", () => {
    expect(resolveShopDomain(null, "thebecos")).toBe("thebecos.myshopify.com");
    expect(resolveShopDomain("thebecos.myshopify.com", "thebecos")).toBe("thebecos.myshopify.com");
  });
  it("別の店は通さない（SHOPIFY_STORE_DOMAIN があるとき）", () => {
    expect(resolveShopDomain("other.myshopify.com", ENV)).toBeNull();
  });
  it.each([
    "evil.com",
    "evil.com/x",
    "evil.com#",
    "evil.com?.myshopify.com",
    "a.b.myshopify.com",
    "-x.myshopify.com",
    "x.myshopify.com.evil.com",
    "user@evil.com",
    "",
    "   ",
  ])("%s は通さない", (shop) => {
    expect(resolveShopDomain(shop, undefined)).toBeNull();
    expect(resolveShopDomain(shop, ENV)).toBeNull();
  });
  it("SHOPIFY_STORE_DOMAIN が無ければ、myshopify の形なら通す（これまでどおり）", () => {
    expect(resolveShopDomain("someshop.myshopify.com", undefined)).toBe("someshop.myshopify.com");
    expect(resolveShopDomain(null, undefined)).toBeNull();
  });
});

describe("state の Cookie", () => {
  it("本番は Secure・HttpOnly・SameSite=Lax", () => {
    expect(stateCookieOptions("production")).toMatchObject({ httpOnly: true, sameSite: "lax", secure: true });
  });
  it("手元（http://localhost）では Secure を付けない", () => {
    expect(stateCookieOptions("development").secure).toBe(false);
  });
});
