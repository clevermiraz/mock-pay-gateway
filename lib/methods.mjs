// The checkout page shows /logos/<key>.png for each method.
// Plain data, shared by the checkout page (browser) and the pay route (server).
export const METHODS = {
  visa: { tab: "cards", label: "VISA", card_type: "VISA-Demo Bank", card_no: "411111XXXXXX1111", card_brand: "VISA" },
  master: { tab: "cards", label: "Mastercard", card_type: "MASTER-Demo Bank", card_no: "511111XXXXXX1111", card_brand: "MASTERCARD" },
  bkash: { tab: "mobile", label: "bKash", card_type: "BKASH-BKash", card_no: "", card_brand: "MOBILEBANKING" },
  nagad: { tab: "mobile", label: "Nagad", card_type: "NAGAD-Nagad", card_no: "", card_brand: "MOBILEBANKING" },
  rocket: { tab: "mobile", label: "Rocket", card_type: "DBBLMOBILEB-Dbbl Mobile Banking", card_no: "", card_brand: "MOBILEBANKING" },
  citytouch: { tab: "net", label: "City Touch", card_type: "CITYBANKIB-City Bank", card_no: "", card_brand: "IB" },
  nexus: { tab: "net", label: "DBBL Nexus", card_type: "DBBLNEXUS-Dbbl Nexus", card_no: "", card_brand: "IB" },
};

// The only card numbers the checkout accepts. The number never leaves the browser.
export const TEST_CARDS = {
  "4111111111111111": { method: "visa", outcome: "success" },
  "5111111111111111": { method: "master", outcome: "success" },
  "4000000000000002": { method: "visa", outcome: "failed" },
};
