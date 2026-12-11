import { useState } from 'react';
import { useStore, siteName } from '../store';
import { addDays, billingForWeek, fmtDate, mondayOf, money, payForWeek, todayISO } from '../data';
import { Badge, StatCard, Toast, useToast } from '../components/ui';

function invoiceBadge(status: 'draft' | 'sent' | 'paid') {
  if (status === 'paid') return <Badge tone="ok">Paid</Badge>;
  if (status === 'sent') return <Badge tone="info">Sent</Badge>;
  return <Badge tone="neutral">Draft</Badge>;
}

export default function Finance() {
  const { state, addInvoice, setInvoiceStatus } = useStore();
  const { toast, showToast } = useToast();
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = addDays(mondayOf(todayISO()), weekOffset * 7);
  const weekEnd = addDays(weekStart, 6);

  const billing = billingForWeek(state, weekStart);
  const pay = payForWeek(state, weekStart);
  const totalBilling = billing.reduce((s, b) => s + b.amount, 0);
  const totalPay = pay.reduce((s, p) => s + p.gross, 0);
  const margin = totalBilling - totalPay;

  const generateInvoices = () => {
    const existing = new Set(state.invoices.map((i) => `${i.siteId}:${i.periodStart}`));
    let created = 0;
    billing.forEach((b, idx) => {
      if (existing.has(`${b.site.id}:${weekStart}`)) return;
      addInvoice({
        number: `INV-${2044 + state.invoices.length + idx}`,
        siteId: b.site.id,
        periodStart: weekStart,
        periodEnd: weekEnd,
        hours: Math.round(b.hours * 10) / 10,
        amount: Math.round(b.amount),
        status: 'draft',
        issuedAt: todayISO(),
      });
      created += 1;
    });
    showToast(created ? `${created} draft invoice${created > 1 ? 's' : ''} generated` : 'Invoices for this week already exist');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Invoicing &amp; payroll</h1>
          <div className="sub">Week of {fmtDate(weekStart)} – {fmtDate(weekEnd)} · time data flows from the roster automatically</div>
        </div>
        <div className="actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w - 1)}>← Prev week</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(0)}>This week</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w + 1)}>Next week →</button>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Billable this week" value={money(totalBilling)} sub={`${billing.reduce((s, b) => s + b.hours, 0).toFixed(0)} hours across ${billing.length} sites`} />
        <StatCard label="Payroll this week" value={money(totalPay)} sub={`${pay.length} guards · incl. overtime`} />
        <StatCard label="Gross margin" value={money(margin)} sub={totalBilling ? `${Math.round((margin / totalBilling) * 100)}% of billings` : '—'} tone={margin > 0 ? 'ok' : 'bad'} />
        <StatCard label="Outstanding" value={money(state.invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + i.amount, 0))} sub={`${state.invoices.filter((i) => i.status !== 'paid').length} unpaid invoices`} tone="warn" />
      </div>

      <div className="grid-2 mt">
        <div className="card">
          <h3>Client billing by site</h3>
          {billing.length === 0 ? (
            <div className="empty">No billable hours this week.</div>
          ) : (
            <table>
              <thead>
                <tr><th>Site / client</th><th>Hours</th><th>Rate</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {billing.map((b) => (
                  <tr key={b.site.id}>
                    <td>
                      <strong>{b.site.name}</strong>
                      <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{b.site.client}</div>
                    </td>
                    <td>{b.hours.toFixed(1)}h</td>
                    <td>{money(b.site.chargeRate)}/h</td>
                    <td><strong>{money(b.amount)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={generateInvoices}>
            Generate invoices for this week
          </button>
        </div>

        <div className="card">
          <h3>Pay run by guard</h3>
          {pay.length === 0 ? (
            <div className="empty">No paid hours this week.</div>
          ) : (
            <table>
              <thead>
                <tr><th>Guard</th><th>Hours</th><th>Overtime</th><th>Gross pay</th></tr>
              </thead>
              <tbody>
                {pay.map((p) => (
                  <tr key={p.guard.id}>
                    <td>{p.guard.name}</td>
                    <td>{p.hours.toFixed(1)}h</td>
                    <td>{p.overtimeHours > 0 ? `${p.overtimeHours.toFixed(1)}h @ 1.5×` : '—'}</td>
                    <td><strong>{money(p.gross)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="stat-sub" style={{ marginTop: 12 }}>
            Overtime applies past 38 hours per week at time-and-a-half. Export-ready for Xero / MYOB.
          </div>
        </div>
      </div>

      <div className="card mt">
        <h3>Invoices</h3>
        <table>
          <thead>
            <tr><th>Number</th><th>Site</th><th>Period</th><th>Hours</th><th>Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {state.invoices.map((inv) => (
              <tr key={inv.id}>
                <td><strong>{inv.number}</strong></td>
                <td>{siteName(state, inv.siteId)}</td>
                <td>{fmtDate(inv.periodStart)} – {fmtDate(inv.periodEnd)}</td>
                <td>{inv.hours}h</td>
                <td>{money(inv.amount)}</td>
                <td>{invoiceBadge(inv.status)}</td>
                <td>
                  {inv.status === 'draft' && (
                    <button className="btn btn-ghost btn-sm" onClick={() => { setInvoiceStatus(inv.id, 'sent'); showToast(`${inv.number} sent to client`); }}>Send</button>
                  )}
                  {inv.status === 'sent' && (
                    <button className="btn btn-ghost btn-sm" onClick={() => { setInvoiceStatus(inv.id, 'paid'); showToast(`${inv.number} marked paid`); }}>Mark paid</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Toast message={toast} />
    </div>
  );
}
