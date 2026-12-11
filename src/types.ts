export interface Guard {
  id: string;
  name: string;
  licenceNo: string;
  licenceExpiry: string; // ISO date
  firstAidExpiry: string; // ISO date
  phone: string;
  baseRate: number; // $ per hour
  status: 'active' | 'on-leave' | 'suspended';
  unavailableDays: number[]; // 0=Sun .. 6=Sat
}

export interface Site {
  id: string;
  name: string;
  client: string;
  address: string;
  chargeRate: number; // $ per hour billed to client
  checkpoints: string[];
}

export interface Shift {
  id: string;
  guardId: string;
  siteId: string;
  date: string; // ISO date (start day)
  startHour: number; // 0-23.5
  endHour: number; // may exceed 24 for overnight (e.g. 30 = 06:00 next day)
  status: 'scheduled' | 'confirmed' | 'completed' | 'absent';
  clockIn?: string; // ISO datetime
  clockOut?: string; // ISO datetime
}

export interface PatrolScan {
  id: string;
  siteId: string;
  checkpoint: string;
  guardId: string;
  at: string; // ISO datetime
  note?: string;
}

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'investigating' | 'resolved';

export interface Incident {
  id: string;
  title: string;
  siteId: string;
  guardId: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  category: string;
  description: string;
  witnesses: string;
  policeNotified: boolean;
  reportedAt: string; // ISO datetime
}

export interface Invoice {
  id: string;
  number: string;
  siteId: string;
  periodStart: string;
  periodEnd: string;
  hours: number;
  amount: number;
  status: 'draft' | 'sent' | 'paid';
  issuedAt: string;
}

export type CheckCallStatus = 'pending' | 'answered' | 'missed' | 'escalated';

export interface CheckCall {
  id: string;
  shiftId: string;
  guardId: string;
  dueAt: string; // ISO datetime
  status: CheckCallStatus;
  respondedAt?: string; // ISO datetime
  note?: string;
}

export interface GuardhouseState {
  guards: Guard[];
  sites: Site[];
  shifts: Shift[];
  scans: PatrolScan[];
  incidents: Incident[];
  invoices: Invoice[];
  checkCalls: CheckCall[];
  rosterPublished: boolean;
}

export interface ShiftIssue {
  kind: 'overlap' | 'fatigue-rest' | 'fatigue-week' | 'unavailable' | 'licence';
  message: string;
}
