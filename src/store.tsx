import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { GuardhouseState, Incident, Invoice, PatrolScan, Shift, Guard } from './types';
import { seedState, uid } from './data';

const STORAGE_KEY = 'guardhouse-state-v1';

interface Store {
  state: GuardhouseState;
  addShift: (s: Omit<Shift, 'id'>) => void;
  updateShift: (id: string, patch: Partial<Shift>) => void;
  deleteShift: (id: string) => void;
  addGuard: (g: Omit<Guard, 'id'>) => void;
  addScan: (siteId: string, checkpoint: string, guardId: string, note?: string) => void;
  addIncident: (i: Omit<Incident, 'id' | 'reportedAt' | 'status'>) => void;
  setIncidentStatus: (id: string, status: Incident['status']) => void;
  addInvoice: (inv: Omit<Invoice, 'id'>) => void;
  setInvoiceStatus: (id: string, status: Invoice['status']) => void;
  answerCheckCall: (id: string) => void;
  escalateCheckCall: (id: string) => void;
  clockInShift: (id: string) => void;
  clockOutShift: (id: string) => void;
  publishRoster: () => void;
  resetDemo: () => void;
}

const StoreContext = createContext<Store | null>(null);

function load(): GuardhouseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuardhouseState;
      if (!parsed.checkCalls) parsed.checkCalls = [];
      return parsed;
    }
  } catch {
    // fall through to seed
  }
  return seedState();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GuardhouseState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage unavailable; app still works in-memory
    }
  }, [state]);

  const store = useMemo<Store>(
    () => ({
      state,
      addShift: (s) =>
        setState((st) => ({ ...st, shifts: [...st.shifts, { ...s, id: uid('sh') }] })),
      updateShift: (id, patch) =>
        setState((st) => ({
          ...st,
          shifts: st.shifts.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        })),
      deleteShift: (id) =>
        setState((st) => ({ ...st, shifts: st.shifts.filter((s) => s.id !== id) })),
      addGuard: (g) =>
        setState((st) => ({ ...st, guards: [...st.guards, { ...g, id: uid('g') }] })),
      addScan: (siteId, checkpoint, guardId, note) =>
        setState((st) => {
          const scan: PatrolScan = {
            id: uid('sc'),
            siteId,
            checkpoint,
            guardId,
            at: new Date().toISOString(),
            note,
          };
          return { ...st, scans: [...st.scans, scan] };
        }),
      addIncident: (i) =>
        setState((st) => ({
          ...st,
          incidents: [
            {
              ...i,
              id: uid('inc'),
              status: 'open',
              reportedAt: new Date().toISOString(),
            },
            ...st.incidents,
          ],
        })),
      setIncidentStatus: (id, status) =>
        setState((st) => ({
          ...st,
          incidents: st.incidents.map((i) => (i.id === id ? { ...i, status } : i)),
        })),
      addInvoice: (inv) =>
        setState((st) => ({ ...st, invoices: [{ ...inv, id: uid('inv') }, ...st.invoices] })),
      setInvoiceStatus: (id, status) =>
        setState((st) => ({
          ...st,
          invoices: st.invoices.map((i) => (i.id === id ? { ...i, status } : i)),
        })),
      answerCheckCall: (id) =>
        setState((st) => ({
          ...st,
          checkCalls: st.checkCalls.map((c) =>
            c.id === id ? { ...c, status: 'answered', respondedAt: new Date().toISOString() } : c,
          ),
        })),
      escalateCheckCall: (id) =>
        setState((st) => ({
          ...st,
          checkCalls: st.checkCalls.map((c) =>
            c.id === id ? { ...c, status: 'escalated', note: 'Escalated to supervisor' } : c,
          ),
        })),
      clockInShift: (id) =>
        setState((st) => ({
          ...st,
          shifts: st.shifts.map((s) =>
            s.id === id ? { ...s, clockIn: new Date().toISOString(), status: 'confirmed' } : s,
          ),
        })),
      clockOutShift: (id) =>
        setState((st) => ({
          ...st,
          shifts: st.shifts.map((s) =>
            s.id === id ? { ...s, clockOut: new Date().toISOString(), status: 'completed' } : s,
          ),
        })),
      publishRoster: () => setState((st) => ({ ...st, rosterPublished: true })),
      resetDemo: () => setState(seedState()),
    }),
    [state],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function guardName(state: GuardhouseState, id: string): string {
  return state.guards.find((g) => g.id === id)?.name ?? 'Unknown guard';
}

export function siteName(state: GuardhouseState, id: string): string {
  return state.sites.find((s) => s.id === id)?.name ?? 'Unknown site';
}
