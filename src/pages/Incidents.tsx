import { useState } from 'react';
import { useStore, guardName, siteName } from '../store';
import { fmtDateTime } from '../data';
import type { Incident, IncidentSeverity } from '../types';
import { Badge, Modal, Field, Toast, useToast } from '../components/ui';

const CATEGORIES = ['Access breach', 'Aggression', 'Theft', 'Property damage', 'Medical', 'Fire / alarm', 'Suspicious activity', 'Other'];

function severityBadge(s: IncidentSeverity) {
  switch (s) {
    case 'critical': return <Badge tone="bad">Critical</Badge>;
    case 'high': return <Badge tone="bad">High</Badge>;
    case 'medium': return <Badge tone="warn">Medium</Badge>;
    default: return <Badge tone="info">Low</Badge>;
  }
}

function statusBadge(s: Incident['status']) {
  switch (s) {
    case 'open': return <Badge tone="bad">Open</Badge>;
    case 'investigating': return <Badge tone="warn">Investigating</Badge>;
    default: return <Badge tone="ok">Resolved</Badge>;
  }
}

export default function Incidents() {
  const { state, addIncident, setIncidentStatus } = useStore();
  const { toast, showToast } = useToast();
  const [filter, setFilter] = useState<'all' | Incident['status']>('all');
  const [selected, setSelected] = useState<Incident | null>(null);
  const [reporting, setReporting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    siteId: state.sites[0]?.id ?? '',
    guardId: state.guards[0]?.id ?? '',
    severity: 'medium' as IncidentSeverity,
    category: CATEGORIES[0],
    description: '',
    witnesses: '',
    policeNotified: false,
  });

  const list = state.incidents.filter((i) => filter === 'all' || i.status === filter);

  const submit = () => {
    if (!form.title.trim() || !form.description.trim()) return;
    addIncident(form);
    setReporting(false);
    showToast('Incident report filed');
    setForm({ ...form, title: '', description: '', witnesses: '', policeNotified: false });
  };

  const current = selected ? state.incidents.find((i) => i.id === selected.id) ?? null : null;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Incident reports</h1>
          <div className="sub">{state.incidents.filter((i) => i.status !== 'resolved').length} open · {state.incidents.length} total</div>
        </div>
        <div className="actions">
          <button className="btn btn-primary btn-sm" onClick={() => setReporting(true)}>+ Report incident</button>
        </div>
      </div>

      <div className="tabs">
        {(['all', 'open', 'investigating', 'resolved'] as const).map((f) => (
          <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card">
        {list.length === 0 ? (
          <div className="empty">No incidents in this view.</div>
        ) : (
          <table>
            <thead>
              <tr><th>Incident</th><th>Site</th><th>Reported by</th><th>Severity</th><th>Status</th><th>When</th></tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id} className="row-clickable" onClick={() => setSelected(i)}>
                  <td>
                    <strong>{i.title}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{i.category}</div>
                  </td>
                  <td>{siteName(state, i.siteId)}</td>
                  <td>{guardName(state, i.guardId)}</td>
                  <td>{severityBadge(i.severity)}</td>
                  <td>{statusBadge(i.status)}</td>
                  <td>{fmtDateTime(i.reportedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {current && (
        <Modal title={current.title} onClose={() => setSelected(null)} wide>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            {severityBadge(current.severity)}
            {statusBadge(current.status)}
            <Badge tone="neutral">{current.category}</Badge>
            {current.policeNotified && <Badge tone="info">Police notified</Badge>}
          </div>
          <p style={{ lineHeight: 1.65, color: 'var(--ink)' }}>{current.description}</p>
          <table>
            <tbody>
              <tr><td style={{ color: 'var(--muted)' }}>Site</td><td>{siteName(state, current.siteId)}</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Reported by</td><td>{guardName(state, current.guardId)}</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Reported</td><td>{fmtDateTime(current.reportedAt)}</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Witnesses</td><td>{current.witnesses || '—'}</td></tr>
            </tbody>
          </table>
          <div className="form-actions">
            {current.status === 'open' && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setIncidentStatus(current.id, 'investigating'); showToast('Marked as investigating'); }}>
                Start investigating
              </button>
            )}
            {current.status !== 'resolved' && (
              <button className="btn btn-primary btn-sm" onClick={() => { setIncidentStatus(current.id, 'resolved'); showToast('Incident resolved'); }}>
                Resolve incident
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>Close</button>
          </div>
        </Modal>
      )}

      {reporting && (
        <Modal title="Report an incident" onClose={() => setReporting(false)} wide>
          <Field label="Title">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Short summary of what happened" />
          </Field>
          <div className="form-row">
            <Field label="Site">
              <select value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
                {state.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Reporting guard">
              <select value={form.guardId} onChange={(e) => setForm({ ...form, guardId: e.target.value })}>
                {state.guards.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Severity">
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </Field>
          </div>
          <Field label="What happened">
            <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the incident, actions taken, and outcome…" />
          </Field>
          <Field label="Witnesses">
            <input value={form.witnesses} onChange={(e) => setForm({ ...form, witnesses: e.target.value })} placeholder="Names or roles of witnesses" />
          </Field>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5 }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={form.policeNotified} onChange={(e) => setForm({ ...form, policeNotified: e.target.checked })} />
            Police were notified / attended
          </label>
          <div className="form-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setReporting(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={submit}>File report</button>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
