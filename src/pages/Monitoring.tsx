import { useState } from 'react';
import { useStore, guardName, siteName } from '../store';
import {
  attendanceStatus,
  fmtDateTime,
  fmtHour,
  postShiftReport,
  shiftEndMs,
  shiftStartMs,
  todayISO,
} from '../data';
import type { Shift } from '../types';
import { Badge, Modal, StatCard, Toast, useToast } from '../components/ui';

function attendanceBadge(s: Shift) {
  switch (attendanceStatus(s)) {
    case 'on-duty': return <Badge tone="ok">On duty</Badge>;
    case 'late': return <Badge tone="warn">Late — no clock-in</Badge>;
    case 'no-show': return <Badge tone="bad">No-show</Badge>;
    case 'completed': return <Badge tone="neutral">Completed</Badge>;
    default: return <Badge tone="info">Upcoming</Badge>;
  }
}

function checkCallBadge(status: string) {
  switch (status) {
    case 'answered': return <Badge tone="ok">Answered</Badge>;
    case 'missed': return <Badge tone="bad">Missed</Badge>;
    case 'escalated': return <Badge tone="warn">Escalated</Badge>;
    default: return <Badge tone="neutral">Scheduled</Badge>;
  }
}

export default function Monitoring() {
  const { state, answerCheckCall, escalateCheckCall, clockInShift, clockOutShift } = useStore();
  const { toast, showToast } = useToast();
  const today = todayISO();
  const now = Date.now();
  const [reportShift, setReportShift] = useState<Shift | null>(null);

  const todayShifts = state.shifts
    .filter((s) => s.date === today && s.status !== 'absent')
    .sort((a, b) => a.startHour - b.startHour);

  const inProgress = todayShifts.filter((s) => attendanceStatus(s) === 'on-duty');
  const noShows = todayShifts.filter((s) => attendanceStatus(s) === 'no-show' || attendanceStatus(s) === 'late');
  const dueCalls = state.checkCalls.filter(
    (c) => c.status === 'pending' && new Date(c.dueAt).getTime() <= now + 30 * 60_000,
  );
  const missedCalls = state.checkCalls.filter((c) => c.status === 'missed' || c.status === 'escalated');
  const completedShifts = state.shifts
    .filter((s) => s.status === 'completed' || (s.clockIn && s.clockOut))
    .sort((a, b) => shiftEndMs(b) - shiftEndMs(a))
    .slice(0, 8);

  const callsFor = (shiftId: string) =>
    state.checkCalls.filter((c) => c.shiftId === shiftId).sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const report = reportShift ? postShiftReport(state, reportShift) : null;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Workforce monitoring</h1>
          <div className="sub">Live clock-in monitoring, welfare check calls and escalation — 24/7</div>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Shifts in progress" value={String(inProgress.length)} sub={`${todayShifts.length} shifts today`} tone="ok" />
        <StatCard label="Late / no-show" value={String(noShows.length)} sub={noShows.length ? 'Monitoring desk is following up' : 'Everyone clocked in'} tone={noShows.length ? 'bad' : 'ok'} />
        <StatCard label="Check calls due" value={String(dueCalls.length)} sub="Due now or within 30 minutes" tone={dueCalls.length ? 'warn' : 'ok'} />
        <StatCard label="Missed / escalated calls" value={String(missedCalls.length)} sub={missedCalls.length ? 'Escalation protocol active' : 'All welfare checks answered'} tone={missedCalls.length ? 'bad' : 'ok'} />
      </div>

      <div className="card mt">
        <h3>Live shift board</h3>
        {todayShifts.length === 0 ? (
          <div className="empty">No shifts scheduled today.</div>
        ) : (
          <table>
            <thead>
              <tr><th>Guard</th><th>Site</th><th>Shift</th><th>Attendance</th><th>Check calls</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {todayShifts.map((s) => {
                const att = attendanceStatus(s);
                const calls = callsFor(s.id);
                return (
                  <tr key={s.id}>
                    <td><strong>{guardName(state, s.guardId)}</strong></td>
                    <td>{siteName(state, s.siteId)}</td>
                    <td>{fmtHour(s.startHour)}–{fmtHour(s.endHour)}</td>
                    <td>
                      {attendanceBadge(s)}
                      {s.clockIn && <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 3 }}>In {fmtDateTime(s.clockIn)}</div>}
                      {s.clockOut && <div style={{ color: 'var(--muted)', fontSize: 12 }}>Out {fmtDateTime(s.clockOut)}</div>}
                    </td>
                    <td>
                      {calls.length === 0 ? (
                        <span style={{ color: 'var(--muted)', fontSize: 13 }}>None scheduled</span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {calls.map((c) => {
                            const due = new Date(c.dueAt).getTime() <= now;
                            return (
                              <div key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                                <span>{fmtDateTime(c.dueAt)}</span>
                                {checkCallBadge(c.status === 'pending' && due ? 'missed' : c.status)}
                                {c.status === 'pending' && due && (
                                  <>
                                    <button className="btn btn-ghost btn-sm" onClick={() => { answerCheckCall(c.id); showToast('Check call marked answered'); }}>Answered</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => { escalateCheckCall(c.id); showToast('Escalated — supervisor notified'); }}>Escalate</button>
                                  </>
                                )}
                                {c.status === 'missed' && (
                                  <>
                                    <button className="btn btn-ghost btn-sm" onClick={() => { answerCheckCall(c.id); showToast('Guard reached — check call closed'); }}>Guard reached</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => { escalateCheckCall(c.id); showToast('Escalated — supervisor notified'); }}>Escalate</button>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {!s.clockIn && att !== 'completed' && shiftStartMs(s) <= now && (
                          <button className="btn btn-ghost btn-sm" onClick={() => { clockInShift(s.id); showToast(`${guardName(state, s.guardId)} clocked in`); }}>Clock in</button>
                        )}
                        {s.clockIn && !s.clockOut && (
                          <button className="btn btn-ghost btn-sm" onClick={() => { clockOutShift(s.id); showToast(`${guardName(state, s.guardId)} clocked out`); }}>Clock out</button>
                        )}
                        {(att === 'completed' || s.clockOut) && (
                          <button className="btn btn-primary btn-sm" onClick={() => setReportShift(s)}>Post-shift report</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid-2 mt">
        <div className="card">
          <h3>Recent post-shift reports</h3>
          {completedShifts.length === 0 ? (
            <div className="empty">No completed shifts yet.</div>
          ) : (
            <table>
              <thead>
                <tr><th>Guard</th><th>Site</th><th>Ended</th><th></th></tr>
              </thead>
              <tbody>
                {completedShifts.map((s) => (
                  <tr key={s.id}>
                    <td>{guardName(state, s.guardId)}</td>
                    <td>{siteName(state, s.siteId)}</td>
                    <td>{fmtDateTime(new Date(shiftEndMs(s)).toISOString())}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => setReportShift(s)}>View report</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3>How the monitoring desk works</h3>
          <p style={{ color: 'var(--muted)', lineHeight: 1.65, margin: 0, fontSize: 14.5 }}>
            Every rostered shift is watched from clock-in to clock-out. If a guard hasn't clocked in within
            15 minutes of shift start, the desk calls them; a no-show escalates to the supervisor. Welfare
            check calls run every two hours — a missed check call triggers an immediate phone call, then
            escalation if the guard can't be reached. At the end of each shift, a post-shift report captures
            attendance, patrol evidence, check-call results and every action taken.
          </p>
          <p style={{ color: 'var(--muted)', lineHeight: 1.65, marginTop: 12, fontSize: 14.5 }}>
            Coverage runs 24/7, or out-of-hours only (5pm–9am weekdays, around the clock on weekends and
            public holidays) — so an owner-managed business only gets woken for a genuine emergency.
          </p>
        </div>
      </div>

      {report && (
        <Modal title={`Post-shift report — ${guardName(state, report.shift.guardId)}`} onClose={() => setReportShift(null)} wide>
          <table>
            <tbody>
              <tr><td style={{ color: 'var(--muted)' }}>Site</td><td>{siteName(state, report.shift.siteId)}</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Shift</td><td>{fmtHour(report.shift.startHour)}–{fmtHour(report.shift.endHour)} · {report.hoursWorked.toFixed(1)}h worked</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Clock in / out</td><td>{report.clockIn ? fmtDateTime(report.clockIn) : '—'} → {report.clockOut ? fmtDateTime(report.clockOut) : '—'}</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Patrol evidence</td><td>{report.patrolScans} scans · {report.checkpointsHit} of {report.checkpointsTotal} checkpoints hit</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Welfare check calls</td><td>{report.checkCallsAnswered} of {report.checkCallsTotal} answered</td></tr>
              <tr><td style={{ color: 'var(--muted)' }}>Incidents filed</td><td>{report.incidents}</td></tr>
            </tbody>
          </table>
          <h4 style={{ margin: '16px 0 8px', fontSize: 14 }}>Activity &amp; actions taken</h4>
          {report.actions.length === 0 ? (
            <div className="empty">No activity recorded for this shift.</div>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, fontSize: 14 }}>
              {report.actions.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          )}
          <div className="form-actions">
            <button className="btn btn-primary btn-sm" onClick={() => { setReportShift(null); showToast('Report sent to client contacts'); }}>Send report</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setReportShift(null)}>Close</button>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
