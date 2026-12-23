'use client';
import { useState } from 'react';
import Link from 'next/link';
export default function RequestForm() {
  const [result,setResult] = useState(null);
  const [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setResult(null);
    const form = e.currentTarget;
    try {
      const data = Object.fromEntries(new FormData(form));
      const response = await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      const body = await response.json();
      setResult(response.ok ? { success: true, ...body } : { error: body.error });
      if (response.ok) form.reset();
    } catch { setResult({error:'Unable to reach the server.'}); }
    finally { setBusy(false); }
  }
  return <form className="card form" onSubmit={submit}>
    <div className="grid"><label>Customer name<input name="customerName" required maxLength={100} placeholder="Your full name"/></label>
    <label>Mobile number<input name="mobile" type="tel" required placeholder="9999999999"/></label>
    <label>City<input name="city" required maxLength={100} placeholder="Your city"/></label>
    <label>Service type<select name="serviceId" required defaultValue=""><option value="" disabled>Select a service</option>{[1,2,3].map(n=><option key={n} value={n}>Service {n}</option>)}</select></label></div>
    <label>Description of requirement<textarea name="description" required maxLength={3000} rows={5} placeholder="Describe the service you need"/></label>
    <button disabled={busy}>{busy ? 'Submitting…' : 'Submit enquiry →'}</button>
    {result && <div role="status" className={result.error ? 'notice error' : 'notice'}>{result.error || `Enquiry #${result.id} saved · ${result.status}`}{result.reason && <p>{result.reason}</p>} {result.success && <Link href="/dashboard">View dashboard</Link>}</div>}
  </form>;
}
