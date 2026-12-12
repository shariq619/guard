import type { CheckCall, Guard, GuardhouseState, Incident, Invoice, PatrolScan, Shift, ShiftIssue, Site } from './types';

// ---------- date helpers ----------

export const DAY_MS = 86_400_000;

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function mondayOf(iso: string): string {
  const d = parseISODate(iso);
  const dow = d.getDay(); // 0 Sun
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diff);
  return toISODate(d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function fmtDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtHour(h: number): string {
  const hh = Math.floor(h) % 24;
  const mm = Math.round((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function money(n: number): string {
  return n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
}

// ---------- shift maths ----------

export function shiftStartMs(s: Shift): number {
  return parseISODate(s.date).getTime() + s.startHour * 3_600_000;
}

export function shiftEndMs(s: Shift): number {
  return parseISODate(s.date).getTime() + s.endHour * 3_600_000;
}

export function shiftHours(s: Shift): number {
  if (s.clockIn && s.clockOut) {
    return Math.max(0, (new Date(s.clockOut).getTime() - new Date(s.clockIn).getTime()) / 3_600_000);
  }
  return s.endHour - s.startHour;
}

export const MAX_SHIFT_HOURS = 12;
export const MIN_REST_HOURS = 10;
export const MAX_WEEK_HOURS = 60;
export const OVERTIME_AFTER = 38;

/**
 * Validate a candidate shift against the roster: overlaps, rest/fatigue
 * rules, weekly hour caps, guard availability and licence validity.
 * This mirrors the checks a rostering engine runs before a shift is saved.
 */
export function validateShift(
  candidate: Shift,
  state: GuardhouseState,
  ignoreShiftId?: string,
): ShiftIssue[] {
  const issues: ShiftIssue[] = [];
  const guard = state.guards.find((g) => g.id === candidate.guardId);
  if (!guard) return [{ kind: 'overlap', message: 'Guard not found.' }];

  const cStart = shiftStartMs(candidate);
  const cEnd = shiftEndMs(candidate);

  if (candidate.endHour - candidate.startHour > MAX_SHIFT_HOURS) {
    issues.push({
      kind: 'fatigue-rest',
      message: `Shift is ${(candidate.endHour - candidate.startHour).toFixed(1)}h — over the ${MAX_SHIFT_HOURS}h fatigue limit.`,
    });
  }

  const others = state.shifts.filter(
    (s) => s.guardId === candidate.guardId && s.id !== ignoreShiftId && s.status !== 'absent',
  );

  for (const s of others) {
    const sStart = shiftStartMs(s);
    const sEnd = shiftEndMs(s);
    if (cStart < sEnd && sStart < cEnd) {
      issues.push({
        kind: 'overlap',
        message: `Overlaps an existing shift on ${fmtDate(s.date)} ${fmtHour(s.startHour)}–${fmtHour(s.endHour)}.`,
      });
      continue;
    }
    // rest gap in either direction
    const gapAfter = (cStart - sEnd) / 3_600_000;
    const gapBefore = (sStart - cEnd) / 3_600_000;
    const gap = gapAfter >= 0 ? gapAfter : gapBefore;
    if (gap >= 0 && gap < MIN_REST_HOURS) {
      issues.push({
        kind: 'fatigue-rest',
        message: `Only ${gap.toFixed(1)}h rest next to the ${fmtDate(s.date)} shift — minimum is ${MIN_REST_HOURS}h.`,
      });
    }
  }

  const weekStart = mondayOf(candidate.date);
  const weekHours =
    others
      .filter((s) => mondayOf(s.date) === weekStart)
      .reduce((sum, s) => sum + (s.endHour - s.startHour), 0) +
    (candidate.endHour - candidate.startHour);
  if (weekHours > MAX_WEEK_HOURS) {
    issues.push({
      kind: 'fatigue-week',
      message: `Weekly total would reach ${weekHours.toFixed(1)}h — over the ${MAX_WEEK_HOURS}h fatigue cap.`,
    });
  }

  const dow = parseISODate(candidate.date).getDay();
  if (guard.unavailableDays.includes(dow)) {
    issues.push({ kind: 'unavailable', message: `${guard.name} is marked unavailable on this day.` });
  }

  if (guard.licenceExpiry < candidate.date) {
    issues.push({
      kind: 'licence',
      message: `Security licence expired ${fmtDate(guard.licenceExpiry)} — guard cannot be rostered.`,
    });
  }
  if (guard.status !== 'active') {
    issues.push({ kind: 'unavailable', message: `${guard.name} is ${guard.status.replace('-', ' ')}.` });
  }

  return issues;
}

// ---------- compliance ----------

export type ComplianceLevel = 'ok' | 'expiring' | 'expired';

export function complianceLevel(expiryISO: string, today = todayISO()): ComplianceLevel {
  if (expiryISO < today) return 'expired';
  if (expiryISO <= addDays(today, 30)) return 'expiring';
  return 'ok';
}

export function daysUntil(expiryISO: string, today = todayISO()): number {
  return Math.round((parseISODate(expiryISO).getTime() - parseISODate(today).getTime()) / DAY_MS);
}

// ---------- finance ----------

export interface GuardPay {
  guard: Guard;
  hours: number;
  overtimeHours: number;
  gross: number;
}

export function payForWeek(state: GuardhouseState, weekStart: string): GuardPay[] {
  const weekEnd = addDays(weekStart, 6);
  return state.guards
    .map((guard) => {
      const hours = state.shifts
        .filter(
          (s) =>
            s.guardId === guard.id &&
            s.date >= weekStart &&
            s.date <= weekEnd &&
            s.status !== 'absent',
        )
        .reduce((sum, s) => sum + shiftHours(s), 0);
      const overtimeHours = Math.max(0, hours - OVERTIME_AFTER);
      const standard = hours - overtimeHours;
      const gross = standard * guard.baseRate + overtimeHours * guard.baseRate * 1.5;
      return { guard, hours, overtimeHours, gross };
    })
    .filter((p) => p.hours > 0)
    .sort((a, b) => b.hours - a.hours);
}

export interface SiteBilling {
  site: Site;
  hours: number;
  amount: number;
}

export function billingForWeek(state: GuardhouseState, weekStart: string): SiteBilling[] {
  const weekEnd = addDays(weekStart, 6);
  return state.sites
    .map((site) => {
      const hours = state.shifts
        .filter(
          (s) => s.siteId === site.id && s.date >= weekStart && s.date <= weekEnd && s.status !== 'absent',
        )
        .reduce((sum, s) => sum + shiftHours(s), 0);
      return { site, hours, amount: hours * site.chargeRate };
    })
    .filter((b) => b.hours > 0)
    .sort((a, b) => b.amount - a.amount);
}

// ---------- monitoring ----------

export type AttendanceStatus = 'upcoming' | 'on-duty' | 'late' | 'no-show' | 'completed';

export const LATE_GRACE_MINUTES = 15;

/** Where a shift stands right now from the monitoring desk's point of view. */
export function attendanceStatus(s: Shift, now = Date.now()): AttendanceStatus {
  const start = shiftStartMs(s);
  const end = shiftEndMs(s);
  if (s.clockOut || now >= end) return s.clockIn ? 'completed' : now >= end ? 'no-show' : 'completed';
  if (s.clockIn) return 'on-duty';
  if (now < start) return 'upcoming';
  if (now - start <= LATE_GRACE_MINUTES * 60_000) return 'late';
  return 'no-show';
}

export interface PostShiftReport {
  shift: Shift;
  hoursWorked: number;
  clockIn?: string;
  clockOut?: string;
  patrolScans: number;
  checkpointsHit: number;
  checkpointsTotal: number;
  incidents: number;
  checkCallsAnswered: number;
  checkCallsTotal: number;
  actions: string[];
}

export function postShiftReport(state: GuardhouseState, shift: Shift): PostShiftReport {
  const site = state.sites.find((x) => x.id === shift.siteId);
  const day = shift.date;
  const scans = state.scans.filter(
    (sc) => sc.guardId === shift.guardId && sc.siteId === shift.siteId && sc.at.slice(0, 10) === day,
  );
  const calls = state.checkCalls.filter((c) => c.shiftId === shift.id);
  const answered = calls.filter((c) => c.status === 'answered').length;
  const actions: string[] = [];
  if (shift.clockIn) actions.push(`Clocked in at ${fmtDateTime(shift.clockIn)}`);
  if (shift.clockOut) actions.push(`Clocked out at ${fmtDateTime(shift.clockOut)}`);
  for (const c of calls) {
    if (c.status === 'answered') actions.push(`Check call answered ${fmtDateTime(c.respondedAt ?? c.dueAt)}`);
    if (c.status === 'missed') actions.push(`Check call missed at ${fmtDateTime(c.dueAt)} — monitoring desk called the guard`);
    if (c.status === 'escalated') actions.push(`Check call escalated at ${fmtDateTime(c.dueAt)} — supervisor notified`);
  }
  const incidents = state.incidents.filter(
    (i) => i.guardId === shift.guardId && i.siteId === shift.siteId && i.reportedAt.slice(0, 10) === day,
  ).length;
  if (incidents > 0) actions.push(`${incidents} incident report${incidents > 1 ? 's' : ''} filed during shift`);
  return {
    shift,
    hoursWorked: shiftHours(shift),
    clockIn: shift.clockIn,
    clockOut: shift.clockOut,
    patrolScans: scans.length,
    checkpointsHit: new Set(scans.map((s) => s.checkpoint)).size,
    checkpointsTotal: site?.checkpoints.length ?? 0,
    incidents,
    checkCallsAnswered: answered,
    checkCallsTotal: calls.length,
    actions,
  };
}

// ---------- seed data ----------

let seq = 0;
export function uid(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

function isoPlus(days: number): string {
  return addDays(todayISO(), days);
}

export function seedState(): GuardhouseState {
  const guards: Guard[] = [
    { id: 'g1', name: 'Marcus Webb', licenceNo: 'SEC-88412', licenceExpiry: isoPlus(210), firstAidExpiry: isoPlus(140), phone: '0412 555 018', baseRate: 32.5, status: 'active', unavailableDays: [0] },
    { id: 'g2', name: 'Priya Nair', licenceNo: 'SEC-90177', licenceExpiry: isoPlus(18), firstAidExpiry: isoPlus(96), phone: '0412 555 204', baseRate: 31.0, status: 'active', unavailableDays: [6] },
    { id: 'g3', name: 'Tom Ellery', licenceNo: 'SEC-77540', licenceExpiry: isoPlus(-6), firstAidExpiry: isoPlus(220), phone: '0412 555 331', baseRate: 30.0, status: 'active', unavailableDays: [] },
    { id: 'g4', name: 'Sarah Kline', licenceNo: 'SEC-91208', licenceExpiry: isoPlus(320), firstAidExpiry: isoPlus(25), phone: '0412 555 442', baseRate: 33.0, status: 'active', unavailableDays: [3] },
    { id: 'g5', name: 'Daniel Okafor', licenceNo: 'SEC-86331', licenceExpiry: isoPlus(150), firstAidExpiry: isoPlus(180), phone: '0412 555 517', baseRate: 32.0, status: 'active', unavailableDays: [] },
    { id: 'g6', name: 'Mia Tran', licenceNo: 'SEC-94002', licenceExpiry: isoPlus(95), firstAidExpiry: isoPlus(310), phone: '0412 555 660', baseRate: 31.5, status: 'on-leave', unavailableDays: [] },
    { id: 'g7', name: 'Jack Rowan', licenceNo: 'SEC-82914', licenceExpiry: isoPlus(260), firstAidExpiry: isoPlus(75), phone: '0412 555 729', baseRate: 30.5, status: 'active', unavailableDays: [1] },
    { id: 'g8', name: 'Elena Petrova', licenceNo: 'SEC-95561', licenceExpiry: isoPlus(12), firstAidExpiry: isoPlus(160), phone: '0412 555 804', baseRate: 34.0, status: 'active', unavailableDays: [] },
  ];

  const sites: Site[] = [
    { id: 's1', name: 'Harbour Point Tower', client: 'Harbour Point Property Group', address: '88 Quay St, Sydney NSW', chargeRate: 58, checkpoints: ['Main Lobby', 'Loading Dock', 'Car Park B2', 'Rooftop Plant', 'Fire Stair East'] },
    { id: 's2', name: 'Northgate Logistics Hub', client: 'Northgate Freight', address: '12 Distribution Ave, Wetherill Park NSW', chargeRate: 54, checkpoints: ['Gatehouse', 'Warehouse A', 'Cold Store', 'Yard Perimeter'] },
    { id: 's3', name: 'St Vincent Medical Precinct', client: 'St Vincent Health', address: '390 Victoria St, Darlinghurst NSW', chargeRate: 62, checkpoints: ['Emergency Entry', 'Main Reception', 'Ambulance Bay', 'Helipad Lift'] },
    { id: 's4', name: 'Riverside Retail Centre', client: 'Riverside Retail Trust', address: '5 Riverwalk Pl, Parramatta NSW', chargeRate: 52, checkpoints: ['Centre Court', 'Food Court', 'Cinema Level', 'Car Park Entry'] },
  ];

  const mon = mondayOf(todayISO());
  const shifts: Shift[] = [];
  const patterns: Array<[string, string, number, number, number[]]> = [
    // guardId, siteId, start, end, dayOffsets (Mon=0)
    ['g1', 's1', 6, 14, [0, 1, 2, 3, 4]],
    ['g1', 's1', 6, 14, [5]],
    ['g2', 's3', 7, 15, [0, 1, 3, 4]],
    ['g4', 's1', 14, 22, [0, 2, 4, 5]],
    ['g5', 's2', 22, 30, [0, 1, 2, 3]],
    ['g5', 's2', 6, 14, [5, 6]],
    ['g7', 's4', 9, 17, [1, 2, 4, 5, 6]],
    ['g8', 's3', 15, 23, [0, 1, 2, 5]],
    ['g2', 's4', 10, 18, [6]],
    ['g4', 's2', 22, 30, [6]],
  ];
  let n = 0;
  for (const [guardId, siteId, start, end, days] of patterns) {
    for (const d of days) {
      n += 1;
      const date = addDays(mon, d);
      const past = date < todayISO();
      const shift: Shift = {
        id: `sh${n}`,
        guardId,
        siteId,
        date,
        startHour: start,
        endHour: end,
        status: past ? 'completed' : 'confirmed',
      };
      if (past) {
        const inAt = new Date(shiftStartMs(shift) + 4 * 60_000);
        const outAt = new Date(shiftEndMs(shift) + 9 * 60_000);
        shift.clockIn = inAt.toISOString();
        shift.clockOut = outAt.toISOString();
      }
      shifts.push(shift);
    }
  }

  // Monitoring seed: today's shifts that have already started get a clock-in,
  // except the most recent one, which stays un-clocked to demo the no-show alert.
  const nowMs = Date.now();
  const startedToday = shifts
    .filter((s) => s.date === todayISO() && shiftStartMs(s) < nowMs && shiftEndMs(s) > nowMs)
    .sort((a, b) => shiftStartMs(a) - shiftStartMs(b));
  startedToday.forEach((s, i) => {
    if (i < startedToday.length - 1) {
      s.clockIn = new Date(shiftStartMs(s) + 3 * 60_000).toISOString();
    }
  });

  // Check calls every 2 hours through each of today's shifts.
  const checkCalls: CheckCall[] = [];
  let cc = 0;
  let missedSeeded = false;
  for (const s of shifts.filter((x) => x.date === todayISO())) {
    const start = shiftStartMs(s);
    const end = shiftEndMs(s);
    for (let t = start + 2 * 3_600_000; t < end; t += 2 * 3_600_000) {
      cc += 1;
      const due = new Date(t);
      let status: CheckCall['status'] = 'pending';
      let respondedAt: string | undefined;
      if (t < nowMs) {
        // The first past call is missed so the escalation flow is visible
        // whatever time of day the demo is first opened.
        if (!missedSeeded) {
          status = 'missed';
          missedSeeded = true;
        } else {
          status = 'answered';
          respondedAt = new Date(t + 2 * 60_000).toISOString();
        }
      }
      checkCalls.push({ id: `cc${cc}`, shiftId: s.id, guardId: s.guardId, dueAt: due.toISOString(), status, respondedAt });
    }
  }

  const scans: PatrolScan[] = [];
  const today = todayISO();
  const scanSeed: Array<[string, string, string, number]> = [
    ['s1', 'Main Lobby', 'g1', 6.1],
    ['s1', 'Loading Dock', 'g1', 7.4],
    ['s1', 'Car Park B2', 'g1', 8.2],
    ['s1', 'Rooftop Plant', 'g1', 9.0],
    ['s3', 'Emergency Entry', 'g2', 7.2],
    ['s3', 'Main Reception', 'g2', 8.6],
    ['s2', 'Gatehouse', 'g5', 6.3],
    ['s2', 'Warehouse A', 'g5', 7.9],
    ['s4', 'Centre Court', 'g7', 9.5],
  ];
  scanSeed.forEach(([siteId, checkpoint, guardId, hour], i) => {
    const at = new Date(parseISODate(today).getTime() + hour * 3_600_000);
    // Never seed a patrol scan from later today — it hasn't happened yet.
    if (at.getTime() <= nowMs) {
      scans.push({ id: `sc${i + 1}`, siteId, checkpoint, guardId, at: at.toISOString() });
    }
  });

  const incidents: Incident[] = [
    {
      id: 'inc1',
      title: 'Tailgating at loading dock door',
      siteId: 's1',
      guardId: 'g1',
      severity: 'medium',
      status: 'investigating',
      category: 'Access breach',
      description: 'Unbadged individual followed a courier through the loading dock roller door. Challenged at the freight lift and escorted off site. CCTV clip saved for review.',
      witnesses: 'Courier driver (SwiftFreight), dock supervisor',
      policeNotified: false,
      reportedAt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
    },
    {
      id: 'inc2',
      title: 'Aggressive visitor in emergency entry',
      siteId: 's3',
      guardId: 'g2',
      severity: 'high',
      status: 'open',
      category: 'Aggression',
      description: 'Visitor became verbally aggressive toward triage staff. De-escalated and moved to the waiting area. Clinical staff requested a static post for the remainder of the shift.',
      witnesses: 'Triage nurse on duty',
      policeNotified: false,
      reportedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    },
    {
      id: 'inc3',
      title: 'Fence line damage, yard perimeter',
      siteId: 's2',
      guardId: 'g5',
      severity: 'low',
      status: 'resolved',
      category: 'Property damage',
      description: 'Bent panel found on the northern fence line during night patrol. Photos taken, area cordoned, maintenance notified and panel re-secured.',
      witnesses: 'None',
      policeNotified: false,
      reportedAt: new Date(Date.now() - 26 * 3_600_000).toISOString(),
    },
    {
      id: 'inc4',
      title: 'Shoplifting apprehension, cinema level',
      siteId: 's4',
      guardId: 'g7',
      severity: 'medium',
      status: 'resolved',
      category: 'Theft',
      description: 'Individual detained after concealing merchandise. Goods recovered, police attended and issued a court attendance notice.',
      witnesses: 'Store manager, two staff',
      policeNotified: true,
      reportedAt: new Date(Date.now() - 50 * 3_600_000).toISOString(),
    },
  ];

  const invoices: Invoice[] = [
    { id: 'inv1', number: 'INV-2041', siteId: 's1', periodStart: addDays(mon, -7), periodEnd: addDays(mon, -1), hours: 168, amount: 168 * 58, status: 'paid', issuedAt: addDays(mon, -6) },
    { id: 'inv2', number: 'INV-2042', siteId: 's3', periodStart: addDays(mon, -7), periodEnd: addDays(mon, -1), hours: 112, amount: 112 * 62, status: 'sent', issuedAt: addDays(mon, -6) },
    { id: 'inv3', number: 'INV-2043', siteId: 's2', periodStart: addDays(mon, -7), periodEnd: addDays(mon, -1), hours: 96, amount: 96 * 54, status: 'sent', issuedAt: addDays(mon, -5) },
  ];

  return { guards, sites, shifts, scans, incidents, invoices, checkCalls, rosterPublished: false };
}
