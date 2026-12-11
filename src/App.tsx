import { useState } from 'react';
import { useStore } from './store';
import Landing from './pages/Landing';
import Overview from './pages/Overview';
import Roster from './pages/Roster';
import Guards from './pages/Guards';
import Patrols from './pages/Patrols';
import Incidents from './pages/Incidents';
import Monitoring from './pages/Monitoring';
import Finance from './pages/Finance';
import Compliance from './pages/Compliance';
import { ShieldLogo } from './components/ui';

type Page = 'overview' | 'roster' | 'guards' | 'patrols' | 'incidents' | 'monitoring' | 'finance' | 'compliance';

const NAV: Array<{ id: Page; label: string; icon: string }> = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'roster', label: 'Roster', icon: '🗓️' },
  { id: 'guards', label: 'Guards', icon: '👮' },
  { id: 'patrols', label: 'Patrols', icon: '🧭' },
  { id: 'incidents', label: 'Incidents', icon: '🚨' },
  { id: 'monitoring', label: 'Monitoring', icon: '📡' },
  { id: 'finance', label: 'Invoicing & Payroll', icon: '🧾' },
  { id: 'compliance', label: 'Compliance', icon: '🪪' },
];

export default function App() {
  const [inApp, setInApp] = useState(false);
  const [page, setPage] = useState<Page>('overview');
  const { state, resetDemo } = useStore();

  if (!inApp) {
    return <Landing onLaunch={() => setInApp(true)} />;
  }

  const openIncidents = state.incidents.filter((i) => i.status !== 'resolved').length;
  const missedCalls = state.checkCalls.filter((c) => c.status === 'missed' || c.status === 'escalated').length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <ShieldLogo />
          Guard<span>house</span>
        </div>
        {NAV.map((n) => (
          <button key={n.id} className={`side-link ${page === n.id ? 'active' : ''}`} onClick={() => setPage(n.id)}>
            <span>{n.icon}</span> {n.label}
            {n.id === 'incidents' && openIncidents > 0 && <span className="count">{openIncidents}</span>}
            {n.id === 'monitoring' && missedCalls > 0 && <span className="count">{missedCalls}</span>}
          </button>
        ))}
        <div className="sidebar-foot">
          <button className="btn btn-ghost btn-sm" onClick={() => setInApp(false)} style={{ marginBottom: 8 }}>
            ← Back to website
          </button>
          <div>
            Demo data is stored in your browser.
            <br />
            <button
              className="icon-btn"
              style={{ padding: 0, fontSize: 12.5 }}
              onClick={() => {
                resetDemo();
                setPage('overview');
              }}
            >
              Reset demo data
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        {page === 'overview' && <Overview go={(p) => setPage(p as Page)} />}
        {page === 'roster' && <Roster />}
        {page === 'guards' && <Guards />}
        {page === 'patrols' && <Patrols />}
        {page === 'incidents' && <Incidents />}
        {page === 'monitoring' && <Monitoring />}
        {page === 'finance' && <Finance />}
        {page === 'compliance' && <Compliance />}
      </main>
    </div>
  );
}
