'use client';
import { useState, useEffect } from 'react';
export default function Tools(){
  const [out,setOut]=useState('Choose an operation to view its result.');
  const [overview,setOverview]=useState(null);
  const [busy,setBusy]=useState(false);
  async function refresh(){
    try {const r=await fetch('/api/overview',{cache:'no-store'});const d=await r.json();if(!r.ok) throw Error(d.error);setOverview(d);}catch(e){setOut(e.message);}
  }
  useEffect(()=>{refresh();},[]);
  async function generate(n){
    setBusy(true);
    try{
      const base=7000000000+Math.floor(Math.random()*900000000);
      const results=await Promise.all(Array.from({length:n},async(_,i)=>{
        const r=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customerName:'Demo customer '+(i+1),mobile:String(base+i),city:'Pune',serviceId:1+(i%3),description:'Evaluation enquiry '+(i+1)})});
        return {http:r.status,...await r.json()};
      }));
      setOut(JSON.stringify(results,null,2));await refresh();
    }catch(e){setOut(e.message);}finally{setBusy(false);}
  }
  async function subscribe(id){
    setBusy(true);
    try{const r=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({providerId:id})});setOut(JSON.stringify(await r.json(),null,2));await refresh();}catch(e){setOut(e.message);}finally{setBusy(false);}
  }
  return <><div className="tools">
    <section className="card"><h2>Generate enquiries</h2><p className="toolcopy">Requests are sent concurrently for batch tests.</p>{[1,10,20].map(n=><button disabled={busy} key={n} onClick={()=>generate(n)}>{n} lead{n>1?'s':''}</button>)}</section>
    <section className="card"><h2>Subscription request</h2><p className="toolcopy">Create a pending payment for a provider.</p>{[1,5].map(id=><button disabled={busy} key={id} onClick={()=>subscribe(id)}>Provider {id}</button>)}<p className="toolcopy">Use the local demo command to record an outcome.</p></section>
    <section className="card"><h2>Pending allocations</h2><button className="secondary" onClick={refresh}>Refresh</button><p className="toolcopy">{overview?.pending.length ?? '…'} shown</p></section>
    <section className="card"><h2>Notification queue</h2><p className="toolcopy">{overview?.notifications.length ?? '…'} pending or failed deliveries shown</p><p className="toolcopy">Use the local demo command to process or retry deliveries.</p></section>
  </div><div className="sectionhead"><h2>Operation result</h2></div><pre className="output" role="status">{out}</pre>
  <div className="sectionhead"><h2>Recent payments</h2></div><pre className="output">{JSON.stringify(overview?.payments ?? [],null,2)}</pre>
  <div className="sectionhead"><h2>Pending allocation details</h2></div><pre className="output">{JSON.stringify(overview?.pending ?? [],null,2)}</pre>
  <div className="sectionhead"><h2>Notification details</h2></div><pre className="output">{JSON.stringify(overview?.notifications ?? [],null,2)}</pre></>;
}