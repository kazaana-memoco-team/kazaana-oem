/**
 * Shopify の OAuth（/api/shopify/oauth/install と /callback）は、ローカルで
 * SHOPIFY_ADMIN_API_TOKEN を取るための一度きりの補助。
 *
 * - 本番（NODE_ENV が development 以外）では使えない（404）。本番のトークンは README の
 *   「Shopify Custom App 作成」の手順で Shopify の管理画面から取り、Vercel の環境変数に入れる
 * - ローカルでも、取ったトークンは画面（応答）に出さず、`npm run dev` のターミナルにだけ出す
 */
export function isOAuthHelperEnabled(nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  return nodeEnv === "development";
}

/** 画面に出してよい形（先頭の種類の部分と末尾4文字だけ） */
export function maskToken(token: string): string {
  if (token.length <= 12) return "****";
  return `${token.slice(0, 6)}…${token.slice(-4)}`;
}
