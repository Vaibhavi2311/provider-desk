'use client';
import { useEffect, useState } from 'react';
export default function Dashboard() {
  const [search,setSearch] = useState('');
  const [service,setService] = useState('');
  const [page,setPage] = useState(1);
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  useEffect(()=>{
    let active = true;
    async function load() {
      try {
        const q = new URLSearchParams({search,service,page:String(page)});
        const r = await fetch('/api/dashboard?'+q,{cache:'no-store'});
        const body = await r.json();
        if (!r.ok) throw new Error(body.error);
        if (active) { setData(body); setError(''); }
      } catch(e) { if (active) setError(e.message || 'Unable to load dashboard.'); }
    }
    load(); const timer = setInterval(load,5000);
    return ()=>{active=false;clearInterval(timer);};
  },[search,service,page]);
  return <>
    <div className="sectionhead"><h2>Provider capacity</h2><span className="live">● Live · 5s</span></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {!data && !error && <p>Loading providers…</p>}
    <div className="providers">{data?.providers.map(p=><article className="card provider" key={p.id}>
      <div className="sectionhead"><h3>{p.name}</h3><span className="pill">{p.active ? 'Active' : 'Inactive'}</span></div>
      <p>{p.services.join(' · ')}</p>
      <div className="bar"><i style={{width:`${p.used/p.monthly_quota*100}%`}}/></div>
      <div className="smallrow"><span>{p.used} / {p.monthly_quota} used</span><b>{p.monthly_quota-p.used} left</b></div>
      <p className="muted">{p.total} leads received in total</p>
      {p.recent.length > 0 && <div className="recent"><b>Recent leads</b>{p.recent.map(l=><div key={l.id}>{l.customer_name} · {l.service_name}</div>)}</div>}
    </article>)}</div>
    <div className="sectionhead"><h2>Enquiry activity</h2></div>
    <div className="filters"><input aria-label="Search enquiries" placeholder="Search name, mobile or city" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
    <select aria-label="Filter by service" value={service} onChange={e=>{setService(e.target.value);setPage(1);}}><option value="">All services</option>{[1,2,3].map(n=><option key={n} value={n}>Service {n}</option>)}</select></div>
    <div className="list">{data?.leads.map(l=><article className="card lead" key={l.id}>
      <div className="sectionhead"><h3>{l.customer_name}</h3><span className="pill">{l.status}</span></div>
      <p className="muted">#{l.id} · {l.service_name} · {l.city} · {l.mobile} · {new Date(l.created_at).toLocaleString()}</p>
      <p>{l.description}</p><p><b>Providers</b> · {l.providers.join(', ') || 'Awaiting allocation'}</p>{l.reason && <p>{l.reason}</p>}
    </article>)}</div>
    {data?.total === 0 && <p className="empty">No matching enquiries yet.</p>}
    {data && <div className="pagination"><button className="secondary" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {data.pages} · {data.total} enquiries</span><button className="secondary" disabled={page>=data.pages} onClick={()=>setPage(page+1)}>Next</button></div>}
  </>;
}
