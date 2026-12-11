import { useStore } from '../store';
import { complianceLevel, daysUntil, fmtDate } from '../data';
import { Badge, ProgressBar, StatCard } from '../components/ui';

function levelBadge(iso: string) {
  const lvl = complianceLevel(iso);
  const days = daysUntil(iso);
  if (lvl === 'expired') return <Badge tone="bad">Expired</Badge>;
  if (lvl === 'expiring') return <Badge tone="warn">Expires in {days}d</Badge>;
  return <Badge tone="ok">Current</Badge>;
}

export default function Compliance() {
  const { state } = useStore();

  const rows = state.guards
    .map((g) => ({
      guard: g,
      licence: complianceLevel(g.licenceExpiry),
      firstAid: complianceLevel(g.firstAidExpiry),
      worstDays: Math.min(daysUntil(g.licenceExpiry), daysUntil(g.firstAidExpiry)),
    }))
    .sort((a, b) => a.worstDays - b.worstDays);

  const expired = rows.filter((r) => r.licence === 'expired' || r.firstAid === 'expired').length;
  const expiring = rows.filter(
    (r) => (r.licence === 'expiring' || r.firstAid === 'expiring') && r.licence !== 'expired' && r.firstAid !== 'expired',
  ).length;
  const current = rows.length - expired - expiring;
  const score = rows.length ? Math.round((current / rows.length) * 100) : 100;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Compliance</h1>
          <div className="sub">Daily licence checks and renewal reminders across the workforce</div>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Compliance score" value={`${score}%`} sub={`${current} of ${rows.length} guards fully current`} tone={score >= 80 ? 'ok' : score >= 50 ? 'warn' : 'bad'} />
        <StatCard label="Expired documents" value={String(expired)} sub={expired ? 'Rostering blocked for these guards' : 'None expired'} tone={expired ? 'bad' : 'ok'} />
        <StatCard label="Expiring within 30 days" value={String(expiring)} sub="Renewal reminders active" tone={expiring ? 'warn' : 'ok'} />
        <StatCard label="Fully current" value={String(current)} sub="No action needed" tone="ok" />
      </div>

      <div className="card mt">
        <h3>Workforce compliance register</h3>
        <ProgressBar pct={score} tone={score >= 80 ? 'ok' : score >= 50 ? 'warn' : 'bad'} />
        <table style={{ marginTop: 16 }}>
          <thead>
            <tr><th>Guard</th><th>Security licence</th><th>Licence expiry</th><th>First aid expiry</th><th>Action</th></tr>
          </thead>
          <tbody>
            {rows.map(({ guard: g, licence, firstAid }) => (
              <tr key={g.id}>
                <td>
                  <strong>{g.name}</strong>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{g.phone}</div>
                </td>
                <td>{g.licenceNo}</td>
                <td>
                  {fmtDate(g.licenceExpiry)} <span style={{ marginLeft: 6 }}>{levelBadge(g.licenceExpiry)}</span>
                </td>
                <td>
                  {fmtDate(g.firstAidExpiry)} <span style={{ marginLeft: 6 }}>{levelBadge(g.firstAidExpiry)}</span>
                </td>
                <td style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                  {licence === 'expired'
                    ? 'Renew licence immediately — rostering blocked'
                    : licence === 'expiring'
                      ? 'Licence renewal reminder sent'
                      : firstAid === 'expiring' || firstAid === 'expired'
                        ? 'Book first-aid refresher'
                        : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card mt">
        <h3>How compliance enforcement works</h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.65, margin: 0, fontSize: 14.5 }}>
          Guardhouse checks every guard's licence and certifications daily. Documents expiring within 30 days
          trigger renewal reminders to the guard and their supervisor. The moment a security licence lapses,
          the rostering engine blocks new shifts for that guard — so an unlicensed guard can never be
          accidentally rostered to a client site.
        </p>
      </div>
    </div>
  );
}
