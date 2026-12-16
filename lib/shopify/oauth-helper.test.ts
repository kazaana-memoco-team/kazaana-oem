import { describe, expect, it } from "vitest";
import { isOAuthHelperEnabled, maskToken } from "./oauth-helper";

describe("Shopify の OAuth の補助は開発のときだけ", () => {
  it("development では使える", () => {
    expect(isOAuthHelperEnabled("development")).toBe(true);
  });
  it.each(["production", "test", "", undefined])("%s では使えない", (env) => {
    expect(isOAuthHelperEnabled(env as string | undefined)).toBe(false);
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
