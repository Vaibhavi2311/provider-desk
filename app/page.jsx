import Link from 'next/link';
export default function Home() {
  return <section className="hero">
    <div className="eyebrow">SERVICE OPERATIONS</div>
    <h1>Enquiries, delivered<br/>with clarity.</h1>
    <p>Submit a service request and follow its allocation across the provider network.</p>
    <div className="actions"><Link className="button" href="/request-service">Request a service →</Link><Link className="button secondary" href="/dashboard">Open dashboard</Link></div>
    <div className="metrics"><div><strong>03</strong><span>Service categories</span></div><div><strong>08</strong><span>Network providers</span></div><div><strong>10</strong><span>Monthly quota per provider</span></div></div>
  </section>;
}
