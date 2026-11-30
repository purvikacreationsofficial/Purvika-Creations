// POST /api/checkout/preview — validate a discount code and return the full price breakdown
import { z } from 'zod';
import { getRepository } from '../../../src/lib/db/index';
import { adaptEnv } from '../../../src/lib/env';
import { getUserFromRequest } from '../../../src/lib/auth/session';
import { COD_FEE_PAISE, isCodAvailable } from '../../../src/lib/payments/config';
import { isDeliveryMode, getDeliveryFeePaise } from '../../../src/lib/delivery/config';
import { computeOrderTotals } from '../../../src/lib/pricing';

interface Env {
  DB?: unknown;
  KV?: unknown;
  D1_DATABASE?: unknown;
  CATALOG_KV?: unknown;
  COD_ENABLED?: string;
  [key: string]: unknown;
}

const previewSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(10),
    variantId: z.string().optional(),
  })).min(1, 'Cart is empty'),
  discountCode: z.string().trim().max(40).optional(),
  paymentMethod: z.enum(['online', 'cod']).optional(),
  deliveryMode: z.string().optional(),
});

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const sendJson = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  try {
    const repo = getRepository(adaptEnv(context.env));
    const user = await getUserFromRequest(repo, context.request.headers.get('Cookie'));
    if (!user) return sendJson(401, { error: 'not_authenticated' });

    let body: unknown;
    try {
      body = await context.request.json();
    } catch {
      return sendJson(400, { error: 'invalid_body' });
    }
    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) {
      return sendJson(400, { error: 'validation_failed', details: parsed.error.issues.map((i) => i.message) });
    }

    const { items, discountCode } = parsed.data;
    const deliveryModeRaw = parsed.data.deliveryMode ?? 'courier';
    if (!isDeliveryMode(deliveryModeRaw)) return sendJson(400, { error: 'invalid_delivery_mode' });

    let itemTotalPaise = 0;
    for (const item of items) {
      const p = await repo.getProductById(item.productId);
      if (!p) return sendJson(400, { error: 'unknown_product', productId: item.productId });
      if (!p.active) return sendJson(400, { error: 'inactive_product', productId: item.productId });
      itemTotalPaise += p.price_paise * item.quantity;
    }

    let discountPaise = 0;
    let appliedCode: string | null = null;
    if (discountCode) {
      const result = await repo.getDiscountForCheckout(discountCode, itemTotalPaise, new Date().toISOString());
      if (!result) return sendJson(400, { error: 'invalid_discount_code' });
      discountPaise = result.discountPaise;
      appliedCode = result.discount.code;
    }

    const method = parsed.data.paymentMethod ?? 'online';
    const codEnabled = context.env.COD_ENABLED !== 'false';
    const codFeePaise = method === 'cod' && isCodAvailable(itemTotalPaise, codEnabled) ? COD_FEE_PAISE : 0;

    const totals = computeOrderTotals({
      itemTotalPaise,
      discountPaise,
      deliveryFeePaise: getDeliveryFeePaise(deliveryModeRaw),
      codFeePaise,
    });
    return sendJson(200, { ...totals, discountCode: appliedCode });
  } catch (err) {
    console.error('checkout/preview failed:', err);
    return sendJson(500, { error: 'preview_failed' });
  }
};
