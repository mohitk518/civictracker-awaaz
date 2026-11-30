import { test } from "node:test";
import assert from "node:assert/strict";
import { understand, yesNo, isStatusQuery, isMeToo } from "../src/nlu.js";

test("Hinglish drain complaint with landmark and urgency", () => {
  const u = understand("Mahakal gate ke peeche wali gali mein teen din se naali overflow ho rahi hai");
  assert.equal(u.category, "drain");
  assert.equal(u.urgency, "medium");
  assert.match(u.landmark, /ke peeche/);
});
test("Devanagari garbage complaint", () => {
  assert.equal(understand("हमारे मोहल्ले में कूड़ा नहीं उठा, बहुत गंदगी है").category, "garbage");
});
test("English streetlight high urgency", () => {
  const u = understand("Street light pole has a loose wire, current is coming, danger for children near school");
  assert.equal(u.category, "streetlight");
  assert.equal(u.urgency, "high");
});
test("unknown category", () => { assert.equal(understand("kuch problem hai").category, "other"); });
test("yes / no variants", () => {
  for (const y of ["haan", "हां सही है", "ji theek hai", "yes"]) assert.equal(yesNo(y), "yes", y);
  for (const n of ["nahi", "ना", "no this is wrong", "galat hai"]) assert.equal(yesNo(n), "no", n);
  assert.equal(yesNo("pata nahi kya"), "no");
  assert.equal(yesNo("hmm"), "unknown");
});
test("status and me-too intents", () => {
  assert.ok(isStatusQuery("meri shikayat ka kya hua"));
  assert.ok(isStatusQuery("मेरी शिकायत का क्या हुआ?"));
  assert.ok(isMeToo("mere ghar ke paas bhi"));
});
