import { useMemo, useState } from 'react';
import { useStore, siteName } from '../store';
import {
  addDays,
  fmtDate,
  fmtHour,
  mondayOf,
  shiftHours,
  todayISO,
  validateShift,
} from '../data';
import type { Shift } from '../types';
import { Modal, Field, Toast, useToast, Badge } from '../components/ui';

const HOURS = Array.from({ length: 48 }, (_, i) => i * 0.5);

interface Draft {
  id?: string;
  guardId: string;
  siteId: string;
  date: string;
  startHour: number;
  endHour: number;
}

export default function Roster() {
  const { state, addShift, updateShift, deleteShift, publishRoster } = useStore();
  const { toast, showToast } = useToast();
  const today = todayISO();
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = addDays(mondayOf(today), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const [draft, setDraft] = useState<Draft | null>(null);

  const issues = useMemo(() => {
    if (!draft) return [];
    const candidate: Shift = {
      id: draft.id ?? 'candidate',
      guardId: draft.guardId,
      siteId: draft.siteId,
      date: draft.date,
      startHour: draft.startHour,
      endHour: draft.endHour,
      status: 'scheduled',
    };
    return validateShift(candidate, state, draft.id);
  }, [draft, state]);

  const blocking = issues.some((i) => i.kind === 'overlap' || i.kind === 'licence');

  const weekHoursFor = (guardId: string) =>
    state.shifts
      .filter((s) => s.guardId === guardId && days.includes(s.date) && s.status !== 'absent')
      .reduce((sum, s) => sum + (s.endHour - s.startHour), 0);

  const openAdd = (guardId: string, date: string) =>
    setDraft({ guardId, siteId: state.sites[0]?.id ?? '', date, startHour: 6, endHour: 14 });

  const openEdit = (s: Shift) =>
    setDraft({ id: s.id, guardId: s.guardId, siteId: s.siteId, date: s.date, startHour: s.startHour, endHour: s.endHour });

  const save = () => {
    if (!draft || blocking) return;
    if (draft.id) {
      updateShift(draft.id, { guardId: draft.guardId, siteId: draft.siteId, date: draft.date, startHour: draft.startHour, endHour: draft.endHour });
      showToast('Shift updated');
    } else {
      addShift({ guardId: draft.guardId, siteId: draft.siteId, date: draft.date, startHour: draft.startHour, endHour: draft.endHour, status: 'scheduled' });
      showToast('Shift added to roster');
    }
    setDraft(null);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Roster</h1>
          <div className="sub">
            Week of {fmtDate(weekStart)} · {state.rosterPublished ? 'Published to guards' : 'Draft — not yet published'}
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w - 1)}>← Prev week</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(0)}>This week</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w + 1)}>Next week →</button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              publishRoster();
              showToast('Roster published — guards notified');
            }}
          >
            Publish roster
          </button>
        </div>
      </div>

      <div className="card roster-wrap">
        <div className="roster-grid">
          <div className="roster-cell roster-head">Guard</div>
          {days.map((d) => (
            <div key={d} className={`roster-cell roster-head ${d === today ? 'today' : ''}`}>
              {fmtDate(d)}
              {d === today && <div className="dow">Today</div>}
            </div>
          ))}
          {state.guards.map((g) => (
            <>
              <div className="roster-cell roster-guard" key={`g-${g.id}`}>
                {g.name}
                <span className="hours">{weekHoursFor(g.id).toFixed(0)}h this week{g.status !== 'active' ? ` · ${g.status.replace('-', ' ')}` : ''}</span>
              </div>
              {days.map((d) => {
                const cellShifts = state.shifts.filter((s) => s.guardId === g.id && s.date === d);
                return (
                  <div className="roster-cell" key={`${g.id}-${d}`}>
                    {cellShifts.map((s) => {
                      const sIssues = validateShift(s, state, s.id);
                      return (
                        <div
                          key={s.id}
                          className={`shift-chip ${s.status === 'completed' ? 'completed' : ''} ${sIssues.length ? 'issue' : ''}`}
                          onClick={() => openEdit(s)}
                          title={sIssues.map((i) => i.message).join('\n')}
                        >
                          <span className="site">{siteName(state, s.siteId)}</span>
                          {fmtHour(s.startHour)}–{fmtHour(s.endHour)} · {shiftHours(s).toFixed(1)}h
                          {sIssues.length > 0 && <> ⚠</>}
                        </div>
                      );
                    })}
                    <button className="add-shift-btn" onClick={() => openAdd(g.id, d)}>+ Add</button>
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>

      <div className="card mt">
        <h3>Fatigue &amp; compliance rules enforced on this roster</h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.65, margin: 0, fontSize: 14.5 }}>
          Every shift is checked as you save it: overlapping shifts and expired licences are blocked outright.
          Shifts longer than 12 hours, rest breaks under 10 hours, weeks over 60 hours, and shifts on a guard's
          unavailable days raise warnings. Click any shift to edit it; ⚠ marks a shift with an active warning.
        </p>
      </div>

      {draft && (
        <Modal title={draft.id ? 'Edit shift' : 'Add shift'} onClose={() => setDraft(null)}>
          <div className="form-row">
            <Field label="Guard">
              <select value={draft.guardId} onChange={(e) => setDraft({ ...draft, guardId: e.target.value })}>
                {state.guards.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Site">
              <select value={draft.siteId} onChange={(e) => setDraft({ ...draft, siteId: e.target.value })}>
                {state.sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Date">
            <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
          </Field>
          <div className="form-row">
            <Field label="Start">
              <select value={draft.startHour} onChange={(e) => setDraft({ ...draft, startHour: Number(e.target.value) })}>
                {HOURS.filter((h) => h < 24).map((h) => (
                  <option key={h} value={h}>{fmtHour(h)}</option>
                ))}
              </select>
            </Field>
            <Field label="Finish">
              <select value={draft.endHour} onChange={(e) => setDraft({ ...draft, endHour: Number(e.target.value) })}>
                {HOURS.filter((h) => h > draft.startHour).map((h) => (
                  <option key={h} value={h}>{fmtHour(h)}{h >= 24 ? ' (+1 day)' : ''}</option>
                ))}
              </select>
            </Field>
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>
            Duration: <strong style={{ color: 'var(--ink)' }}>{(draft.endHour - draft.startHour).toFixed(1)} hours</strong>
          </div>
          {issues.length > 0 && (
            <div className="issue-list">
              <div className="issue-title">{blocking ? 'This shift cannot be saved:' : 'Warnings for this shift:'}</div>
              <ul>
                {issues.map((i, idx) => (
                  <li key={idx}>{i.message}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="form-actions">
            {draft.id && (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  deleteShift(draft.id!);
                  setDraft(null);
                  showToast('Shift deleted');
                }}
              >
                Delete shift
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" disabled={blocking} style={blocking ? { opacity: 0.45 } : undefined} onClick={save}>
              {blocking ? 'Blocked — fix issues' : 'Save shift'}
            </button>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
      <div style={{ display: 'none' }}><Badge tone="neutral">.</Badge></div>
    </div>
  );
}
