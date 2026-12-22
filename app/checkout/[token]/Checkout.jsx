"use client";

import { useRef, useState } from "react";
import { METHODS, TEST_CARDS } from "@/lib/methods.mjs";

const svg = (d) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const TABS = [
  ["cards", "Card", svg(<><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6 15h4" /></>)],
  ["mobile", "Mobile Banking", svg(<><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>)],
  ["net", "Net Banking", svg(<path d="M3 9.5 12 4l9 5.5M4.5 20h15M6.5 10.5V17M12 10.5V17M17.5 10.5V17" />)],
];
const spaced = (n) => n.replace(/(\d{4})(?=\d)/g, "$1 ");

export default function Checkout({ token, store, tran, product, amount, currency }) {
  const [tab, setTab] = useState("cards");
  const [card, setCard] = useState({ number: "", exp: "", cvv: "", name: "" });
  const [picked, setPicked] = useState({ mobile: "bkash", net: "citytouch" });
  const [error, setError] = useState("");
  const method = useRef(null);
  const outcome = useRef(null);
  const cancel = useRef(null);

  const total = `${currency === "BDT" ? "৳" : `${currency} `}${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  // The card fields have no "name", so the browser never sends them: only method + outcome are posted.
  function onSubmit(e) {
    // "Simulate a declined payment" on the Card tab needs no card: it is reported as a declined Visa payment.
    let result = { method: picked[tab] || "visa", outcome: e.nativeEvent.submitter?.dataset.outcome || "success" };
    if (tab === "cards" && result.outcome === "success") {
      const known = TEST_CARDS[card.number.replace(/\D/g, "")];
      if (!known) {
        e.preventDefault();
        return setError("This demo accepts only the test cards listed below. Do not enter a real card.");
      }
      if (!/^\d{2}\/\d{2}$/.test(card.exp) || !/^\d{3,4}$/.test(card.cvv)) {
        e.preventDefault();
        return setError("Enter the expiry date as MM/YY and a 3 or 4 digit CVC.");
      }
      result = known;
    }
    method.current.value = result.method;
    outcome.current.value = result.outcome;
  }

  const set = (k) => (e) => setCard({ ...card, [k]: e.target.value });

  return (
    <form method="post" action="/pay" onSubmit={onSubmit}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="method" ref={method} />
      <input type="hidden" name="outcome" ref={outcome} />

      <header className="head">
        {/* Not a submit button: the first submit button of a form is what Enter uses, and Enter must pay. */}
        <button type="button" className="back" aria-label="Cancel and return to the merchant" onClick={() => cancel.current.click()}>
          {svg(<path d="M19 12H5m6-6-6 6 6 6" />)}
        </button>
        <span className="avatar" aria-hidden="true">{store.slice(0, 1).toUpperCase()}</span>
        <div className="who">
          <strong>{store}</strong>
          <small>Trx ID: {tran}</small>
        </div>
      </header>

      <section className="paying">
        <span>You are paying</span>
        <strong>{total}</strong>
        {product && <small>{product}</small>}
      </section>

      <div className="tabs" role="tablist">
        {TABS.map(([key, label, icon]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setError(""); }}>
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="pane" role="tabpanel">
        {tab === "cards" ? (
          <>
            <h2>Pay with Cards</h2>
            <div className="fields">
              <div className="num">
                <input type="text" inputMode="numeric" autoComplete="off" aria-label="Card number" placeholder="Card Number" value={card.number} onChange={set("number")} />
                <span className="brands"><img src="/logos/visa.png" alt="" /><img src="/logos/master.png" alt="" /></span>
              </div>
              <div className="split">
                <input type="text" autoComplete="off" aria-label="Expiry date, MM/YY" placeholder="MM/YY" value={card.exp} onChange={set("exp")} />
                <input type="text" inputMode="numeric" autoComplete="off" aria-label="CVC" placeholder="CVC/CVV" value={card.cvv} onChange={set("cvv")} />
              </div>
              <input type="text" autoComplete="off" aria-label="Card holder name" placeholder="Card Holder Name" value={card.name} onChange={set("name")} />
            </div>
            <div className="hint">
              <h3>Test cards</h3>
              <ul>
                {Object.entries(TEST_CARDS).map(([number, t]) => (
                  <li key={number}>
                    <span><code>{spaced(number)}</code> {t.outcome === "success" ? "success" : "declined"}</span>
                    <button type="button" className="link" onClick={() => { setCard({ number: spaced(number), exp: "12/30", cvv: "111", name: "Test Customer" }); setError(""); }}>
                      Use
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <fieldset>
            <legend><h2>Choose a {tab === "mobile" ? "mobile wallet" : "bank"}</h2></legend>
            <div className="grid">
              {Object.entries(METHODS).filter(([, m]) => m.tab === tab).map(([key, m]) => (
                <label key={key} className="tile">
                  <input type="radio" aria-label={m.label} checked={picked[tab] === key} onChange={() => setPicked({ ...picked, [tab]: key })} />
                  <img className="logo" src={`/logos/${key}.png`} alt="" />
                  <span className="name">{m.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="actions">
        <button className="btn pay" data-outcome="success">Pay {total}</button>
        <button className="btn decline" data-outcome="failed">Simulate a declined payment</button>
        <button className="btn cancel" data-outcome="cancel" ref={cancel}>Cancel and return to the merchant</button>
      </div>
    </form>
  );
}
