import { pool, transaction } from './db.js';

const serviceIds = new Set([1,2,3]);

export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function validate(input) {
  const name = String(input.customerName ?? '').trim();
  const mobile = String(input.mobile ?? '').trim().replace(/[\s()-]/g, '');
  const city = String(input.city ?? '').trim();
  const description = String(input.description ?? '').trim();
  const service = Number(input.serviceId);
  if (!name || name.length > 100 || !city || city.length > 100 ||
      !description || description.length > 3000 || !/^\+?\d{10,15}$/.test(mobile) ||
      !Number.isInteger(service) || !serviceIds.has(service)) {
    throw new InputError('Enter a name, city, valid mobile, service and description.');
  }
  return { name, mobile, city, description, service };
}
async function allocate(db, leadId, service) {
  const rule = (await db.query('SELECT mandatory, rotation, rotating_count AS count FROM allocation_rules WHERE service_id=$1',[service])).rows[0];
  if (!rule) throw new Error('Allocation rule missing.');
  const month = (await db.query("SELECT to_char(now() AT TIME ZONE 'UTC','YYYY-MM') AS month")).rows[0].month;
  await db.query("UPDATE providers SET used=0, quota_month=$1 WHERE quota_month <> $1", [month]);
  const eligible = new Set((await db.query(
    'SELECT p.id FROM providers p JOIN provider_services s ON s.provider_id=p.id WHERE s.service_id=$1 AND p.active AND p.used<p.monthly_quota', [service]
  )).rows.map(r => r.id));
  const cursor = (await db.query('SELECT rotation_after FROM services WHERE id=$1', [service])).rows[0].rotation_after;
  const ordered = [...rule.rotation.filter(id => id > cursor), ...rule.rotation.filter(id => id <= cursor)];
  const selected = ordered.filter(id => eligible.has(id)).slice(0, rule.count);
  let reason = null;
  if (rule.mandatory.some(id => !eligible.has(id))) reason = 'A mandatory provider is inactive or out of quota.';
  else if (selected.length !== rule.count) reason = 'Insufficient eligible providers with remaining quota.';
  if (reason) {
    await db.query("UPDATE leads SET status='pending', reason=$2 WHERE id=$1", [leadId, reason]);
    return { status: 'pending', reason };
  }
  for (const id of [...rule.mandatory, ...selected]) {
    await db.query('INSERT INTO assignments(lead_id,provider_id) VALUES ($1,$2)', [leadId,id]);
    await db.query('UPDATE providers SET used=used+1 WHERE id=$1', [id]);
    await db.query('INSERT INTO notifications(lead_id,provider_id) VALUES ($1,$2)', [leadId,id]);
  }
  await db.query('UPDATE services SET rotation_after=$2 WHERE id=$1', [service,selected.at(-1)]);
  await db.query("UPDATE leads SET status='allocated',reason=NULL WHERE id=$1", [leadId]);
  return { status: 'allocated', providers: [...rule.mandatory,...selected] };
}
export async function createLead(input) {
  const v = validate(input);
  try {
    return await transaction(async db => {
      const row = (await db.query(
        "INSERT INTO leads(customer_name,mobile,city,service_id,description,status) VALUES ($1,$2,$3,$4,$5,'pending') RETURNING id",
        [v.name,v.mobile,v.city,v.service,v.description]
      )).rows[0];
      return { id: row.id, ...await allocate(db,row.id,v.service) };
    });
  } catch (e) {
    if (e.code === '23505') throw new InputError('This mobile has already submitted an enquiry for this service.',409);
    throw e;
  }
}
export async function retryAllocation(id) {
  return transaction(async db => {
    const lead = (await db.query('SELECT * FROM leads WHERE id=$1', [id])).rows[0];
    if (!lead) throw new InputError('Lead not found.',404);
    if (lead.status === 'allocated') return { id, status: 'allocated' };
    return { id, ...await allocate(db,id,lead.service_id) };
  });
}
// Demo delivery adapter. Replace with a mail provider when integrating email.
export async function deliverNotifications(simulateFailure = false) {
  return transaction(async db => {
    const result = await db.query(
      "UPDATE notifications SET attempts=attempts+1,state=$1,last_error=$2 WHERE state IN ('pending','failed') RETURNING lead_id,provider_id",
      [simulateFailure ? 'failed' : 'sent', simulateFailure ? 'Simulated delivery failure' : null]
    );
    return { attempted: result.rowCount, state: simulateFailure ? 'failed' : 'sent' };
  });
}
export async function dashboard({ search = '', service = '', page = 1 } = {}) {
  const size = 12;
  const offset = (page-1)*size;
  const providers = (await pool.query(`
    SELECT p.id,p.name,p.active,p.monthly_quota,
      CASE WHEN p.quota_month=to_char(now() AT TIME ZONE 'UTC','YYYY-MM') THEN p.used ELSE 0 END AS used,
      (SELECT count(*)::int FROM assignments a WHERE a.provider_id=p.id) AS total,
      COALESCE((SELECT json_agg(x) FROM (SELECT l.id,l.customer_name,s.name AS service_name,a.received_at
        FROM assignments a JOIN leads l ON l.id=a.lead_id JOIN services s ON s.id=l.service_id
        WHERE a.provider_id=p.id ORDER BY a.received_at DESC,a.lead_id DESC LIMIT 3) x),'[]'::json) AS recent,
      ARRAY(SELECT s.name FROM provider_services ps JOIN services s ON s.id=ps.service_id WHERE ps.provider_id=p.id ORDER BY s.id) AS services
    FROM providers p ORDER BY p.id`)).rows;
  const params = [search, service ? Number(service) : null];
  const where = `WHERE ($1='' OR l.customer_name ILIKE '%'||$1||'%' OR l.mobile ILIKE '%'||$1||'%' OR l.city ILIKE '%'||$1||'%')
    AND ($2::int IS NULL OR l.service_id=$2)`;
  const total = (await pool.query('SELECT count(*)::int AS n FROM leads l '+where,params)).rows[0].n;
  const leads = (await pool.query(`SELECT l.*,s.name AS service_name,
    ARRAY(SELECT p.name FROM assignments a JOIN providers p ON p.id=a.provider_id WHERE a.lead_id=l.id ORDER BY p.id) AS providers
    FROM leads l JOIN services s ON s.id=l.service_id ${where}
    ORDER BY l.created_at DESC,l.id DESC LIMIT $3 OFFSET $4`, [...params,size,offset])).rows;
  return { providers, leads, total, page, pages: Math.max(1,Math.ceil(total/size)) };
}
