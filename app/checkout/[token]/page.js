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
          <>
            <div className="head">
              <span className="brand">MockPay</span>
              <h1>{store.store_name}</h1>
              <p>Order {session.tran_id}{session.product_name ? ` · ${session.product_name}` : ""}</p>
            </div>
            <Checkout token={decodeURIComponent(token)} amount={session.total_amount} currency={session.currency} />
          </>
        ) : (
          <div className="head">
            <h1>Session invalid or expired</h1>
            <p>Create a new payment session.</p>
          </div>
        )}
      </div>
    </main>
  );
}
