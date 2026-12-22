import { METHODS, TEST_CARDS } from "@/lib/methods.mjs";

export const metadata = { title: "Documentation · MockPay demo gateway" };

function Fields({ head = ["Field", "Required", "Description"], rows }) {
  return (
    <div className="scroll">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <td><code>{r[0]}</code></td>
              {r.slice(1).map((c, i) => <td key={i}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SESSION_REQUEST = [
  ["store_id", "Yes", "The store ID. It must be in stores.json."],
  ["store_passwd", "Yes", "The store password from stores.json."],
  ["total_amount", "Yes", "A number above 0. The gateway keeps it with 2 decimals (100 becomes 100.00)."],
  ["currency", "Yes", "The currency code, for example BDT. The gateway does not convert currencies."],
  ["tran_id", "Yes", "Your own transaction ID. The gateway returns it unchanged. It does not check that it is unique."],
  ["success_url", "Yes", "http(s) URL. The browser posts the result here after a successful payment."],
  ["fail_url", "Yes", "http(s) URL. The browser posts the result here after a declined payment."],
  ["cancel_url", "Yes", "http(s) URL. The browser posts the result here when the customer cancels."],
  ["ipn_url", "No", "http(s) URL. The gateway server posts the result here before it returns the customer."],
  ["product_name", "No", "Shown on the checkout page beside the order ID."],
  ["value_a … value_d", "No", "Your own values. The gateway returns them unchanged."],
  ["cus_name, cus_email, cus_add1, cus_city, cus_country, cus_phone, …", "No", "Accepted and ignored. The real SSLCommerz API requires them, so send them."],
  ["shipping_method, product_category, product_profile, ship_*, emi_option, multi_card_name, …", "No", "Accepted and ignored."],
];

const SESSION_RESPONSE = [
  ["status", "SUCCESS or FAILED. The HTTP status is always 200."],
  ["failedreason", "Empty on success. On failure, the reason (see the list below)."],
  ["sessionkey", "A signed token of about 200 characters (SSLCommerz: 32). It grows with the length of your return URLs. Valid for 1 hour."],
  ["GatewayPageURL", "The checkout page. Send the customer's browser to this address."],
  ["redirectGatewayURL", "The same address as GatewayPageURL."],
  ["store_name", "The store name from stores.json."],
  ["storeBanner, storeLogo", "Always empty."],
  ["desc", "Always an empty list (SSLCommerz: the list of gateways)."],
  ["is_direct_pay_enable", "Always \"0\"."],
];

const FAIL_REASONS = [
  ["Store Credential Error Or Store is De-active", "store_id and store_passwd do not match an entry in stores.json."],
  ["Required field missing: <field>", "One of the required fields is empty."],
  ["Invalid Information! 'total_amount' must be a number above 0", "The amount is not a number, or it is 0 or less."],
  ["Invalid Information! '<field>' must be an http(s) URL", "A return URL or the IPN URL is not an http or https address."],
  ["Invalid request. Send the fields as form data.", "The body is not form data (for example JSON)."],
];

const RESULT = [
  ["status", "Always", "VALID (paid), FAILED (declined) or CANCELLED (the customer cancelled)."],
  ["tran_id", "Always", "Your transaction ID from the session request."],
  ["amount", "Always", "The amount with 2 decimals."],
  ["currency", "Always", "The currency from the session request."],
  ["currency_type", "Always", "The same value as currency."],
  ["currency_amount", "Always", "The same value as amount."],
  ["tran_date", "Always", "Date and time in Dhaka time, as YYYY-MM-DD HH:MM:SS."],
  ["store_id", "Always", "The store ID."],
  ["card_type", "Always", "The payment method, for example VISA-Demo Bank or BKASH-BKash. Empty when cancelled."],
  ["card_no", "Always", "The masked test card number (411111XXXXXX1111). Empty for mobile and net banking."],
  ["card_brand", "Always", "VISA, MASTERCARD, MOBILEBANKING or IB. Empty when cancelled."],
  ["card_issuer", "Always", "\"Demo Bank\". Empty when cancelled."],
  ["card_issuer_country", "Always", "\"Bangladesh\". Empty when cancelled."],
  ["bank_tran_id", "Always", "A random 16-character ID. Empty when cancelled."],
  ["error", "Always", "Empty on success. A short reason when declined or cancelled."],
  ["value_a … value_d", "Always", "Your values from the session request, or empty."],
  ["val_id", "VALID only", "A signed token for the validation API, about 65 characters (SSLCommerz: about 30). It does not expire. It holds value_a to value_d only when it stays below 100 characters. If not, the validation API returns them empty."],
  ["store_amount", "VALID only", "The amount minus a 2.5 % demo fee, with 2 decimals."],
  ["risk_level", "VALID only", "Always \"0\"."],
  ["risk_title", "VALID only", "Always \"Safe\"."],
  ["verify_sign", "Always", "The md5 hash of the fields named in verify_key (see below)."],
  ["verify_key", "Always", "The names of the hashed fields, separated by commas."],
];

const VALIDATE_REQUEST = [
  ["val_id", "Yes", "The val_id from a VALID result."],
  ["store_id", "Yes", "The store ID."],
  ["store_passwd", "Yes", "The store password."],
  ["format", "No", "Ignored. The answer is always JSON."],
];

const VALIDATE_RESPONSE = [
  ["status", "VALID. The gateway never answers VALIDATED, because it does not store validations."],
  ["val_id", "The val_id you sent."],
  ["validated_on", "The time of this request in Dhaka time."],
  ["All result fields", "tran_id, amount, currency, store_amount, card_type, bank_tran_id, value_a … value_d and the others from the table above, without verify_sign and verify_key."],
];

const DIFFERENCES = [
  ["Session key and val_id", "32 characters", "The session key is a signed token of about 200 characters, and the payment URL is about 250. The val_id is about 65 characters and always below 100 when the tran_id has 30 characters or fewer."],
  ["Customer and product fields", "Required", "Accepted and ignored."],
  ["Paying a session twice", "Refused", "Allowed, because there is no database."],
  ["Validation status", "VALID, then VALIDATED", "Always VALID."],
  ["tran_id uniqueness", "Checked", "Not checked."],
  ["Card numbers", "SSLCommerz test cards", "Only the three test cards of this gateway. The card fields never leave the browser."],
  ["Refund, transaction query by tran_id, EMI, embedded popup", "Available", "Not built."],
  ["Network", "Answers only from Bangladesh (measured, not documented by SSLCommerz)", "Answers from any country."],
];

export default function Docs() {
  return (
    <main className="docs">
      <p><a href="/">← Home</a></p>
      <h1>Documentation</h1>
      <p>
        MockPay is a demo payment gateway. It follows the SSLCommerz v4 API, so an integration changes only the base
        URL. In the examples, <code>$BASE</code> is the address of this site. No real payment happens.
      </p>
      <ol>
        <li><a href="#flow">The flow</a></li>
        <li><a href="#session">Create a session</a></li>
        <li><a href="#checkout">Checkout page</a></li>
        <li><a href="#result">Result fields (return and IPN)</a></li>
        <li><a href="#sign">Check verify_sign</a></li>
        <li><a href="#validate">Validate a payment</a></li>
        <li><a href="#stores">Stores and settings</a></li>
        <li><a href="#differences">Differences from SSLCommerz</a></li>
      </ol>

      <h2 id="flow">1. The flow</h2>
      <ol>
        <li>Your server sends the order to <code>POST /gwprocess/v4/api.php</code> and gets a <code>GatewayPageURL</code>.</li>
        <li>Your app sends the customer's browser to that address.</li>
        <li>The customer pays, fails or cancels on the checkout page.</li>
        <li>The gateway server posts the result to your <code>ipn_url</code>, when you sent one.</li>
        <li>The browser posts the same result to your <code>success_url</code>, <code>fail_url</code> or <code>cancel_url</code>.</li>
        <li>Your server confirms a <code>VALID</code> result with the validation API before it delivers the order.</li>
      </ol>

      <h2 id="session">2. Create a session</h2>
      <p><code>POST $BASE/gwprocess/v4/api.php</code> with form data (<code>application/x-www-form-urlencoded</code> or <code>multipart/form-data</code>).</p>
      <h3>Request fields</h3>
      <Fields rows={SESSION_REQUEST} />
      <h3>Response fields (JSON)</h3>
      <Fields head={["Field", "Description"]} rows={SESSION_RESPONSE} />
      <h3>Failure reasons</h3>
      <Fields head={["failedreason", "Cause"]} rows={FAIL_REASONS} />
      <h3>Example</h3>
      <pre>{`curl -X POST $BASE/gwprocess/v4/api.php \\
  -d store_id=demostore001 -d 'store_passwd=demostore001@ssl' \\
  -d total_amount=100 -d currency=BDT -d tran_id=order1 \\
  -d success_url=https://your.app/success \\
  -d fail_url=https://your.app/fail \\
  -d cancel_url=https://your.app/cancel \\
  -d ipn_url=https://your.app/ipn \\
  -d value_a=customer42

{
  "status": "SUCCESS",
  "failedreason": "",
  "sessionkey": "q1Yqcc8sSc1T…",
  "redirectGatewayURL": "$BASE/checkout/eyJ0IjoicyIs…",
  "GatewayPageURL": "$BASE/checkout/eyJ0IjoicyIs…",
  "storeBanner": "",
  "storeLogo": "",
  "store_name": "Demo Store",
  "desc": [],
  "is_direct_pay_enable": "0"
}`}</pre>

      <h2 id="checkout">3. Checkout page</h2>
      <p>The <code>GatewayPageURL</code> opens a page with three tabs. A session that is changed or older than 1 hour shows "Session invalid or expired".</p>
      <h3>Test cards</h3>
      <Fields
        head={["Card number", "Result", "Method"]}
        rows={Object.entries(TEST_CARDS).map(([n, t]) => [n, t.outcome === "success" ? "VALID" : "FAILED", METHODS[t.method].card_type])}
      />
      <p>Any expiry date in the form MM/YY and any CVC of 3 or 4 digits. Every other card number is refused on the page.</p>
      <h3>Mobile banking and net banking</h3>
      <Fields
        head={["Method", "Tab", "card_type", "card_brand"]}
        rows={Object.values(METHODS).filter((m) => m.tab !== "cards").map((m) => [m.label, m.tab === "mobile" ? "Mobile banking" : "Net banking", m.card_type, m.card_brand])}
      />
      <p>"Pay" gives <code>VALID</code>, "Simulate a declined payment" gives <code>FAILED</code> on every tab, without a card. "Cancel and return to the merchant" gives <code>CANCELLED</code> on every tab.</p>

      <h2 id="result">4. Result fields (return and IPN)</h2>
      <p>
        The gateway sends the same fields two times, as a form POST: from its server to <code>ipn_url</code> (5 second
        limit, no retry), then from the customer's browser to the return URL. Your return URL must accept a POST from
        another site.
      </p>
      <Fields head={["Field", "Sent", "Description"]} rows={RESULT} />

      <h2 id="sign">5. Check verify_sign</h2>
      <p>The rule is the same as SSLCommerz. It proves that the gateway made the result with your store password.</p>
      <ol>
        <li>Take the fields named in <code>verify_key</code>.</li>
        <li>Add <code>store_passwd</code> with the md5 hash of your store password as its value.</li>
        <li>Sort the fields by name.</li>
        <li>Join them as <code>name=value</code> with <code>&amp;</code> between them.</li>
        <li>The md5 hash of that text must equal <code>verify_sign</code>.</li>
      </ol>
      <pre>{`import hashlib

def is_from_gateway(post, store_passwd):
    data = {k: post[k] for k in post["verify_key"].split(",")}
    data["store_passwd"] = hashlib.md5(store_passwd.encode()).hexdigest()
    text = "&".join(f"{k}={data[k]}" for k in sorted(data))
    return hashlib.md5(text.encode()).hexdigest() == post["verify_sign"]`}</pre>

      <h2 id="validate">6. Validate a payment</h2>
      <p><code>GET $BASE/validator/api/validationserverAPI.php</code></p>
      <h3>Query fields</h3>
      <Fields rows={VALIDATE_REQUEST} />
      <h3>Response fields (JSON)</h3>
      <Fields head={["Field", "Description"]} rows={VALIDATE_RESPONSE} />
      <h3>Errors</h3>
      <Fields
        head={["Answer", "Cause"]}
        rows={[
          ['{"status":"INVALID_TRANSACTION"}', "The val_id is wrong or changed, or it belongs to another store."],
          ['{"status":"FAILED","error":"Store Credential Error Or Store is De-active"}', "The store ID and password do not match."],
        ]}
      />
      <p>Compare <code>tran_id</code>, <code>amount</code> and <code>currency</code> in the answer with your own order before you deliver it.</p>
      <pre>{`curl -G $BASE/validator/api/validationserverAPI.php \\
  --data-urlencode "val_id=$VAL_ID" \\
  -d store_id=demostore001 --data-urlencode 'store_passwd=demostore001@ssl' -d format=json`}</pre>

      <h2 id="stores">7. Stores and settings</h2>
      <Fields
        head={["Item", "Where", "Description"]}
        rows={[
          ["stores.json", "Project root", "The list of stores that work: store_id, store_passwd, store_name. Deploy again after a change."],
          ["GATEWAY_SECRET", "Environment variable", "The key that signs the session key and val_id. Set a long random text. Without it the gateway uses a public default, and anyone can forge a session."],
        ]}
      />
      <p>A change of <code>GATEWAY_SECRET</code> makes every earlier session key and val_id invalid.</p>

      <h2 id="differences">8. Differences from SSLCommerz</h2>
      <Fields head={["Topic", "SSLCommerz sandbox", "MockPay"]} rows={DIFFERENCES} />
    </main>
  );
}
