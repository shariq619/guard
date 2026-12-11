# Guardhouse

End-to-end workforce management software for security companies — rostering with fatigue and
compliance checks, patrol tours, incident reporting, a live workforce monitoring desk, and
time data that flows straight into invoicing and payroll.

Built by reverse-engineering the public product surface of Guardhouse (guardhousehq.com) using
the REA method (observe → evidence → reconstruct → verify). See
[docs/REVERSE-ENGINEERING.md](docs/REVERSE-ENGINEERING.md) for the full investigation notes,
evidence, and reconstruction map.

## What's inside

- **Landing page** — product story, feature pillars, the Workforce Monitoring Service with
  per-guard pricing tiers and coverage options, software pricing, client outcomes.
- **Overview** — guards on duty now, weekly hours, open incidents, outstanding invoices, and an
  alert feed (licence expiries, roster warnings, missed check calls, no-shows).
- **Roster** — weekly grid per guard; every shift is validated live: overlaps and expired
  licences are blocked, fatigue rules (12h max shift, 10h minimum rest, 60h weekly cap) and
  unavailable days warn. Publish the roster when ready.
- **Guards** — workforce register with licence/first-aid expiry tracking, base rates and
  unavailable days.
- **Patrols** — per-site checkpoint boards with proof-of-presence scans and completion tracking.
- **Incidents** — structured incident reports (category, severity, witnesses, police attendance)
  with an open → investigating → resolved workflow.
- **Monitoring** — the 24/7 monitoring desk: live shift board with late/no-show detection,
  welfare check calls with escalation, clock-in/out, and post-shift reports.
- **Invoicing & Payroll** — worked hours convert to per-site client invoices and guard pay runs
  (overtime at 1.5× past 38h/week), with gross margin and invoice status tracking.
- **Compliance** — daily licence checks, 30-day renewal warnings, and a workforce compliance score.

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # production build into dist/
```

Demo data is seeded relative to the current week and stored in your browser
(`localStorage`); use **Reset demo data** in the sidebar to start over.

## Tech

React 19 + TypeScript + Vite. Domain rules (roster validation, fatigue, compliance windows,
billing/payroll maths, attendance states, post-shift reports) live in `src/data.ts`, isolated
from the UI so they can move behind an API unchanged.
