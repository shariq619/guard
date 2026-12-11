import { ShieldLogo } from '../components/ui';

export default function Landing({ onLaunch }: { onLaunch: () => void }) {
  return (
    <div className="landing">
      <header className="topnav">
        <div className="brand">
          <ShieldLogo />
          Guard<span>house</span>
        </div>
        <nav>
          <a className="hide-mobile" href="#features">Features</a>
          <a className="hide-mobile" href="#monitoring">Monitoring</a>
          <a className="hide-mobile" href="#workflow">How it works</a>
          <a className="hide-mobile" href="#pricing">Pricing</a>
          <a className="hide-mobile" href="#stories">Clients</a>
          <button className="btn btn-primary btn-sm" onClick={onLaunch}>Open the app</button>
        </nav>
      </header>

      <section className="hero">
        <h1>Run your whole security business from <em>one command centre</em></h1>
        <p className="lead">
          Guardhouse is end-to-end workforce management built for security companies:
          rostering with fatigue and compliance checks, patrol tours, incident reporting,
          and time data that flows straight into invoicing and payroll.
        </p>
        <div className="hero-cta">
          <button className="btn btn-primary" onClick={onLaunch}>Launch live demo</button>
          <a className="btn btn-ghost" href="#features">Explore features</a>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="num">100,000+</div>
            <div className="lbl">Shifts published every week</div>
          </div>
          <div className="hero-stat">
            <div className="num">60,000</div>
            <div className="lbl">Guards managed on rosters</div>
          </div>
          <div className="hero-stat">
            <div className="num">$60M</div>
            <div className="lbl">Client invoices generated monthly</div>
          </div>
          <div className="hero-stat">
            <div className="num">40–60%</div>
            <div className="lbl">Less time spent on admin</div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <h2>Everything a security operation runs on</h2>
        <p className="section-sub">
          Five connected modules share one data entry point, so a shift worked is a shift
          billed and a shift paid — no re-keying, no spreadsheet drift.
        </p>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="icon">🗓️</div>
            <h3>Smart rostering</h3>
            <p>Build weekly rosters with live visibility of availability, overtime, fatigue, financials and clashes — then publish to every guard in one tap.</p>
            <ul>
              <li>Automatic overlap and conflict detection</li>
              <li>Fatigue rules: max shift length, minimum rest, weekly caps</li>
              <li>Licence-validity checks before a shift is saved</li>
              <li>One-click roster publishing</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="icon">🧭</div>
            <h3>Patrols &amp; guard tours</h3>
            <p>Checkpoint tours prove your team was where the contract says they should be, when they should be there.</p>
            <ul>
              <li>QR/NFC checkpoint scanning per site</li>
              <li>Live tour completion tracking</li>
              <li>Missed-checkpoint alerts for supervisors</li>
              <li>Auditable patrol history per client</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="icon">🚨</div>
            <h3>Incident reporting</h3>
            <p>Guards file structured incident reports from site — severity, category, witnesses, police attendance — and managers triage them in one queue.</p>
            <ul>
              <li>Custom report fields per incident type</li>
              <li>Severity grading and status workflow</li>
              <li>Client-ready incident summaries</li>
              <li>Full audit trail from report to resolution</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="icon">🪪</div>
            <h3>Compliance that watches itself</h3>
            <p>Daily licence checks and renewal reminders keep every guard's compliance profile current — before a client audit finds the gap.</p>
            <ul>
              <li>Security licence expiry tracking</li>
              <li>First-aid and certification reminders</li>
              <li>Expired-licence rostering blocks</li>
              <li>Compliance score across the workforce</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="icon">🧾</div>
            <h3>Invoicing &amp; payroll</h3>
            <p>Clocked time flows into client invoices and guard pay runs automatically, with overtime calculated for you.</p>
            <ul>
              <li>Per-site charge rates and weekly invoices</li>
              <li>Overtime at time-and-a-half past 38 hours</li>
              <li>Invoice status tracking: draft, sent, paid</li>
              <li>Exports for Xero and MYOB</li>
            </ul>
          </div>
          <div className="feature-card">
            <div className="icon">📊</div>
            <h3>Operations dashboard</h3>
            <p>One screen for the whole operation: guards on duty, open incidents, patrol completion and compliance alerts, updated as the day unfolds.</p>
            <ul>
              <li>Live shift and attendance overview</li>
              <li>Weekly hours and cost reporting</li>
              <li>Alerts ranked by urgency</li>
              <li>Works for 5 guards or 5,000</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" id="workflow">
        <h2>From roster to revenue in four steps</h2>
        <p className="section-sub">The same record carries a shift from planning to payment.</p>
        <div className="workflow">
          <div className="step-card">
            <div className="step-num">STEP 1</div>
            <h3>Roster the week</h3>
            <p>Assign guards to sites. Guardhouse checks clashes, rest breaks, weekly caps and licence validity as you go.</p>
          </div>
          <div className="step-card">
            <div className="step-num">STEP 2</div>
            <h3>Guards clock in &amp; patrol</h3>
            <p>Attendance and checkpoint scans land in the system in real time, with incidents reported from site.</p>
          </div>
          <div className="step-card">
            <div className="step-num">STEP 3</div>
            <h3>Invoice the client</h3>
            <p>Worked hours convert to a per-site invoice at the contracted charge rate. Send it, track it, get paid.</p>
          </div>
          <div className="step-card">
            <div className="step-num">STEP 4</div>
            <h3>Pay the team</h3>
            <p>The same hours produce the pay run — standard time, overtime and gross pay per guard, ready to export.</p>
          </div>
        </div>
      </section>

      <section className="section" id="monitoring">
        <h2>Workforce Monitoring Service</h2>
        <p className="section-sub">
          Software is only half the job. Our monitoring desk watches your roster around the clock —
          so your staff are supported and your business is protected, even when you're off the clock.
          Try it free for 30 days.
        </p>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="icon">⏱️</div>
            <h3>Clock-in / clock-out monitoring</h3>
            <p>Every shift start and finish is verified. Late clock-ins are chased immediately, and forced clock-out protocols keep timesheets accurate.</p>
          </div>
          <div className="feature-card">
            <div className="icon">📞</div>
            <h3>Missed check calls</h3>
            <p>If a guard doesn't answer their in-app welfare check, we call them straight away — and escalate to your supervisor if they still can't be reached.</p>
          </div>
          <div className="feature-card">
            <div className="icon">🎧</div>
            <h3>Dedicated helpline</h3>
            <p>Your guards and clients can reach our team any time. We work from your SOPs to give guidance — without making executive decisions for you.</p>
          </div>
          <div className="feature-card">
            <div className="icon">📡</div>
            <h3>Message relay &amp; dispatch</h3>
            <p>Calls from your alarm receiving centre or CCTV monitoring partner are received by us and relayed to your nominated contacts without delay.</p>
          </div>
          <div className="feature-card">
            <div className="icon">📋</div>
            <h3>Post-shift reports</h3>
            <p>At the end of every shift you receive a detailed report: attendance, patrol evidence, welfare check results, and every action taken on your account.</p>
          </div>
          <div className="feature-card">
            <div className="icon">🌙</div>
            <h3>Sleep through the night</h3>
            <p>Running an owner-managed business means your phone can ring at any hour. We are the first line of defence — your phone only rings if it's truly an emergency.</p>
          </div>
        </div>

        <div className="grid-2 mt">
          <div className="card">
            <h3>Monitoring pricing</h3>
            <table>
              <thead>
                <tr><th>Deployment size</th><th>Per guard / month</th></tr>
              </thead>
              <tbody>
                <tr><td>1 – 50 guards</td><td><strong>$40</strong></td></tr>
                <tr><td>51 – 100 guards</td><td><strong>$39</strong></td></tr>
                <tr><td>100+ guards</td><td><strong>$38</strong></td></tr>
              </tbody>
            </table>
            <p style={{ color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.6, marginTop: 12 }}>
              Plus VAT. Based on your average deployment across the month — a post covered by three guards
              on rotation counts as one guard for billing. Simple, transparent, no hidden fees.
            </p>
            <button className="btn btn-primary btn-sm" onClick={onLaunch}>See monitoring live</button>
          </div>
          <div className="card">
            <h3>Coverage timings</h3>
            <p style={{ color: 'var(--muted)', lineHeight: 1.65, margin: 0, fontSize: 14.5 }}>
              Choose <strong style={{ color: 'var(--ink)' }}>24/7, 365-day coverage</strong>, or our{' '}
              <strong style={{ color: 'var(--ink)' }}>out-of-hours service</strong>: 5pm–9am Monday to Friday,
              around the clock on Saturdays and Sundays, plus 24-hour cover on public holidays.
            </p>
            <p style={{ color: 'var(--muted)', lineHeight: 1.65, marginTop: 12, fontSize: 14.5 }}>
              Built-in check-call processes and iron-clad documentation keep you audit-ready for
              accreditations such as NSI and ACS, aligned with British Standards. Scale cover up or
              down instantly as your contracts change.
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="pricing">
        <h2>Pricing that scales with your roster</h2>
        <p className="section-sub">Per active guard, per month. Every plan includes rostering, patrols, incidents and compliance.</p>
        <div className="pricing-grid">
          <div className="price-card">
            <div className="plan">Starter</div>
            <div className="price">$9<small> / guard / month</small></div>
            <ul>
              <li>Up to 25 guards</li>
              <li>Rostering &amp; fatigue checks</li>
              <li>Patrol checkpoints</li>
              <li>Incident reporting</li>
              <li>Email support</li>
            </ul>
            <button className="btn btn-ghost" onClick={onLaunch}>Try Starter</button>
          </div>
          <div className="price-card featured">
            <div className="plan">Professional</div>
            <div className="price">$14<small> / guard / month</small></div>
            <ul>
              <li>Up to 200 guards</li>
              <li>Everything in Starter</li>
              <li>Invoicing &amp; payroll exports</li>
              <li>Compliance automation</li>
              <li>Xero &amp; MYOB integrations</li>
              <li>Priority support</li>
            </ul>
            <button className="btn btn-primary" onClick={onLaunch}>Try Professional</button>
          </div>
          <div className="price-card">
            <div className="plan">Enterprise</div>
            <div className="price">Custom</div>
            <ul>
              <li>Unlimited guards &amp; sites</li>
              <li>Everything in Professional</li>
              <li>Multi-branch operations</li>
              <li>Custom reporting &amp; API</li>
              <li>Dedicated account manager</li>
              <li>24/7 phone support</li>
            </ul>
            <button className="btn btn-ghost" onClick={onLaunch}>Talk to sales</button>
          </div>
        </div>
      </section>

      <section className="section" id="stories">
        <h2>Security companies run on Guardhouse</h2>
        <p className="section-sub">From five-guard local firms to national providers, the pattern is the same: less admin, fewer missed shifts, faster invoicing.</p>
        <div className="testimonial-grid">
          <div className="testimonial">
            <blockquote>“We replaced three spreadsheets and a whiteboard. The roster now checks itself — clashes and expired licences get caught before the week starts, not after.”</blockquote>
            <div className="who">Operations Manager, metropolitan guarding firm</div>
            <div className="metric">40–60% less admin time</div>
          </div>
          <div className="testimonial">
            <blockquote>“Licence and first-aid checking used to eat five hours a week. Guardhouse flags expiries daily, so compliance stopped being a Friday-afternoon panic.”</blockquote>
            <div className="who">General Manager, regional security provider</div>
            <div className="metric">5 hours saved weekly</div>
          </div>
          <div className="testimonial">
            <blockquote>“Client reports that took a day now take minutes. Patrol evidence and incident summaries come straight out of the system our guards already use.”</blockquote>
            <div className="who">Director, events &amp; venue security</div>
            <div className="metric">Same-day client reporting</div>
          </div>
        </div>
      </section>

      <section className="section" style={{ textAlign: 'center' }}>
        <h2>See your operation the Guardhouse way</h2>
        <p className="section-sub">Open the live demo — roster a shift, run a patrol, file an incident, and watch it flow into invoicing.</p>
        <button className="btn btn-primary" onClick={onLaunch}>Open the live demo</button>
      </section>

      <footer className="footer">
        <div>© {new Date().getFullYear()} Guardhouse. Security workforce management.</div>
        <div>Rostering · Patrols · Incidents · Compliance · Invoicing · Payroll</div>
      </footer>
    </div>
  );
}
