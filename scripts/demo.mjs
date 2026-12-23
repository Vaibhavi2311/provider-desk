import { existsSync } from 'node:fs';
if (existsSync('.env')) process.loadEnvFile('.env');
const { pool } = await import('../lib/db.js');
const { subscribe, recordDemoOutcome } = await import('../lib/payments.js');
const { retryAllocation, deliverNotifications } = await import('../lib/leads.js');
const [command, a, b] = process.argv.slice(2);
try {
  let result;
  if (command === 'subscribe') result = await subscribe(Number(a));
  else if (command === 'success' || command === 'fail') {
    if (!a || !b) throw new Error('Provide payment ID and event ID.');
    result = await recordDemoOutcome(a,b,command === 'success' ? 'succeeded' : 'failed');
  } else if (command === 'retry-allocation') result = await retryAllocation(a);
  else if (command === 'notify') result = await deliverNotifications(a === 'fail');
  else throw new Error('Commands include subscribe ID, success PAYMENT EVENT, fail PAYMENT EVENT, retry-allocation ID, notify [fail].');
  console.log(JSON.stringify(result,null,2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { await pool.end(); }
