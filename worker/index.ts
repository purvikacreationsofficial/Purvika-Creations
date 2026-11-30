// Cloudflare Worker entry point — routes /api/* to the same handler modules
// used previously by Pages Functions, and serves static assets for everything else.
// Static assets are served via the [assets] binding in wrangler.toml.

import { onRequestGet as catalogGet } from '../functions/api/catalog/index';
import { onRequestGet as authMeGet } from '../functions/api/auth/me';
import { onRequestPost as authGooglePost } from '../functions/api/auth/google';
import { onRequestPost as authLogoutPost } from '../functions/api/auth/logout';
import { onRequestPost as authRequestAdminPost } from '../functions/api/auth/request-admin';
import { onRequestPost as emailRequestPost } from '../functions/api/auth/email/request';
import { onRequestPost as emailVerifyPost } from '../functions/api/auth/email/verify';
import { onRequestGet as accountProfileGet, onRequestPost as accountProfilePost } from '../functions/api/account/profile';
import { onRequestGet as accountAddressesGet, onRequestPost as accountAddressesPost, onRequestDelete as accountAddressesDelete } from '../functions/api/account/addresses';
import { onRequestGet as adminProductsGet } from '../functions/api/admin/products';
import { onRequestGet as adminDiscountsGet } from '../functions/api/admin/discounts';
import { onRequestGet as adminMutateGet, onRequestPost as adminMutatePost } from '../functions/api/admin/mutate';
import { onRequestPost as adminOrderStatusPost } from '../functions/api/admin/order-status';
import { onRequestGet as adminOrdersGet } from '../functions/api/admin/orders';
import { onRequestGet as adminPreordersGet } from '../functions/api/admin/preorders';
import { onRequestGet as adminUsersGet } from '../functions/api/admin/users';
import { onRequestPost as checkoutCreateOrderPost } from '../functions/api/checkout/create-order';
import { onRequestPost as checkoutPreviewPost } from '../functions/api/checkout/preview';
import { onRequestGet as ordersMineGet } from '../functions/api/orders/mine';
import { onRequestPost as ordersCancelPost } from '../functions/api/orders/cancel';
import { onRequestPost as ordersUpdateShippingPost } from '../functions/api/orders/update-shipping';
import { onRequestGet as preordersMineGet } from '../functions/api/preorders/mine';
import { onRequestPost as preordersRegisterPost } from '../functions/api/preorders/register';
import { onRequestPost as preordersCancelPost } from '../functions/api/preorders/cancel';

type Handler = PagesFunction<any>;

interface Route {
  pattern: RegExp;
  methods: { [method: string]: Handler };
}

const routes: Route[] = [
  { pattern: /^\/api\/catalog$/, methods: { GET: catalogGet } },
  { pattern: /^\/api\/auth\/me$/, methods: { GET: authMeGet } },
  { pattern: /^\/api\/auth\/google$/, methods: { POST: authGooglePost } },
  { pattern: /^\/api\/auth\/logout$/, methods: { POST: authLogoutPost } },
  { pattern: /^\/api\/auth\/request-admin$/, methods: { POST: authRequestAdminPost } },
  { pattern: /^\/api\/auth\/email\/request$/, methods: { POST: emailRequestPost } },
  { pattern: /^\/api\/auth\/email\/verify$/, methods: { POST: emailVerifyPost } },
  { pattern: /^\/api\/account\/profile$/, methods: { GET: accountProfileGet, POST: accountProfilePost } },
  { pattern: /^\/api\/account\/addresses$/, methods: { GET: accountAddressesGet, POST: accountAddressesPost, DELETE: accountAddressesDelete } },
  { pattern: /^\/api\/admin\/products$/, methods: { GET: adminProductsGet } },
  { pattern: /^\/api\/admin\/discounts$/, methods: { GET: adminDiscountsGet } },
  { pattern: /^\/api\/admin\/mutate$/, methods: { GET: adminMutateGet, POST: adminMutatePost } },
  { pattern: /^\/api\/admin\/order-status$/, methods: { POST: adminOrderStatusPost } },
  { pattern: /^\/api\/admin\/orders$/, methods: { GET: adminOrdersGet } },
  { pattern: /^\/api\/admin\/preorders$/, methods: { GET: adminPreordersGet } },
  { pattern: /^\/api\/admin\/users$/, methods: { GET: adminUsersGet } },
  { pattern: /^\/api\/checkout\/create-order$/, methods: { POST: checkoutCreateOrderPost } },
  { pattern: /^\/api\/checkout\/preview$/, methods: { POST: checkoutPreviewPost } },
  { pattern: /^\/api\/orders\/mine$/, methods: { GET: ordersMineGet } },
  { pattern: /^\/api\/orders\/cancel$/, methods: { POST: ordersCancelPost } },
  { pattern: /^\/api\/orders\/update-shipping$/, methods: { POST: ordersUpdateShippingPost } },
  { pattern: /^\/api\/preorders\/mine$/, methods: { GET: preordersMineGet } },
  { pattern: /^\/api\/preorders\/register$/, methods: { POST: preordersRegisterPost } },
  { pattern: /^\/api\/preorders\/cancel$/, methods: { POST: preordersCancelPost } },
];

function jsonError(status: number, code: string): Response {
  return new Response(JSON.stringify({ error: code }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default {
  async fetch(request: Request, env: Record<string, unknown>, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    if (path.startsWith('/api/')) {
      for (const route of routes) {
        if (route.pattern.test(path)) {
          const handler = route.methods[method];
          if (!handler) return jsonError(405, 'method_not_allowed');
          try {
            return await handler({ request, env, ...ctx, next: async () => jsonError(404, 'not_found'), params: {} });
          } catch (err) {
            console.error(`API error ${method} ${path}:`, err);
            return jsonError(500, 'server_error');
          }
        }
      }
      return jsonError(404, 'not_found');
    }

    // Non-API requests fall through to the assets binding (static site).
    // If ASSETS is available, use it; otherwise return a 404.
    const assets = (env as { ASSETS?: { fetch: (req: Request) => Promise<Response> } }).ASSETS;
    if (assets) {
      return assets.fetch(request);
    }
    return jsonError(404, 'not_found');
  },
};
