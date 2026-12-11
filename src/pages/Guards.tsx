import { useState } from 'react';
import { useStore } from '../store';
import { complianceLevel, daysUntil, fmtDate, money, todayISO } from '../data';
import { Badge, Modal, Field, Toast, useToast } from '../components/ui';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function expiryBadge(iso: string) {
  const lvl = complianceLevel(iso);
  const days = daysUntil(iso);
  if (lvl === 'expired') return <Badge tone="bad">Expired {Math.abs(days)}d ago</Badge>;
  if (lvl === 'expiring') return <Badge tone="warn">{days}d left</Badge>;
  return <Badge tone="ok">{fmtDate(iso)}</Badge>;
}

export default function Guards() {
  const { state, addGuard } = useStore();
  const { toast, showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    licenceNo: '',
    licenceExpiry: todayISO(),
    firstAidExpiry: todayISO(),
    phone: '',
    baseRate: 32,
    unavailableDays: [] as number[],
  });

  const toggleDay = (d: number) =>
    setForm((f) => ({
      ...f,
      unavailableDays: f.unavailableDays.includes(d)
        ? f.unavailableDays.filter((x) => x !== d)
        : [...f.unavailableDays, d],
    }));

  const save = () => {
    if (!form.name.trim() || !form.licenceNo.trim()) return;
    addGuard({ ...form, status: 'active' });
    setOpen(false);
    showToast(`${form.name} added to the workforce`);
    setForm({ name: '', licenceNo: '', licenceExpiry: todayISO(), firstAidExpiry: todayISO(), phone: '', baseRate: 32, unavailableDays: [] });
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Guards</h1>
          <div className="sub">{state.guards.filter((g) => g.status === 'active').length} active of {state.guards.length} on file</div>
        </div>
        <div className="actions">
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>+ Add guard</button>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Licence</th>
              <th>Licence expiry</th>
              <th>First aid</th>
              <th>Base rate</th>
              <th>Unavailable</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {state.guards.map((g) => (
              <tr key={g.id}>
                <td>
                  <strong>{g.name}</strong>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{g.phone}</div>
                </td>
                <td>{g.licenceNo}</td>
                <td>{expiryBadge(g.licenceExpiry)}</td>
                <td>{expiryBadge(g.firstAidExpiry)}</td>
                <td>{money(g.baseRate)}/h</td>
                <td>{g.unavailableDays.length ? g.unavailableDays.map((d) => DAY_NAMES[d]).join(', ') : '—'}</td>
                <td>
                  {g.status === 'active' ? <Badge tone="ok">Active</Badge> : g.status === 'on-leave' ? <Badge tone="warn">On leave</Badge> : <Badge tone="bad">Suspended</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal title="Add guard" onClose={() => setOpen(false)}>
          <Field label="Full name">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Alex Morgan" />
          </Field>
          <div className="form-row">
            <Field label="Licence number">
              <input value={form.licenceNo} onChange={(e) => setForm({ ...form, licenceNo: e.target.value })} placeholder="SEC-00000" />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="04xx xxx xxx" />
            </Field>
          </div>
          <div className="form-row">
            <Field label="Licence expiry">
              <input type="date" value={form.licenceExpiry} onChange={(e) => setForm({ ...form, licenceExpiry: e.target.value })} />
            </Field>
            <Field label="First-aid expiry">
              <input type="date" value={form.firstAidExpiry} onChange={(e) => setForm({ ...form, firstAidExpiry: e.target.value })} />
            </Field>
          </div>
          <Field label="Base rate ($/hour)">
            <input type="number" min={0} step={0.5} value={form.baseRate} onChange={(e) => setForm({ ...form, baseRate: Number(e.target.value) })} />
          </Field>
          <Field label="Unavailable days">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {DAY_NAMES.map((n, d) => (
                <button
                  key={n}
                  type="button"
                  className={`tab ${form.unavailableDays.includes(d) ? 'active' : ''}`}
                  onClick={() => toggleDay(d)}
                >
                  {n}
                </button>
              ))}
            </div>
          </Field>
          <div className="form-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>Add guard</button>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
