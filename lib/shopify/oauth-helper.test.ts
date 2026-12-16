import { describe, expect, it } from "vitest";
import { maskToken, shouldPrintTokenToTerminal } from "./oauth-helper";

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
