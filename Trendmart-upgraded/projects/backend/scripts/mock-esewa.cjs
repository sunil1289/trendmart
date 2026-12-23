// LOCAL TESTING ONLY. No real payment happens.
const express = require("express");
const crypto = require("crypto");
const app = express();
app.use(express.urlencoded({ extended: false }));

const SECRET = "8gBm/:&EnhH.1/q"; // test key only
const orders = new Map();
const sign = (s) =>
  crypto.createHmac("sha256", SECRET).update(s).digest("base64");
const message = (obj, names) =>
  names
    .split(",")
    .map((f) => `${f}=${obj[f]}`)
    .join(",");

app.post("/api/epay/main/v2/form", (req, res) => {
  const b = req.body;
  if (sign(message(b, b.signed_field_names)) !== b.signature) {
    return res.status(400).send("Invalid signature");
  }
  const id = crypto.randomUUID();
  orders.set(id, { ...b, status: "PENDING" });
  res.send(`<h2>Fake eSewa: Rs. ${Number(b.total_amount)}</h2>
    <a href="/finish/${id}/ok">Pay (success)</a> | <a href="/finish/${id}/fail">Cancel</a>`);
});

app.get("/finish/:id/:result", (req, res) => {
  const o = orders.get(req.params.id);
  if (!o) return res.status(404).send("Not found");
  if (req.params.result !== "ok") {
    o.status = "CANCELED";
    return res.redirect(o.failure_url);
  }
  o.status = "COMPLETE";
  const data = {
    transaction_code: "MOCK123",
    status: "COMPLETE",
    total_amount: o.total_amount,
    transaction_uuid: o.transaction_uuid,
    product_code: o.product_code,
    signed_field_names:
      "transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names",
  };
  data.signature = sign(message(data, data.signed_field_names));
  const url = new URL(o.success_url);
  url.searchParams.set(
    "data",
    Buffer.from(JSON.stringify(data)).toString("base64"),
  );
  res.redirect(url.toString());
});

app.get("/api/epay/transaction/status/", (req, res) => {
  const o = [...orders.values()].find(
    (x) => x.transaction_uuid === req.query.transaction_uuid,
  );
  res.json({
    ...req.query,
    status: o ? o.status : "NOT_FOUND",
    ref_id: o?.status === "COMPLETE" ? "MOCK123" : null,
  });
});

app.listen(4000, "127.0.0.1", () =>
  console.log("Fake eSewa on http://localhost:4000"),
);
