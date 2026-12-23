import { transaction } from './db.js';
import { InputError } from './leads.js';
export async function subscribe(providerId) {
  return transaction(async db => {
    const p = await db.query('SELECT id FROM providers WHERE id=$1',[providerId]);
    if (!p.rowCount) throw new InputError('Provider not found.',404);
    return (await db.query("INSERT INTO payments(provider_id) VALUES ($1) RETURNING *",[providerId])).rows[0];
  });
}
// Local demonstration only. This function is not exposed as a webhook.
export async function recordDemoOutcome(paymentId, eventId, outcome) {
  if (!['succeeded','failed'].includes(outcome) || !eventId) throw new Error('Invalid demo outcome.');
  return transaction(async db => {
    const old = (await db.query('SELECT * FROM payment_events WHERE event_id=$1',[eventId])).rows[0];
    if (old) {
      if (String(old.payment_id) !== String(paymentId) || old.outcome !== outcome) throw new Error('Event ID already used for a different outcome.');
      return { duplicate: true, event: old };
    }
    const payment = (await db.query('SELECT * FROM payments WHERE id=$1',[paymentId])).rows[0];
    if (!payment) throw new Error('Payment not found.');
    if (payment.state !== 'pending') throw new Error('Payment already completed.');
    const event = (await db.query('INSERT INTO payment_events(event_id,payment_id,outcome) VALUES ($1,$2,$3) RETURNING *',[eventId,paymentId,outcome])).rows[0];
    await db.query('UPDATE payments SET state=$2 WHERE id=$1',[paymentId,outcome]);
    if (outcome === 'succeeded') {
      await db.query("UPDATE providers SET used=0,quota_month=to_char(now() AT TIME ZONE 'UTC','YYYY-MM') WHERE id=$1",[payment.provider_id]);
    }
    return { duplicate: false, event };
  });
}
