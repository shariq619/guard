import { useState } from 'react';
import { useStore, guardName } from '../store';
import { fmtDateTime, todayISO } from '../data';
import { Badge, ProgressBar, Toast, useToast } from '../components/ui';

export default function Patrols() {
  const { state, addScan } = useStore();
  const { toast, showToast } = useToast();
  const today = todayISO();
  const [siteId, setSiteId] = useState(state.sites[0]?.id ?? '');
  const site = state.sites.find((s) => s.id === siteId) ?? state.sites[0];

  const todayScans = state.scans.filter((sc) => sc.at.slice(0, 10) === today);
  const onDutyGuards = state.guards.filter((g) => g.status === 'active');
  const [guardId, setGuardId] = useState(onDutyGuards[0]?.id ?? '');

  const scanFor = (checkpoint: string) =>
    todayScans
      .filter((sc) => sc.siteId === site.id && sc.checkpoint === checkpoint)
      .sort((a, b) => b.at.localeCompare(a.at))[0];

  const doneCount = site.checkpoints.filter((cp) => scanFor(cp)).length;
  const pct = site.checkpoints.length ? Math.round((doneCount / site.checkpoints.length) * 100) : 0;

  const recent = [...state.scans].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Patrols &amp; guard tours</h1>
          <div className="sub">Checkpoint proof-of-presence for every site, today</div>
        </div>
        <div className="actions">
          <select value={guardId} onChange={(e) => setGuardId(e.target.value)} style={{ width: 'auto' }}>
            {onDutyGuards.map((g) => (
              <option key={g.id} value={g.id}>Scanning as {g.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="tabs">
        {state.sites.map((s) => (
          <button key={s.id} className={`tab ${s.id === site.id ? 'active' : ''}`} onClick={() => setSiteId(s.id)}>
            {s.name}
          </button>
        ))}
      </div>

      <div className="card">
        <h3>{site.name} — tour progress</h3>
        <ProgressBar pct={pct} tone={pct >= 80 ? 'ok' : pct >= 40 ? 'warn' : 'bad'} />
        <div className="stat-sub" style={{ marginTop: 8 }}>
          {doneCount} of {site.checkpoints.length} checkpoints scanned today ({pct}%) · {site.address}
        </div>
        <div className="checkpoint-grid mt">
          {site.checkpoints.map((cp) => {
            const scan = scanFor(cp);
            return (
              <div key={cp} className={`checkpoint ${scan ? 'done' : ''}`}>
                <div className="cp-name">{scan ? '✓ ' : '○ '}{cp}</div>
                <div className="cp-sub">
                  {scan
                    ? `${guardName(state, scan.guardId)} · ${fmtDateTime(scan.at)}`
                    : 'Not scanned yet today'}
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    addScan(site.id, cp, guardId);
                    showToast(`Checkpoint scanned: ${cp}`);
                  }}
                >
                  Simulate scan
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card mt">
        <h3>Recent patrol activity</h3>
        {recent.length === 0 ? (
          <div className="empty">No patrol scans recorded yet.</div>
        ) : (
          <table>
            <thead>
              <tr><th>Time</th><th>Site</th><th>Checkpoint</th><th>Guard</th><th>Proof</th></tr>
            </thead>
            <tbody>
              {recent.map((sc) => (
                <tr key={sc.id}>
                  <td>{fmtDateTime(sc.at)}</td>
                  <td>{state.sites.find((s) => s.id === sc.siteId)?.name}</td>
                  <td>{sc.checkpoint}</td>
                  <td>{guardName(state, sc.guardId)}</td>
                  <td><Badge tone="ok">Verified scan</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Toast message={toast} />
    </div>
  );
}
