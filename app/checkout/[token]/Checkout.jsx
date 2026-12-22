"use client";

import { useRef, useState } from "react";
import { METHODS, TEST_CARDS } from "@/lib/methods.mjs";

const TABS = [["cards", "Cards"], ["mobile", "Mobile banking"], ["net", "Net banking"]];
const spaced = (n) => n.replace(/(\d{4})(?=\d)/g, "$1 ");

export default function Checkout({ token, amount, currency }) {
  const [tab, setTab] = useState("cards");
  const [card, setCard] = useState({ number: "", exp: "", cvv: "", name: "" });
  const [picked, setPicked] = useState({ mobile: "bkash", net: "citytouch" });
  const [error, setError] = useState("");
  const method = useRef(null);
  const outcome = useRef(null);

  // The card fields have no "name", so the browser never sends them: only method + outcome are posted.
  function onSubmit(e) {
    let result = { method: picked[tab] || "", outcome: e.nativeEvent.submitter?.dataset.outcome || "success" };
    if (tab === "cards" && result.outcome !== "cancel") {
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

      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setError(""); }}>
            {label}
          </button>
        ))}
      </div>

      <div className="pane" role="tabpanel">
        {tab === "cards" ? (
          <>
            <input type="text" inputMode="numeric" autoComplete="off" aria-label="Card number" placeholder="Enter Card Number" value={card.number} onChange={set("number")} />
            <div className="row">
              <input type="text" autoComplete="off" aria-label="Expiry date, MM/YY" placeholder="MM/YY" value={card.exp} onChange={set("exp")} />
              <input type="text" inputMode="numeric" autoComplete="off" aria-label="CVC" placeholder="CVC/CVV" value={card.cvv} onChange={set("cvv")} />
            </div>
            <input type="text" autoComplete="off" aria-label="Card holder name" placeholder="Card Holder Name" value={card.name} onChange={set("name")} />
            <ul className="hint">
              {Object.entries(TEST_CARDS).map(([number, t]) => (
                <li key={number}>
                  <span>{spaced(number)} → {t.outcome === "success" ? "success" : "declined"}</span>
                  <button type="button" className="link" onClick={() => { setCard({ number: spaced(number), exp: "12/30", cvv: "111", name: "Test Customer" }); setError(""); }}>
                    Use
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend><h2>Choose a {tab === "mobile" ? "mobile wallet" : "bank"}</h2></legend>
            {Object.entries(METHODS).filter(([, m]) => m.tab === tab).map(([key, m]) => (
              <label key={key} className="opt">
                <input type="radio" checked={picked[tab] === key} onChange={() => setPicked({ ...picked, [tab]: key })} />
                {m.label}
              </label>
            ))}
          </fieldset>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="actions">
        <button className="btn pay" data-outcome="success">Pay {amount} {currency}</button>
        {tab !== "cards" && <button className="btn decline" data-outcome="failed">Simulate a declined payment</button>}
        <button className="btn cancel" data-outcome="cancel">Cancel and return to the merchant</button>
      </div>
    </form>
  );
}
