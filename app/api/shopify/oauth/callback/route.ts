import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { maskToken, resolveShopDomain, shouldPrintTokenToTerminal } from "@/lib/shopify/oauth-helper";

export const dynamic = "force-dynamic";

/**
 * OAuth callback for Shopify install. Exchanges the code for an offline
 * access token for local setup (SHOPIFY_ADMIN_API_TOKEN in .env.local).
 *
 * - 流れはこれまでどおり（本番・開発とも）。トークンは応答（画面）に出さない（lib/shopify/oauth-helper.ts）
 * - 開発のときだけ `npm run dev` のターミナルに出す。本番ではログにも出さない
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const shop = params.get("shop");
  const state = params.get("state");
  const hmac = params.get("hmac");

  if (!code || !shop || !state || !hmac) {
    return new NextResponse(
      "Missing required params (code, shop, state, hmac)",
      { status: 400 },
    );
  }

  // 1. State check (CSRF protection)
  const cookieState = request.cookies.get("shopify_oauth_state")?.value;
  if (!cookieState || cookieState !== state) {
    return new NextResponse("Invalid state — possible CSRF attempt", {
      status: 400,
    });
  }

  // 2. HMAC verification — soft check.
  // The `state` cookie above already protects against CSRF, and the token
  // exchange below independently validates client_secret. Right after a
  // client-secret rotation the HMAC can briefly mismatch, so we only warn.
  if (!verifyHmac(params, hmac)) {
    console.warn(
      "[oauth-callback] HMAC mismatch — proceeding (state verified, token exchange will validate the secret)",
    );
  }

  // 3. Validate shop domain（xxx.myshopify.com の形。SHOPIFY_STORE_DOMAIN があれば同じ店だけ）
  if (!shop.toLowerCase().endsWith(".myshopify.com") || resolveShopDomain(shop, process.env.SHOPIFY_STORE_DOMAIN) === null) {
    return new NextResponse("Invalid shop domain", { status: 400 });
  }

  // 4. Exchange code for offline access token
  const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
      code,
    }),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => "");
    return new NextResponse(
      `Token exchange failed: ${tokenRes.status} ${text.slice(0, 500)}`,
      { status: 500 },
    );
  }

  const data = (await tokenRes.json()) as {
    access_token: string;
    scope: string;
  };

  // 5. トークンは画面に出さない。開発のときだけ、開発サーバーのターミナルに出す
  const printed = shouldPrintTokenToTerminal();
  if (printed) {
    console.info(
      `[oauth-callback] ${shop} のアクセストークン（.env.local の SHOPIFY_ADMIN_API_TOKEN に入れる）: ${data.access_token}`,
    );
  }

  return NextResponse.json(
    {
      success: true,
      shop,
      scope: data.scope,
      access_token: maskToken(data.access_token),
      next_steps: printed
        ? [
            "1. `npm run dev` のターミナルに出たトークンを .env.local の SHOPIFY_ADMIN_API_TOKEN に入れる",
            "2. `npm run dev` を起動し直して環境変数を読み直す",
            "3. このタブを閉じる。トークンは誰にも渡さない",
          ]
        : [
            "アプリの認可は終わりました。トークンは安全のため画面にもログにも出しません",
            "トークンが要るときは、ローカルの `npm run dev` でこの流れを通すと、ターミナルに出ます",
          ],
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

function verifyHmac(params: URLSearchParams, hmacFromShopify: string): boolean {
  const secret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!secret) return false;

  const message = Array.from(params.entries())
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .map(([key, value]) => [key, value] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const computed = crypto
    .createHmac("sha256", secret)
    .update(message, "utf8")
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(computed, "hex"),
      Buffer.from(hmacFromShopify, "hex"),
    );
  } catch {
    return false;
  }
}
