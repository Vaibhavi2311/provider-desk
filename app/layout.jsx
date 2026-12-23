import './style.css';
import Link from 'next/link';
export const metadata = { title: 'Provider Desk', description: 'Service enquiries and provider allocation workspace' };
export default function Layout({ children }) {
  return <html lang="en"><body>
    <header className="top"><div className="nav">
      <Link href="/" className="brand"><span className="mark">P</span><span>Provider <b>Desk</b></span></Link>
      <nav><Link href="/request-service">Request service</Link><Link href="/dashboard">Dashboard</Link><Link href="/test-tools">Test tools</Link></nav>
    </div></header>
    <main>{children}</main>
    <footer>Provider Desk <span>·</span> Evaluation workspace</footer>
  </body></html>;
}
