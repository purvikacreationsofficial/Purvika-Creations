import { getRepository } from '../../../src/lib/db/index';
import { adaptEnv } from '../../../src/lib/env';
import { getUserFromRequest, isApprovedAdmin } from '../../../src/lib/auth/session';

interface Env {
  DB?: unknown;
  KV?: unknown;
  D1_DATABASE?: unknown;
  CATALOG_KV?: unknown;
  [key: string]: unknown;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const repo = getRepository(adaptEnv(context.env));
    const user = await getUserFromRequest(repo, context.request.headers.get('Cookie'));
    if (!user) return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    if (!isApprovedAdmin(user) || user.role !== 'superadmin') return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    return new Response(JSON.stringify({ discounts: await repo.getAllDiscounts() }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('admin/discounts GET failed:', error);
    return new Response(JSON.stringify({ error: 'discounts_failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};
