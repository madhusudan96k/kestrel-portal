// Run with the server already started: npm start (in another terminal), then npm test
const test = require("node:test");
const assert = require("node:assert");
const B = process.env.BASE || "http://localhost:3000";
const JSONH = { "Content-Type": "application/json" };
const post = b => fetch(B + "/api/enquiries", { method: "POST", headers: JSONH, body: JSON.stringify(b) });
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const ok = { name: "Asha Patil", phone: "9822012345", email: "", service: "Pest control", preferredDate: tomorrow, message: "Cockroaches in the kitchen, need treatment." };

test("health reports database connected", async () => {
  assert.equal((await (await fetch(B + "/api/health")).json()).db, true);
});
test("valid enquiry is stored and trackable without leaking contact data", async () => {
  const r = await post(ok); assert.equal(r.status, 201);
  const { ref } = await r.json(); assert.match(ref, /^KS-\d{4}$/);
  const t = await fetch(`${B}/api/enquiries/${ref}`); assert.equal(t.status, 200);
  const j = await t.json(); assert.equal(j.name, "Asha"); assert.equal(j.phone, undefined); assert.equal(j.email, undefined);
});
test("invalid phone rejected", async () => assert.equal((await post({ ...ok, phone: "12345" })).status, 400));
test("past date rejected", async () => assert.equal((await post({ ...ok, preferredDate: "2020-01-01" })).status, 400));
test("short message rejected", async () => assert.equal((await post({ ...ok, message: "too short" })).status, 400));
test("unknown service rejected", async () => assert.equal((await post({ ...ok, service: "Rocket repair" })).status, 400));
test("NoSQL operator injection rejected", async () => assert.equal((await post({ ...ok, name: { $gt: "" } })).status, 400));
test("unknown reference returns 404", async () => assert.equal((await fetch(B + "/api/enquiries/KS-0000")).status, 404));
test("malformed reference returns 400", async () => assert.equal((await fetch(B + "/api/enquiries/abc")).status, 400));
test("status update without key returns 401", async () => {
  const r = await fetch(B + "/api/enquiries/KS-1042/status", { method: "PATCH", headers: JSONH, body: JSON.stringify({ status: 3 }) });
  assert.equal(r.status, 401);
});
