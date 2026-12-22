import { TEST_CARDS } from "@/lib/methods.mjs";
import { firstStore } from "@/lib/stores.mjs";

export default function Home() {
  const store = firstStore();
  return (
    <main className="docs">
      <h1>MockPay demo gateway</h1>
      <p>
        A demo payment gateway for testing and demonstrations. It uses the same paths, fields and answers as the
        SSLCommerz v4 API, so an integration only changes the base URL. <strong>No real payment happens.</strong>
      </p>

      <p><a href="/docs">Full documentation with all fields →</a></p>

      <h2>Try a demo payment</h2>
      <form method="post" action="/demo/start" className="try">
        <label htmlFor="amount">Amount (BDT)</label>
        <input id="amount" name="amount" type="number" min="1" step="0.01" defaultValue="100" />
        <button className="btn pay" style={{ padding: "8px 16px", fontSize: 14 }}>Open checkout</button>
      </form>

      <h2>Endpoints</h2>
      <table>
        <tbody>
          <tr><th>Create session</th><td><code>POST /gwprocess/v4/api.php</code> (form data)</td></tr>
          <tr><th>Checkout page</th><td>The <code>GatewayPageURL</code> from the answer</td></tr>
          <tr><th>Return</th><td>The browser posts the result to your <code>success_url</code>, <code>fail_url</code> or <code>cancel_url</code></td></tr>
          <tr><th>IPN</th><td>The server posts the same fields to your <code>ipn_url</code>, when you send one</td></tr>
          <tr><th>Validate</th><td><code>GET /validator/api/validationserverAPI.php?val_id=…&amp;store_id=…&amp;store_passwd=…&amp;format=json</code></td></tr>
        </tbody>
      </table>

      <h2>Store credentials</h2>
      <p>The file <code>stores.json</code> lists the stores that work. The first one:</p>
      <table>
        <tbody>
          <tr><th>store_id</th><td><code>{store.store_id}</code></td></tr>
          <tr><th>store_passwd</th><td><code>{store.store_passwd}</code></td></tr>
        </tbody>
      </table>

      <h2>Test cards</h2>
      <table>
        <tbody>
          {Object.entries(TEST_CARDS).map(([number, t]) => (
            <tr key={number}><th><code>{number}</code></th><td>{t.outcome === "success" ? "Success" : "Declined"} (any MM/YY, any CVC)</td></tr>
          ))}
        </tbody>
      </table>
      <p>How to test each result: "Pay" gives a successful payment, "Simulate a declined payment" gives a failed payment, and "Cancel and return to the merchant" (or the back arrow) gives a cancelled payment. The three buttons are on every tab.</p>

      <h2>Example</h2>
      <pre>{`curl -X POST $BASE/gwprocess/v4/api.php \\
  -d store_id=${store.store_id} -d 'store_passwd=${store.store_passwd}' \\
  -d total_amount=100 -d currency=BDT -d tran_id=order1 \\
  -d success_url=https://your.app/success \\
  -d fail_url=https://your.app/fail \\
  -d cancel_url=https://your.app/cancel \\
  -d ipn_url=https://your.app/ipn`}</pre>
    </main>
  );
}
