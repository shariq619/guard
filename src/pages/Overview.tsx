import { useMemo } from 'react';
import { useStore, guardName, siteName } from '../store';
import {
  addDays,
  attendanceStatus,
  complianceLevel,
  daysUntil,
  fmtDate,
  fmtHour,
  mondayOf,
  money,
  shiftEndMs,
  shiftHours,
  shiftStartMs,
  todayISO,
  validateShift,
} from '../data';
import { StatCard, Badge, ProgressBar } from '../components/ui';

export default function Overview({ go }: { go: (page: string) => void }) {
  const { state } = useStore();
  const today = todayISO();
  const weekStart = mondayOf(today);
  const now = Date.now();

  const todayShifts = state.shifts
    .filter((s) => s.date === today && s.status !== 'absent')
    .sort((a, b) => a.startHour - b.startHour);
  const onDuty = todayShifts.filter((s) => shiftStartMs(s) <= now && shiftEndMs(s) > now);
  const openIncidents = state.incidents.filter((i) => i.status !== 'resolved');
  const weekHours = state.shifts
    .filter((s) => s.date >= weekStart && s.date <= addDays(weekStart, 6) && s.status !== 'absent')
    .reduce((sum, s) => sum + shiftHours(s), 0);
  const unpaidInvoices = state.invoices.filter((i) => i.status !== 'paid');
  const outstanding = unpaidInvoices.reduce((sum, i) => sum + i.amount, 0);

  const alerts = useMemo(() => {
    const list: Array<{ tone: 'bad' | 'warn' | 'info'; title: string; sub: string; page: string }> = [];
    for (const g of state.guards) {
      const lvl = complianceLevel(g.licenceExpiry);
      if (lvl === 'expired') {
        list.push({
          tone: 'bad',
          title: `${g.name}'s security licence has expired`,
          sub: `Expired ${fmtDate(g.licenceExpiry)} (${g.licenceNo}). Rostering is blocked until renewed.`,
          page: 'compliance',
        });
      } else if (lvl === 'expiring') {
        list.push({
          tone: 'warn',
          title: `${g.name}'s licence expires in ${daysUntil(g.licenceExpiry)} days`,
          sub: `${g.licenceNo} · expires ${fmtDate(g.licenceExpiry)}. Renewal reminder sent.`,
          page: 'compliance',
        });
      }
      if (complianceLevel(g.firstAidExpiry) === 'expiring') {
        list.push({
          tone: 'warn',
          title: `${g.name}'s first-aid certificate expires in ${daysUntil(g.firstAidExpiry)} days`,
          sub: `Expires ${fmtDate(g.firstAidExpiry)}. Book a refresher course.`,
          page: 'compliance',
        });
      }
    }
    for (const s of state.shifts.filter((x) => x.date >= today && x.status !== 'absent')) {
      const issues = validateShift(s, state, s.id).filter((i) => i.kind !== 'licence');
      if (issues.length > 0) {
        list.push({
          tone: 'warn',
          title: `Roster warning: ${guardName(state, s.guardId)} · ${fmtDate(s.date)}`,
          sub: issues[0].message,
          page: 'roster',
        });
      }
    }
    for (const i of openIncidents) {
      list.push({
        tone: i.severity === 'high' || i.severity === 'critical' ? 'bad' : 'info',
        title: `Incident ${i.status}: ${i.title}`,
        sub: `${siteName(state, i.siteId)} · reported by ${guardName(state, i.guardId)} · ${i.severity} severity`,
        page: 'incidents',
      });
    }
    for (const c of state.checkCalls.filter((x) => x.status === 'missed' || x.status === 'escalated')) {
      list.push({
        tone: 'bad',
        title: `Welfare check call ${c.status}: ${guardName(state, c.guardId)}`,
        sub: `Due ${new Date(c.dueAt).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })} — monitoring desk ${c.status === 'escalated' ? 'has escalated to the supervisor' : 'is calling the guard now'}.`,
        page: 'monitoring',
      });
    }
    for (const s of state.shifts.filter((x) => x.date === today && x.status !== 'absent')) {
      const att = attendanceStatus(s);
      if (att === 'no-show' || att === 'late') {
        list.push({
          tone: 'bad',
          title: `${att === 'no-show' ? 'No-show' : 'Late clock-in'}: ${guardName(state, s.guardId)}`,
          sub: `${siteName(state, s.siteId)} · shift started ${fmtHour(s.startHour)} with no clock-in recorded.`,
          page: 'monitoring',
        });
      }
    }
    return list.slice(0, 8);
  }, [state, today, openIncidents]);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const hoursPerDay = weekDays.map((d) =>
    state.shifts
      .filter((s) => s.date === d && s.status !== 'absent')
      .reduce((sum, s) => sum + shiftHours(s), 0),
  );
  const maxHours = Math.max(1, ...hoursPerDay);

  const todayCheckpoints = state.sites.reduce((sum, s) => sum + s.checkpoints.length, 0);
  const todayScans = state.scans.filter((sc) => sc.at.slice(0, 10) === today);
  const scannedKeys = new Set(todayScans.map((sc) => `${sc.siteId}:${sc.checkpoint}`));
  const patrolPct = todayCheckpoints ? Math.round((scannedKeys.size / todayCheckpoints) * 100) : 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Operations overview</h1>
          <div className="sub">{fmtDate(today)} · week of {fmtDate(weekStart)}</div>
        </div>
        <div className="actions">
          <button className="btn btn-ghost" onClick={() => go('roster')}>View roster</button>
          <button className="btn btn-primary" onClick={() => go('incidents')}>Report incident</button>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Guards on duty now" value={String(onDuty.length)} sub={`${todayShifts.length} shifts scheduled today`} tone={onDuty.length ? 'ok' : undefined} />
        <StatCard label="Hours rostered this week" value={`${Math.round(weekHours)}h`} sub="Across all sites" />
        <StatCard label="Open incidents" value={String(openIncidents.length)} sub={openIncidents.length ? 'Needs triage' : 'All clear'} tone={openIncidents.length ? 'warn' : 'ok'} />
        <StatCard label="Outstanding invoices" value={money(outstanding)} sub={`${unpaidInvoices.length} unpaid`} tone={outstanding ? 'warn' : 'ok'} />
      </div>

      <div className="grid-2 mt">
        <div className="card">
          <h3>Today's shifts</h3>
          {todayShifts.length === 0 ? (
            <div className="empty">No shifts scheduled today.</div>
          ) : (
            <table>
              <thead>
                <tr><th>Guard</th><th>Site</th><th>Time</th><th>Status</th></tr>
              </thead>
              <tbody>
                {todayShifts.map((s) => {
                  const live = shiftStartMs(s) <= now && shiftEndMs(s) > now;
                  const done = shiftEndMs(s) <= now;
                  return (
                    <tr key={s.id}>
                      <td>{guardName(state, s.guardId)}</td>
                      <td>{siteName(state, s.siteId)}</td>
                      <td>{fmtHour(s.startHour)}–{fmtHour(s.endHour)}</td>
                      <td>
                        {live ? <Badge tone="ok">On duty</Badge> : done ? <Badge tone="neutral">Finished</Badge> : <Badge tone="info">Upcoming</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div className="mt">
            <h3>Patrol completion today</h3>
            <ProgressBar pct={patrolPct} tone={patrolPct >= 80 ? 'ok' : patrolPct >= 40 ? 'warn' : 'bad'} />
            <div className="stat-sub" style={{ marginTop: 8 }}>
              {scannedKeys.size} of {todayCheckpoints} checkpoints scanned ({patrolPct}%)
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Alerts &amp; actions</h3>
          {alerts.length === 0 ? (
            <div className="empty">No alerts. The operation is running clean.</div>
          ) : (
            alerts.map((a, i) => (
              <div className="alert-row" key={i} onClick={() => go(a.page)} style={{ cursor: 'pointer' }}>
                <div className={`alert-dot dot-${a.tone}`} />
                <div>
                  <div className="a-title">{a.title}</div>
                  <div className="a-sub">{a.sub}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card mt">
        <h3>Hours per day this week</h3>
        {weekDays.map((d, i) => (
          <div className="bar-row" key={d}>
            <span style={{ color: d === today ? 'var(--amber-2)' : 'var(--muted)', fontWeight: d === today ? 800 : 500 }}>
              {fmtDate(d).split(' ')[0]}
            </span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(hoursPerDay[i] / maxHours) * 100}%` }} />
            </div>
            <span>{Math.round(hoursPerDay[i])}h</span>
          </div>
        ))}
      </div>
    </div>
  );
}
