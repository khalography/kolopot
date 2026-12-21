"use client";
import { useEffect, useState } from 'react';

const tx = h => `https://stellar.expert/explorer/testnet/tx/${h}`;
const DEFAULT_AMOUNT = 25;

export default function Home() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [amount, setAmount] = useState(DEFAULT_AMOUNT);
  const [form, setForm] = useState({ title: 'Funke aso-ebi pot', beneficiary: 'Funke', goal: 100, days: 7, members: ['Adaeze', 'Bolaji', 'Chidinma', 'Damilola'] });
  const [showForm, setShowForm] = useState(false);
  const load = () => fetch('/api/state').then(r => r.json()).then(setS).catch(() => setErr('Could not reach the pot. Check your connection and reload.'));
  useEffect(() => { load(); }, []);

  async function act(url, body, label) {
    setBusy(label); setErr('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const d = await r.json();
      if (!r.ok) setErr(d.error || 'That did not go through. Nothing was sent.');
      else setS(d);
    } catch {
      setErr('Network dropped mid-send. Reload to see the true state before trying again.');
    }
    setBusy('');
  }

  const pot = s?.pot;
  const contributions = s?.contributions || [];
  const settlements = s?.settlements || [];
  const raised = contributions.reduce((a, c) => a + c.amount, 0);
  const squares = pot ? Math.max(s.members.length, contributions.length, 1) : 0;
  const status = pot ? (pot.settled || (raised >= pot.goal ? 'goal met' : 'open')) : '';
  const stampWord = status === 'refunded' ? 'REFUNDED' : status === 'paid' || status === 'payout' ? 'PAID OUT' : status === 'goal met' ? 'GOAL MET' : 'OPEN';
  const deadline = pot ? new Date(pot.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';


  function openPot() {
    const members = form.members.map(m => m.trim()).filter(Boolean);
    if (!form.title.trim() || !form.beneficiary.trim()) { setErr('Give the card a title and a beneficiary.'); return; }
    if (!(Number(form.goal) > 0)) { setErr('Goal must be above zero.'); return; }
    if (members.length < 2) { setErr('Add at least two contributors.'); return; }
    if (new Set(members).size !== members.length) { setErr('Contributor names must be different.'); return; }
    setShowForm(false);
    act('/api/pot', { title: form.title.trim(), beneficiary: form.beneficiary.trim(), goal: Number(form.goal), days: Number(form.days), members }, 'pot');
  }
  const setupForm = (
    <div className="setup">
      <label className="field field-wide"><span>Card title</span>
        <input value={form.title} maxLength={60} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
      <label className="field"><span>Beneficiary</span>
        <input value={form.beneficiary} maxLength={40} onChange={e => setForm({ ...form, beneficiary: e.target.value })} /></label>
      <label className="field"><span>Goal (XLM)</span>
        <input type="number" min="1" max="10000" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} /></label>
      <label className="field"><span>Deadline (days)</span>
        <input type="number" min="1" max="365" value={form.days} onChange={e => setForm({ ...form, days: e.target.value })} /></label>
      <div className="field field-wide"><span>Contributors ({form.members.length} of 12)</span>
        {form.members.map((m, i) => (
          <div className="member-edit" key={i}>
            <input value={m} maxLength={30} aria-label={`Contributor ${i + 1} name`}
              onChange={e => { const members = [...form.members]; members[i] = e.target.value; setForm({ ...form, members }); }} />
            <button type="button" className="btn btn-quiet" disabled={form.members.length <= 2}
              onClick={() => setForm({ ...form, members: form.members.filter((_, j) => j !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn btn-outline" disabled={form.members.length >= 12}
          onClick={() => setForm({ ...form, members: [...form.members, ''] })}>Add contributor</button>
      </div>
      <button className="btn btn-ink" disabled={!!busy} onClick={openPot}>
        {busy === 'pot' ? 'Opening the card…' : `Open this ${form.goal || 0} XLM pot`}
      </button>
    </div>
  );

  return (
    <main className="counter" id="top">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="KoloPot home">
          <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M14 5h12l-1.6 4.2c5 2 8.6 6.6 8.6 12.3 0 7.4-5.8 13.5-13 13.5S7 28.9 7 21.5c0-5.7 3.6-10.3 8.6-12.3L14 5Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/><path d="M13.5 18.5h13" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
          <span>KoloPot</span>
        </a>
        <nav className="topnav" aria-label="Primary">
          <a href="#pot">The pot</a>
          <a href="#receipts">Receipts</a>
          <a href="#rules">Rules</a>
        </nav>
        <div className="topbar-right">
          <span className="net-pill"><span className="net-dot" aria-hidden="true" />Stellar testnet</span>
          <a className="topbar-cta" href="#pot">Open a pot</a>
        </div>
      </header>

      <header className="signboard">
        <h1>The pot everybody<br />can audit.</h1>
        <p className="sign-sub">
          Aso-ebi, wedding and school-fees collections, run like the card on the
          counter: every hand that puts money in gets a square stamped. Hit the
          goal by the deadline and the beneficiary is paid. Miss it and every
          contributor is refunded in full.
        </p>
        <p className="sign-note">The treasurer is an agent bound by policy code. It cannot improvise, borrow from the pot, or pay early.</p>
      </header>

      {err && (
        <div className="refusal" role="alert">
          <span className="refusal-stamp">Refused</span>
          <p>{err}</p>
        </div>
      )}

      {!s ? (
        <section className="card card-loading" id="pot" aria-busy="true">
          <p className="biro-big">Bringing the card out…</p>
        </section>
      ) : !pot ? (
        <section className="card" id="pot">
          <div className="perf" aria-hidden="true" />
          <p className="card-kicker">New contribution card</p>
          <h2 className="card-title">Start a pot</h2>
          <p className="card-body">
            Write the card your way: title, beneficiary, goal, deadline and who is
            putting hand inside. Each contributor gets a Friendbot-funded testnet account.
          </p>
          {setupForm}
        </section>
      ) : (
        <>
          <section className="card" id="pot" aria-label={pot.title}>
            <div className="perf" aria-hidden="true" />
            <div className="card-head">
              <div>
                <p className="card-kicker">Contribution card · goal pot</p>
                <h2 className="card-title biro">{pot.title}</h2>
              </div>
              <span className={`stamp stamp-${stampWord === 'REFUNDED' ? 'red' : 'blue'}`} aria-label={`Status: ${status}`}>{stampWord}</span>
            </div>

            <div className="squares" role="img" aria-label={`${raised} of ${pot.goal} XLM raised. ${contributions.length} of ${squares} squares stamped.`}>
              {Array.from({ length: squares }, (_, i) => {
                const c = contributions[i];
                return (
                  <div key={i} className={`square${c ? ' square-stamped' : ''}`} style={c ? { '--tilt': `${((i * 37) % 7) - 3}deg` } : undefined}>
                    {c ? (
                      <>
                        <span className="square-initial">{c.member.charAt(0)}</span>
                        <span className="square-name">{c.member}</span>
                        <span className="square-amt">{c.amount} XLM</span>
                      </>
                    ) : (
                      <span className="square-empty">{s.members[i] ? s.members[i].name.charAt(0) : '?'}</span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="squares-caption">
              {raised >= pot.goal
                ? 'Card full. The pot can be settled to the beneficiary.'
                : `${Math.max(0, pot.goal - raised)} XLM to go. Each stamp is one Stellar payment.`}
            </p>

            <dl className="ledger">
              <div><dt>Raised</dt><dd className="biro">{raised} XLM</dd></div>
              <div><dt>Goal</dt><dd>{pot.goal} XLM</dd></div>
              <div><dt>Deadline</dt><dd>{deadline}</dd></div>
              <div><dt>Beneficiary</dt><dd className="biro">{pot.beneficiary}</dd></div>
              <div><dt>Treasurer cap</dt><dd>{pot.cap} XLM</dd></div>
              <div className="ledger-wide"><dt>Treasurer account</dt><dd className="mono">{pot.treasurerPub}</dd></div>
            </dl>

            <div className="actions">
              <h3 className="actions-title">Put hand inside</h3>
              <div className="amount-row" role="group" aria-label="Contribution amount in XLM">
                {[10, 25, 50].map(a => (
                  <button key={a} type="button" className={`btn btn-amount${Number(amount) === a ? ' btn-amount-on' : ''}`} onClick={() => setAmount(a)}>{a} XLM</button>
                ))}
                <label className="amount-custom"><span>Custom</span>
                  <input type="number" min="1" max="10000" value={amount} onChange={e => setAmount(e.target.value)} /></label>
              </div>
              <div className="member-row">
                {s.members.map(m => (
                  <button key={m.name} className="btn btn-member" disabled={!!busy || !!pot.settled}
                    onClick={() => Number(amount) > 0 ? act('/api/contribute', { member: m.name, amount: Number(amount) }, m.name) : setErr('Amount must be above zero.')}>
                    <span className="member-name">{m.name}</span>
                    <span className="member-amt">{busy === m.name ? 'sending…' : `put ${amount || 0}`}</span>
                  </button>
                ))}
              </div>

              <h3 className="actions-title">Settle the card</h3>
              <div className="settle-row">
                <button className="btn btn-ink" disabled={!!busy || !!pot.settled} onClick={() => act('/api/settle', {}, 'settle')}>
                  {busy === 'settle' ? 'Settling…' : 'Settle now: pay beneficiary if goal met'}
                </button>
                <button className="btn btn-outline" disabled={!!busy || !!pot.settled} onClick={() => act('/api/settle', { forceDeadline: true }, 'refund')}>
                  {busy === 'refund' ? 'Refunding…' : 'Demo: deadline passed, refund all'}
                </button>
                <button className="btn btn-quiet" disabled={!!busy} onClick={() => setShowForm(v => !v)}>
                  {showForm ? 'Close the form' : 'Tear a fresh card'}
                </button>
              </div>
              {showForm && setupForm}
              {pot.settled && <p className="settled-note">This card is closed. Tear a fresh card to run it again.</p>}
            </div>
          </section>

          <section className="ledger-book" id="receipts" aria-label="Receipts">
            <div className="ledger-head">
              <h2>Receipt book</h2>
              <span>every entry is a Stellar transaction</span>
            </div>
            {contributions.length === 0 && settlements.length === 0 ? (
              <p className="ledger-empty biro">Nothing written yet. The first contribution opens the book.</p>
            ) : (
              <ol className="entries">
                {contributions.map((c, i) => (
                  <li key={`c${i}`}>
                    <span className="entry-what"><b className="biro">{c.member}</b>{' '}put in</span>
                    <span className="entry-amt">{c.amount} XLM</span>
                    <a className="entry-hash mono" href={tx(c.hash)} target="_blank" rel="noreferrer">{c.hash.slice(0, 12)}…</a>
                  </li>
                ))}
                {settlements.map((x, i) => (
                  <li key={`s${i}`} className="entry-settle">
                    <span className="entry-what"><b>{x.action}</b>{' '}to{' '}<b className="biro">{x.to}</b></span>
                    <span className="entry-amt">{x.amount} XLM</span>
                    <a className="entry-hash mono" href={tx(x.hash)} target="_blank" rel="noreferrer">{x.hash.slice(0, 12)}…</a>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}

      <section className="card-back" id="rules" aria-label="The rules">
        <h2>Rules printed on the back of the card</h2>
        <ol className="rules">
          <li><span><b>Two moves only.</b> Pay the beneficiary when the goal is met, or refund every contributor in full when the deadline passes short. There is no third move.</span></li>
          <li><span><b>No early settlement.</b> A half-full card cannot be cashed out, by anybody, for any reason.</span></li>
          <li><span><b>Cap on the pot.</b> The treasurer refuses pots above its policy cap, so a card can never quietly grow into a bank.</span></li>
          <li><span><b>Settled is final.</b> Once paid or refunded, the card is closed. Double settlement is refused by the same code that allows the first.</span></li>
          <li><span><b>Every stamp is public.</b> Contributions, payout and refunds are Stellar payments anyone can check, not entries in somebody&rsquo;s notebook.</span></li>
        </ol>
        <p className="back-note">That is the trust Nigerian group collections already run on, with the notebook replaced by a ledger nobody can rewrite.</p>
      </section>

      <footer className="foot">
        <span>KoloPot · Stellar Hacks: Full Orbit</span>
        <span>Testnet demo. Demo member keys live server-side; no real funds move.</span>
      </footer>
    </main>
  );
}
