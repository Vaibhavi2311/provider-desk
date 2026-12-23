import { createLead, dashboard, InputError } from '../../../lib/leads.js';
import { subscribe } from '../../../lib/payments.js';
import { pool } from '../../../lib/db.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function failure(error) {
  if (error instanceof InputError) return Response.json({ error: error.message }, { status: error.status });
  console.error(error);
  return Response.json({ error: 'The operation could not be completed. Check the database connection.' }, { status: 500 });
}
export async function GET(request, context) {
  try {
    const { path } = await context.params;
    const route = path.join('/');
    if (route === 'dashboard') {
      const q = new URL(request.url).searchParams;
      const service = q.get('service') || '';
      const page = Number(q.get('page') || 1);
      if ((service && !['1','2','3'].includes(service)) || !Number.isSafeInteger(page) || page < 1 || page > 100000) {
        throw new InputError('Invalid filter or page.');
      }
      return Response.json(await dashboard({ search: (q.get('search') || '').slice(0,100), service, page }));
    }
    if (route === 'overview') {
      const [pending, notifications, payments] = await Promise.all([
        pool.query("SELECT id,customer_name,service_id,reason FROM leads WHERE status='pending' ORDER BY id DESC LIMIT 50"),
        pool.query("SELECT lead_id,provider_id,state,attempts,last_error FROM notifications WHERE state<>'sent' ORDER BY lead_id DESC LIMIT 50"),
        pool.query('SELECT id,provider_id,state,created_at FROM payments ORDER BY id DESC LIMIT 20')
      ]);
      return Response.json({ pending: pending.rows, notifications: notifications.rows, payments: payments.rows });
    }
    return Response.json({ error: 'Not found.' }, { status: 404 });
  } catch (error) { return failure(error); }
}
export async function POST(request, context) {
  try {
    const { path } = await context.params;
    const route = path.join('/');
    let body;
    try { body = await request.json(); } catch { throw new InputError('Expected a JSON request.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Expected an object.');
    if (route === 'enquiries') return Response.json(await createLead(body), { status: 201 });
    if (route === 'subscribe') {
      const id = Number(body.providerId);
      if (!Number.isInteger(id) || id < 1 || id > 8) throw new InputError('Choose a provider.');
      return Response.json(await subscribe(id), { status: 201 });
    }
    return Response.json({ error: 'Not found.' }, { status: 404 });
  } catch (error) { return failure(error); }
}
