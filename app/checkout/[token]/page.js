import { verify } from "@/lib/gateway.mjs";
import { storeById } from "@/lib/stores.mjs";
import Checkout from "./Checkout";

export default async function CheckoutPage({ params }) {
  const { token } = await params;
  const session = verify("s", decodeURIComponent(token));
  const store = session && storeById(session.store_id);
  return (
    <main className="wrap">
      <div className="card">
        <p className="demo-note">Demo gateway. No real payment. Use the test cards only.</p>
        {store ? (
          <Checkout
            token={decodeURIComponent(token)}
            store={store.store_name}
            tran={session.tran_id}
            product={session.product_name || ""}
            amount={session.total_amount}
            currency={session.currency}
          />
        ) : (
          <div className="invalid">
            <h1>Session invalid or expired</h1>
            <p>Create a new payment session.</p>
          </div>
        )}
        <p className="foot">Powered by <b>MockPay</b> · demo gateway, not a real payment service</p>
      </div>
    </main>
  );
}
