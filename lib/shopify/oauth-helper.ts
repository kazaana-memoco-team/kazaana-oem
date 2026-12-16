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

/** Shopify の店のドメインの形（xxx.myshopify.com）。これに合わない shop には転送しない */
export const SHOP_DOMAIN_RE = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i;

function normalizeShop(value: string): string {
  const v = value.trim().toLowerCase();
  return v.endsWith(".myshopify.com") ? v : `${v}.myshopify.com`;
}

/**
 * OAuth で使う店のドメインを決める。使えないときは null（呼ぶ側は 400 を返す）。
 * - shop（?shop= か、無ければ SHOPIFY_STORE_DOMAIN）を、これまでどおり「.myshopify.com が無ければ足す」形にそろえる
 * - xxx.myshopify.com の形に合わなければ使わない（外のサイトへ転送しないため）
 * - SHOPIFY_STORE_DOMAIN が xxx.myshopify.com の形で入っていれば、それと同じ店だけを使う
 */
export function resolveShopDomain(shopParam: string | null | undefined, envDomain: string | undefined): string | null {
  const raw = shopParam ?? envDomain;
  if (!raw || !raw.trim()) return null;
  const shop = normalizeShop(raw);
  if (!SHOP_DOMAIN_RE.test(shop)) return null;
  if (envDomain && envDomain.trim()) {
    const expected = normalizeShop(envDomain);
    if (SHOP_DOMAIN_RE.test(expected) && expected !== shop) return null;
  }
  return shop;
}

/** state の Cookie の属性。本番は Secure（手元の http://localhost では付けない） */
export function stateCookieOptions(nodeEnv: string | undefined = process.env.NODE_ENV) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: nodeEnv === "production",
    maxAge: 600,
    path: "/",
  };
}
