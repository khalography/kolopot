"use client";
import { useEffect, useState } from 'react';
import { memoFor, shortAddress, isValidStellarAddress } from '../lib/kolopot.mjs';

const tx = h => `https://stellar.expert/explorer/testnet/tx/${h}`;
const TESTNET = 'Test SDF Network ; September 2015';

export default function Home() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState(25);
  const [tab, setTab] = useState('wallet');
  const [myName, setMyName] = useState('');
  const [wallet, setWallet] = useState('');
  const [copied, setCopied] = useState('');
  const [form, setForm] = useState({ mode: 'real', title: 'Funke aso-ebi pot', beneficiary: 'Funke', beneficiaryAddress: '', goal: 100, days: 7, members: ['Adaeze', 'Bolaji', 'Chidinma', 'Damilola'] });
  const [showForm, setShowForm] = useState(false);

  const potIdFromUrl = () => new URLSearchParams(window.location.search).get('pot');
  const load = () => {
    const id = potIdFromUrl();
    fetch('/api/state' + (id ? `?pot=${id}` : '')).then(r => r.json()).then(d => {
      if (d.error) setErr(d.error); else setS(d);
    }).catch(() => setErr('Could not reach the pot. Check your connection and reload.'));
  };
  useEffect(() => { load(); }, []);

  async function act(url, body, label) {
    setBusy(label); setErr(''); setNote('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || 'That did not go through. Nothing was sent.'); return null; }
      setS(d);
      if (d.pot?.id && potIdFromUrl() !== d.pot.id) {
        window.history.replaceState(null, '', `?pot=${d.pot.id}`);
      }
      if (d.sync) setNote(d.sync.added ? `${d.sync.added} new payment${d.sync.added === 1 ? '' : 's'} stamped on the card.` : 'No new payments found for this pot yet.');
      return d;
    } catch {
      setErr('Network dropped mid-send. Reload to see the true state before trying again.');
      return null;
    } finally { setBusy(''); }
  }

  const pot = s?.pot;
  const contributions = s?.contributions || [];
  const settlements = s?.settlements || [];
  const raised = contributions.reduce((a, c) => a + c.amount, 0);
  const squares = pot ? Math.max(s.members.length, contributions.length, 1) : 0;
  const status = pot ? (pot.settled || (raised >= pot.goal ? 'goal met' : 'open')) : '';
  const stampWord = status === 'refunded' ? 'REFUNDED' : status === 'paid' ? 'PAID OUT' : status === 'goal met' ? 'GOAL MET' : 'OPEN';
  const deadline = pot ? new Date(pot.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const inviteLink = pot && typeof window !== 'undefined' ? `${window.location.origin}/?pot=${pot.id}` : '';

  function copy(text, label) {
    navigator.clipboard?.writeText(text).then(() => { setCopied(label); setTimeout(() => setCopied(''), 1600); });
  }

  function openPot() {
    const members = form.members.map(m => m.trim()).filter(Boolean);
    if (!form.title.trim() || !form.beneficiary.trim()) { setErr('Give the card a title and a beneficiary.'); return; }
    if (!(Number(form.goal) > 0)) { setErr('Goal must be above zero.'); return; }
    if (members.length < 2) { setErr('Add at least two contributors.'); return; }
    if (new Set(members).size !== members.length) { setErr('Contributor names must be different.'); return; }
    if (form.mode === 'real' && !isValidStellarAddress(form.beneficiaryAddress.trim())) {
      setErr('Real mode needs a valid beneficiary Stellar address (starts with G, 56 characters). Or switch to demo mode.'); return;
    }
    if (form.beneficiaryAddress.trim() && !isValidStellarAddress(form.beneficiaryAddress.trim())) {
      setErr('That beneficiary address is not a valid Stellar address.'); return;
    }
    setShowForm(false);
    act('/api/pot', { mode: form.mode, title: form.title.trim(), beneficiary: form.beneficiary.trim(), beneficiaryAddress: form.beneficiaryAddress.trim(), goal: Number(form.goal), days: Number(form.days), members }, 'pot');
  }

  async function connectWallet() {
    setErr('');
    try {
      const freighter = await import('@stellar/freighter-api');
      const conn = await freighter.isConnected();
      if (!conn.isConnected) {
        setErr('Freighter is not installed in this browser. Install it from freighter.app, switch it to Testnet, or use Pay by address below. No wallet is needed for that.');
        return '';
      }
      const access = await freighter.requestAccess();
      if (access.error || !access.address) { setErr('Freighter did not grant access. Approve the connection in the extension and try again.'); return ''; }
      const net = await freighter.getNetwork();
      if (net.networkPassphrase && net.networkPassphrase !== TESTNET) {
        setErr('Freighter is on the wrong network. Switch Freighter to Testnet, then connect again.'); return '';
      }
      setWallet(access.address);
      return access.address;
    } catch {
      setErr('Could not reach Freighter. Install it from freighter.app, or use Pay by address below.');
      return '';
    }
  }

  async function payWithWallet() {
    const name = myName.trim();
    if (!name) { setErr('Write your name first, so the card knows whose stamp this is.'); return; }
    if (!(Number(amount) > 0)) { setErr('Amount must be above zero.'); return; }
    const from = wallet || await connectWallet();
    if (!from) return;
    setBusy('wallet'); setErr(''); setNote('');
    try {
      const freighter = await import('@stellar/freighter-api');
      const sdk = await import('@stellar/stellar-sdk');
      const server = new sdk.Horizon.Server('https://horizon-testnet.stellar.org');
      const acct = await server.loadAccount(from);
      const txn = new sdk.TransactionBuilder(acct, { fee: sdk.BASE_FEE, networkPassphrase: TESTNET })
        .addOperation(sdk.Operation.payment({ destination: pot.treasurerPub, asset: sdk.Asset.native(), amount: String(amount) }))
        .addMemo(sdk.Memo.text(memoFor(pot.id, name)))
        .setTimeout(120).build();
      const signed = await freighter.signTransaction(txn.toXDR(), { networkPassphrase: TESTNET, address: from });
      if (signed.error || !signed.signedTxXdr) { setErr('Signing was cancelled in Freighter. Nothing was sent.'); return; }
      const res = await fetch('https://horizon-testnet.stellar.org/transactions', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ tx: signed.signedTxXdr }),
      });
      const submitted = await res.json();
      if (!res.ok || !submitted.hash) { setErr('Stellar rejected the payment. Check your testnet balance and try again.'); return; }
      await act('/api/contribute', { potId: pot.id, mode: 'wallet', member: name, hash: submitted.hash }, 'wallet');
    } catch (e) {
      setErr('Wallet payment did not complete: ' + (e?.message || 'unknown error') + '. If you signed, tap Check for payments to stamp it.');
    } finally { setBusy(''); }
  }

  const setupForm = (
    <div className="setup">
      <div className="field field-wide"><span>Mode</span>
        <div className="amount-row" role="group" aria-label="Pot mode">
          <button type="button" className={`btn btn-amount${form.mode === 'real' ? ' btn-amount-on' : ''}`} onClick={() => setForm({ ...form, mode: 'real' })}>Real wallets</button>
          <button type="button" className={`btn btn-amount${form.mode === 'demo' ? ' btn-amount-on' : ''}`} onClick={() => setForm({ ...form, mode: 'demo' })}>Demo, play money</button>
        </div>
        <p className="field-hint">{form.mode === 'real'
          ? 'Contributors pay from their own Stellar testnet wallets. Payout goes to the beneficiary address below.'
          : 'Demo members with Friendbot play money, for trying the card. Clearly labelled, no real wallets.'}</p>
      </div>
      <label className="field field-wide"><span>Card title</span>
        <input value={form.title} maxLength={60} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
      <label className="field"><span>Beneficiary name</span>
        <input value={form.beneficiary} maxLength={40} onChange={e => setForm({ ...form, beneficiary: e.target.value })} /></label>
      <label className="field"><span>Goal (XLM)</span>
        <input type="number" min="1" max="100000" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} /></label>
      <label className="field field-wide"><span>Beneficiary Stellar address{form.mode === 'demo' ? ' (optional in demo)' : ''}</span>
        <input value={form.beneficiaryAddress} placeholder="G…" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          onChange={e => setForm({ ...form, beneficiaryAddress: e.target.value })} /></label>
      <label className="field"><span>Deadline (days)</span>
        <input type="number" min="1" max="365" value={form.days} onChange={e => setForm({ ...form, days: e.target.value })} /></label>
      <div className="field field-wide"><span>Expected contributors ({form.members.length} of 12)</span>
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

  const amountPicker = (
    <div className="amount-row" role="group" aria-label="Contribution amount in XLM">
      {[10, 25, 50].map(a => (
        <button key={a} type="button" className={`btn btn-amount${Number(amount) === a ? ' btn-amount-on' : ''}`} onClick={() => setAmount(a)}>{a} XLM</button>
      ))}
      <label className="amount-custom"><span>Custom</span>
        <input type="number" min="1" max="100000" value={amount} onChange={e => setAmount(e.target.value)} /></label>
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
      {note && <div className="note" role="status"><p>{note}</p></div>}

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
            Write the card your way, then share the invite link. Contributors pay
            from their own Stellar wallets, or by address with a memo. No account,
            no app to install on their side.
          </p>
          {setupForm}
        </section>
      ) : (
        <>
          <section className="card" id="pot" aria-label={pot.title}>
            <div className="perf" aria-hidden="true" />
            <div className="card-head">
              <div>
                <p className="card-kicker">Contribution card · {pot.mode === 'demo' ? 'demo pot, play money' : 'real wallet pot'} · {pot.id}</p>
                <h2 className="card-title biro">{pot.title}</h2>
              </div>
              <span className={`stamp stamp-${stampWord === 'REFUNDED' ? 'red' : 'blue'}`} aria-label={`Status: ${status}`}>{stampWord}</span>
            </div>

            <div className="invite-row">
              <span className="invite-label">Invite link</span>
              <span className="invite-link mono">{inviteLink}</span>
              <button type="button" className="btn btn-outline btn-small" onClick={() => copy(inviteLink, 'invite')}>
                {copied === 'invite' ? 'Copied' : 'Copy link'}
              </button>
            </div>
            {s.store === 'cookie' && (
              <p className="field-hint">Shared storage is not configured on this deployment, so this link only opens in this browser. Set the Upstash env vars to share pots with anyone.</p>
            )}

            <div className="squares" role="img" aria-label={`${raised} of ${pot.goal} XLM raised. ${contributions.length} squares stamped.`}>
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
              <div className="ledger-wide"><dt>Beneficiary address</dt><dd className="mono">{pot.beneficiaryPub}</dd></div>
              <div className="ledger-wide"><dt>Treasurer account</dt><dd className="mono">{pot.treasurerPub}</dd></div>
            </dl>

            <div className="actions">
              <h3 className="actions-title">Put hand inside</h3>
              <div className="amount-row" role="tablist" aria-label="How to contribute">
                <button type="button" role="tab" aria-selected={tab === 'wallet'} className={`btn btn-amount${tab === 'wallet' ? ' btn-amount-on' : ''}`} onClick={() => setTab('wallet')}>Freighter wallet</button>
                <button type="button" role="tab" aria-selected={tab === 'address'} className={`btn btn-amount${tab === 'address' ? ' btn-amount-on' : ''}`} onClick={() => setTab('address')}>Pay by address</button>
                {pot.mode === 'demo' && (
                  <button type="button" role="tab" aria-selected={tab === 'demo'} className={`btn btn-amount${tab === 'demo' ? ' btn-amount-on' : ''}`} onClick={() => setTab('demo')}>Demo members</button>
                )}
              </div>

              {tab !== 'demo' && (
                <label className="field name-field"><span>Your name on the card</span>
                  <input value={myName} maxLength={30} placeholder={s.members[0]?.name || 'Your name'} onChange={e => setMyName(e.target.value)} /></label>
              )}

              {tab === 'wallet' && (
                <div className="pay-box">
                  {amountPicker}
                  {wallet
                    ? <p className="field-hint">Connected: <span className="mono">{shortAddress(wallet)}</span> on Stellar testnet. You sign in Freighter; the pot never sees your key.</p>
                    : <p className="field-hint">Connect Freighter on Testnet and sign the payment yourself. No Freighter? Use Pay by address, it needs no extension.</p>}
                  <div className="settle-row">
                    {!wallet && <button className="btn btn-outline" disabled={!!busy} onClick={connectWallet}>Connect Freighter</button>}
                    <button className="btn btn-ink" disabled={!!busy || !!pot.settled} onClick={payWithWallet}>
                      {busy === 'wallet' ? 'Waiting for Freighter…' : `Pay ${amount || 0} XLM from my wallet`}
                    </button>
                  </div>
                </div>
              )}

              {tab === 'address' && (
                <div className="pay-box">
                  <p className="field-hint">Send any amount of testnet XLM from any Stellar wallet to the treasurer, with this exact memo. Then tap Check for payments and your square is stamped.</p>
                  <div className="copy-line"><span className="copy-label">Treasurer address</span>
                    <span className="mono copy-value">{pot.treasurerPub}</span>
                    <button type="button" className="btn btn-outline btn-small" onClick={() => copy(pot.treasurerPub, 'addr')}>{copied === 'addr' ? 'Copied' : 'Copy'}</button></div>
                  <div className="copy-line"><span className="copy-label">Memo</span>
                    <span className="mono copy-value">{memoFor(pot.id, myName.trim() || 'your-name')}</span>
                    <button type="button" className="btn btn-outline btn-small" onClick={() => copy(memoFor(pot.id, myName.trim() || 'your-name'), 'memo')}>{copied === 'memo' ? 'Copied' : 'Copy'}</button></div>
                  <button className="btn btn-ink" disabled={!!busy} onClick={() => act('/api/sync', { potId: pot.id }, 'sync')}>
                    {busy === 'sync' ? 'Checking Stellar…' : 'Check for payments'}
                  </button>
                </div>
              )}

              {tab === 'demo' && pot.mode === 'demo' && (
                <div className="pay-box">
                  <p className="field-hint">Demo mode: these are Friendbot play-money accounts held by the server. Real pots take wallet payments instead.</p>
                  {amountPicker}
                  <div className="member-row">
                    {s.members.map(m => (
                      <button key={m.name} className="btn btn-member" disabled={!!busy || !!pot.settled}
                        onClick={() => Number(amount) > 0 ? act('/api/contribute', { potId: pot.id, mode: 'demo', member: m.name, amount: Number(amount) }, m.name) : setErr('Amount must be above zero.')}>
                        <span className="member-name">{m.name}</span>
                        <span className="member-amt">{busy === m.name ? 'sending…' : `put ${amount || 0}`}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <h3 className="actions-title">Settle the card</h3>
              <div className="settle-row">
                <button className="btn btn-ink" disabled={!!busy || !!pot.settled} onClick={() => act('/api/settle', { potId: pot.id }, 'settle')}>
                  {busy === 'settle' ? 'Settling…' : 'Settle: pay beneficiary if goal met'}
                </button>
                {pot.mode === 'demo' && (
                  <button className="btn btn-outline" disabled={!!busy || !!pot.settled} onClick={() => act('/api/settle', { potId: pot.id, forceDeadline: true }, 'refund')}>
                    {busy === 'refund' ? 'Refunding…' : 'Demo: deadline passed, refund all'}
                  </button>
                )}
                <button className="btn btn-quiet" disabled={!!busy} onClick={() => setShowForm(v => !v)}>
                  {showForm ? 'Close the form' : 'Tear a fresh card'}
                </button>
              </div>
              <p className="field-hint">Missed the deadline short of the goal? Settle refunds every contributor to the address they paid from.</p>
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
                    <span className="entry-what"><b className="biro">{c.member}</b>{' '}put in
                      {c.source && <span className="entry-src mono"> {shortAddress(c.source)}</span>}
                      {c.via && <span className="entry-via"> · {c.via}</span>}</span>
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
        <span>Stellar testnet. Real pots take wallet payments; demo pots use play money. No mainnet funds move.</span>
      </footer>
    </main>
  );
}
