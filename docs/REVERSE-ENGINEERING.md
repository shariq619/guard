# Guardhouse — Reverse Engineering Notes

How this build was produced: REA-style investigation (observe → evidence → reconstruct → verify).
REA (github.com/morluto/rea, MIT) is a toolkit that lets an agent inspect a target, explain how a
feature works with evidence, and build a version for your project. This repository applies that
method to Guardhouse (guardhousehq.com) using only public evidence: the vendor's public website
and product pages. No vendor code, assets, or copy were reused — every line in this repo is an
original implementation of the observed behaviour.

Investigation date: 2026-12-11. Sources: guardhousehq.com homepage and the Workforce Monitoring
Service page (public marketing pages).

## What the target is

Guardhouse is end-to-end workforce management software for Australian & New Zealand security
companies, plus an optional human monitoring service layered on top. Public evidence (homepage):

- Headline positioning: "Streamline your security business" — end-to-end workforce management
  custom-built for AU/NZ security companies.
- Scale claims: 100,000 shifts published weekly, 60,000 guards on rosters, $60M in client
  invoices generated monthly.
- Five product pillars (see reconstruction map below).
- Integrations shown: Xero, MYOB (accounting).
- Support model: 24/7 support, Azure hosting with 99% uptime, free setup/training.
- Client outcome claims: 40–60% reduction in administration time; 5 hours/week saved on
  licence/First Aid/RSA checking (Sun Security case study).

## Reconstruction map

| Observed feature (evidence) | How it works (inferred mechanics) | Rebuilt here |
|---|---|---|
| Smart rostering with "visibility of availability, overtime, fatigue management, financials, compliance and conflicting shifts" | A weekly roster grid; each assignment is validated against overlap, rest/fatigue rules, weekly hour caps, guard availability and licence validity before saving; roster is then published to guards | `src/pages/Roster.tsx` + `validateShift()` in `src/data.ts` — overlap & expired licence block the save; >12h shifts, <10h rest, >60h weeks and unavailable days warn |
| Error-free invoicing & payroll from "one data entry point for time & attendance" | Clocked shift hours feed two calculations: client billing (hours × site charge rate) and guard pay (base rate, overtime past a weekly threshold); invoices tracked draft → sent → paid | `src/pages/Finance.tsx` + `billingForWeek()` / `payForWeek()` — overtime at 1.5× past 38h/week; one-click invoice generation per site |
| Mobile patrol app & guard tour system | Sites have checkpoints; guards scan them during a shift; completion is tracked per site per day with an auditable scan history | `src/pages/Patrols.tsx` — per-site checkpoint boards, scan simulation, completion %, scan audit table |
| Incident reporting with custom form building | Structured reports (category, severity, description, witnesses, police attendance) enter a triage queue with an open → investigating → resolved workflow | `src/pages/Incidents.tsx` — report form, severity grading, status workflow, detail view |
| Compliance: "daily automated Security licence checks and renewal reminders" | Licence/certification expiry register; expiries within a window trigger reminders; a lapsed licence prevents rostering | `src/pages/Compliance.tsx` + `complianceLevel()` — 30-day warning window, expired = rostering blocked in `validateShift()` |
| Operations visibility | A dashboard aggregating today's shifts, alerts (compliance, roster warnings, incidents) and weekly hours | `src/pages/Overview.tsx` |

## Workforce Monitoring Service (second evidence source)

The monitoring page describes a human-staffed service on top of the software:

- **Clock-in/clock-out monitoring** — staff start/finish verified, optional forced clock-out.
- **Missed check calls** — guards answer in-app welfare checks; a miss triggers an immediate
  phone call, then escalation if unreachable.
- **Dedicated helpline** — guards/customers call in; operators follow the client's SOPs.
- **Message relay (dispatch)** — ARC/CCTV monitoring centre calls relayed to nominated contacts.
- **Post-shift reports** — end-of-shift report with activity, contacts, welfare results, actions.
- **Pricing (public)**: per guard per month — 1–50 guards $40, 51–100 $39, 100+ $38, plus VAT,
  based on average monthly deployment (a 3-guard rotation post counts as one guard).
- **Coverage**: 24/7 365-day, or out-of-hours (5pm–9am Mon–Fri, 24h weekends + public holidays).
- **Trial**: free for 30 days. **Audit angle**: check-call documentation supports NSI/ACS
  accreditation and British Standards.

Rebuilt here as the Monitoring module (`src/pages/Monitoring.tsx`):

- Live shift board with attendance states derived from clock-in data: on duty, late (inside a
  15-minute grace), no-show, upcoming, completed (`attendanceStatus()`).
- Welfare check calls every 2 hours per shift; due calls can be marked answered or escalated;
  missed calls surface on the Overview alert feed.
- Clock-in / clock-out actions from the board.
- Post-shift report generation (`postShiftReport()`): hours worked, patrol evidence,
  check-call results, incidents, and an actions log — matching the report contents the
  vendor describes.
- The landing page carries the monitoring service section with the public pricing tiers and
  coverage options, rewritten in original copy.

## Architecture of this build

- React 19 + TypeScript + Vite, no backend: state lives in a typed store
  (`src/store.tsx`) persisted to `localStorage`, seeded with a realistic demo operation
  (8 guards, 4 sites, a full week of shifts relative to today, patrol scans, incidents,
  invoices, check calls).
- Domain logic is isolated in `src/data.ts` (validation, fatigue rules, compliance windows,
  billing/payroll maths, attendance states, report assembly) so it can move behind an API
  unchanged.
- Pages: Landing, Overview, Roster, Guards, Patrols, Incidents, Monitoring, Finance, Compliance.

## Limitations / unknowns

- The real product is a multi-tenant SaaS with a native mobile app (guard-facing clock-in,
  NFC/QR scanning, push check calls), real-time sync, accounting integrations (Xero/MYOB),
  and a staffed monitoring desk. This build reproduces the observable workflows and rules in
  a single-browser demo; persistence is local, scanning is simulated, and notifications are
  in-app only.
- Exact fatigue thresholds, overtime rules and award interpretations in the real product are
  configuration-dependent; the values here (12h max shift, 10h min rest, 60h weekly cap,
  overtime past 38h at 1.5×) are reasonable industry defaults, clearly isolated as constants.
- Vendor internals (database schema, APIs, mobile app behaviour beyond marketing claims) are
  not observable from public pages and were not guessed at.
