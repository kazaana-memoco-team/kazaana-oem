/**
 * Shopify の OAuth（/api/shopify/oauth/install と /callback）の補助。
 *
 * - 流れ（install → Shopify の認可画面 → callback）はこれまでどおり。本番でも開発でも同じに動く
 * - 取ったアクセストークンは画面（応答）に出さない。画面には伏せた形だけ
 * - 開発（npm run dev）のときだけ、ターミナルにトークンを出す（.env.local の SHOPIFY_ADMIN_API_TOKEN に入れるため）。
 *   本番ではログにも出さない（Vercel のログに秘密を残さない）
 */
export function shouldPrintTokenToTerminal(nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  return nodeEnv === "development";
}

/** 画面に出してよい形（先頭の種類の部分と末尾4文字だけ） */
export function maskToken(token: string): string {
  if (token.length <= 12) return "****";
  return `${token.slice(0, 6)}…${token.slice(-4)}`;
}
