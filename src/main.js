import { understand, yesNo, isStatusQuery, isMeToo, CATEGORIES, DEADLINE_HOURS } from "./nlu.js";

const $ = (s) => document.querySelector(s);
const KEY = "awaaz.complaints.v1";
const WARDS = ["Ward 12 - Mahakal", "Ward 18 - Freeganj", "Ward 31 - Nanakheda"];
let lang = localStorage.getItem("awaaz.lang") || "hi-IN";
$("#lang").value = lang;

const T = {
  "hi-IN": {
    hint: "माइक दबाइए और अपनी शिकायत बोलिए", mic: "बोलकर शिकायत करें", listening: "सुन रहा हूं… बोलिए",
    youSaid: "आपने बताया", confirmQ: (c, l) => `आपने बताया: ${c}${l ? ", " + l : ""}. क्या ये सही है? हां या ना बोलिए.`,
    retry: "आवाज़ साफ़ नहीं आई, दोबारा बोलिए", correct: "ठीक है, सही शिकायत दोबारा बोलिए",
    whichCat: "क्या ये कूड़ा है, नाली है, पानी है, सड़क है या लाइट? बोलिए या बटन दबाइए.",
    dup: "इस जगह पर पहले से ऐसी शिकायत है. क्या आप भी इसमें जुड़ना चाहेंगे? हां या ना बोलिए.",
    joined: (id) => `आप शिकायत ${spellId(id)} में जुड़ गए. अब इसे ज़्यादा ज़रूरी माना जाएगा.`,
    receipt: (id, ward, dept, h) => `आपकी शिकायत ${spellId(id)} दर्ज हो गई. ${ward}, ${dept}. ${h} घंटे में काम होना चाहिए.`,
    none: "अभी आपकी कोई शिकायत नहीं है.", status: (c) => `शिकायत ${spellId(c.id)}: ${statusText(c.status, "hi-IN")}.`,
    closeQ: (id) => `शिकायत ${spellId(id)} पर काम पूरा बताया गया है. क्या काम हो गया? हां या ना बोलिए.`,
    closed: "धन्यवाद. शिकायत बंद कर दी गई.", reopened: "शिकायत दोबारा खोल दी गई और ऊपर भेजी गई.",
    yes: "हां", no: "ना", speakAgain: "फिर से बोलें", loc: "जगह",
  },
  "en-IN": {
    hint: "Tap the mic and speak your complaint", mic: "Speak your complaint", listening: "Listening… please speak",
    youSaid: "You said", confirmQ: (c, l) => `You reported: ${c}${l ? ", " + l : ""}. Is this correct? Say yes or no.`,
    retry: "Could not hear clearly, please speak again", correct: "Okay, please say the complaint again",
    whichCat: "Is it garbage, drain, water, road or streetlight? Say it or tap a button.",
    dup: "There is already a similar complaint here. Do you want to join it? Say yes or no.",
    joined: (id) => `You joined complaint ${spellId(id)}. It is now marked more urgent.`,
    receipt: (id, ward, dept, h) => `Your complaint ${spellId(id)} is registered. ${ward}, ${dept}. It should be fixed within ${h} hours.`,
    none: "You have no complaints yet.", status: (c) => `Complaint ${spellId(c.id)}: ${statusText(c.status, "en-IN")}.`,
    closeQ: (id) => `Complaint ${spellId(id)} is marked fixed. Is the work done? Say yes or no.`,
    closed: "Thank you. The complaint is closed.", reopened: "The complaint is reopened and escalated.",
    yes: "Yes", no: "No", speakAgain: "Speak again", loc: "Location",
  },
};
const tx = () => T[lang];
const STATUS = { open: ["दर्ज", "Registered"], progress: ["काम चल रहा है", "Work in progress"], fixed: ["काम पूरा बताया गया, आपकी पुष्टि बाकी", "Marked fixed, waiting for your confirmation"], closed: ["बंद (नागरिक ने पुष्टि की)", "Closed (citizen confirmed)"], escalated: ["दोबारा खोली गई, ऊपर भेजी गई", "Reopened and escalated"] };
const statusText = (s, l) => STATUS[s][l === "hi-IN" ? 0 : 1];
function spellId(id) { return id.replace(/-/, " ").split("").join(" "); }

// ---------- storage ----------
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
function seed() {
  if (load().length) return;
  const now = Date.now(), h = 3600e3;
  save([
    { id: "UJN-0101", demo: true, category: "garbage", urgency: "medium", landmark: "Freeganj tower ke paas", ward: WARDS[1], transcript: "Freeganj tower ke paas do din se kooda nahi utha", status: "closed", created: now - 90 * h, deadline: now - 18 * h, closedAt: now - 30 * h, supporters: 2, lat: 23.180, lng: 75.783, mine: false },
    { id: "UJN-0102", demo: true, category: "streetlight", urgency: "high", landmark: "Nanakheda bus stand ke saamne", ward: WARDS[2], transcript: "Nanakheda bus stand ke saamne light band hai, andhera rehta hai", status: "progress", created: now - 20 * h, deadline: now + 4 * h, supporters: 4, lat: 23.150, lng: 75.790, mine: false },
    { id: "UJN-0103", demo: true, category: "road", urgency: "low", landmark: "", ward: WARDS[0], transcript: "Road pe bada gaddha hai", status: "escalated", created: now - 200 * h, deadline: now - 32 * h, supporters: 1, lat: 23.182, lng: 75.768, mine: false },
  ]);
}
seed();

// ---------- voice ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function speak(text) {
  return new Promise((res) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = 0.95;
      const v = speechSynthesis.getVoices().find((x) => x.lang === lang) || speechSynthesis.getVoices().find((x) => x.lang.startsWith(lang.slice(0, 2)));
      if (v) u.voice = v;
      u.onend = res; u.onerror = res;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      setTimeout(res, 12000);
    } catch { res(); }
  });
}
function listen() {
  return new Promise((resolve) => {
    if (!SR) { $("#fallback").classList.remove("hidden"); resolve(null); return; }
    const r = new SR(); r.lang = lang; r.interimResults = true; r.maxAlternatives = 1;
    let finalText = "", done = false;
    const mic = $("#mic"); mic.classList.add("listening"); $("#micLabel").textContent = tx().listening;
    const bar = $("#level i"); let pulse = setInterval(() => { bar.style.width = `${20 + Math.random() * 80}%`; }, 120);
    const finish = () => { if (done) return; done = true; clearInterval(pulse); bar.style.width = "0"; mic.classList.remove("listening"); $("#micLabel").textContent = tx().mic; resolve(finalText.trim() || null); };
    r.onresult = (e) => { let s = ""; for (const res of e.results) s += res[0].transcript + " "; finalText = s; showTranscript(s); };
    r.onerror = finish; r.onend = finish;
    try { r.start(); } catch { finish(); }
    setTimeout(() => { try { r.stop(); } catch {} }, 15000);
  });
}
async function ask(question) {
  if (!SR) { await speak(question); return new Promise(() => {}); }
  for (let i = 0; i < 3; i++) {
    await speak(question);
    const a = await listen();
    const yn = yesNo(a || "");
    if (yn !== "unknown") return yn;
    if (a === null && !SR) return null;
    await speak(tx().retry);
  }
  return null;
}
function showTranscript(s) { const el = $("#transcript"); el.classList.remove("hidden"); el.innerHTML = `<b>${tx().youSaid}:</b> “${escapeHtml(s)}”`; }
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const catLabel = (k) => (CATEGORIES[k] ? CATEGORIES[k][lang === "hi-IN" ? "hi" : "en"] : (lang === "hi-IN" ? "अन्य" : "Other"));

// ---------- citizen flow ----------
function getLocation() {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { timeout: 6000 });
  });
}
const dist = (a, b) => { const R = 6371e3, r = Math.PI / 180; const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

function flowCard(html) { const f = $("#flow"); f.classList.remove("hidden"); f.innerHTML = html; }
function yesNoButtons(onYes, onNo) {
  return `<div class="row"><button class="btn yes" id="yBtn">${tx().yes}</button><button class="btn no" id="nBtn">${tx().no}</button></div>`;
}

let busy = false;
async function startFlow(text) {
  if (busy) return; busy = true;
  try {
    if (text == null) text = await listen();
    if (!text) { if (SR) await speak(tx().retry); return; }
    showTranscript(text);
    if (isStatusQuery(text)) return await statusFlow();
    let u = understand(text);
    if (u.category === "other") {
      flowCard(`<p>${tx().whichCat}</p><div class="row">${Object.keys(CATEGORIES).map((k) => `<button class="btn ghost cat" data-k="${k}">${catLabel(k)}</button>`).join("")}</div>`);
      const picked = await new Promise(async (res) => {
        document.querySelectorAll(".cat").forEach((b) => (b.onclick = () => res(b.dataset.k)));
        await speak(tx().whichCat);
        const a = await listen(); if (a) { const k = understand(a).category; if (k !== "other") res(k); }
      });
      u = { ...u, category: picked };
    }
    flowCard(`<p><span class="pill">${catLabel(u.category)}</span> <span class="pill ${u.urgency}">${u.urgency}</span></p>
      <p><b>${tx().loc}:</b> ${escapeHtml(u.landmark || "GPS")}</p><p>${tx().confirmQ(catLabel(u.category), u.landmark)}</p>${yesNoButtons()}`);
    const ans = await Promise.race([ask(tx().confirmQ(catLabel(u.category), u.landmark)), btnAnswer()]);
    if (ans !== "yes") { await speak(tx().correct); $("#flow").classList.add("hidden"); busy = false; return startFlow(); }
    const pos = (await getLocation()) || { lat: 23.1793 + (Math.random() - 0.5) * 0.02, lng: 75.7849 + (Math.random() - 0.5) * 0.02, approx: true };
    const all = load();
    const dup = all.find((c) => c.category === u.category && !["closed"].includes(c.status) && dist(c, pos) < 150);
    if (dup) {
      flowCard(`<p>${tx().dup}</p><p class="small">${dup.id}: ${escapeHtml(dup.transcript)}</p>${yesNoButtons()}`);
      const j = await Promise.race([ask(tx().dup), btnAnswer()]);
      if (j === "yes") { dup.supporters = (dup.supporters || 1) + 1; if (dup.urgency !== "high") dup.urgency = dup.supporters >= 3 ? "high" : "medium"; dup.mine = true; save(all); render(); flowCard(`<p>✅ ${tx().joined(dup.id)}</p>`); await speak(tx().joined(dup.id)); return; }
    }
    const id = `UJN-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const ward = WARDS[Math.abs(Math.round(pos.lat * 1000 + pos.lng * 1000)) % WARDS.length];
    const hrs = DEADLINE_HOURS[u.urgency];
    const c = { id, category: u.category, urgency: u.urgency, landmark: u.landmark, transcript: u.transcript, ward, status: "open", created: Date.now(), deadline: Date.now() + hrs * 3600e3, supporters: 1, lat: pos.lat, lng: pos.lng, approxLocation: !!pos.approx, mine: true, lang };
    all.unshift(c); save(all); render();
    const dept = CATEGORIES[u.category].dept;
    flowCard(`<h3>✅ ${id}</h3><p>${escapeHtml(ward)} · ${dept}</p><p>⏱ ${hrs}h</p>`);
    await speak(tx().receipt(id, ward, dept, hrs));
  } finally { busy = false; }
}
function btnAnswer() {
  return new Promise((res) => setTimeout(() => {
    const y = $("#yBtn"), n = $("#nBtn");
    if (y) y.onclick = () => { speechSynthesis.cancel(); res("yes"); };
    if (n) n.onclick = () => { speechSynthesis.cancel(); res("no"); };
  }, 0));
}
async function statusFlow() {
  const mine = load().filter((c) => c.mine);
  if (!mine.length) { flowCard(`<p>${tx().none}</p>`); return speak(tx().none); }
  const fixed = mine.find((c) => c.status === "fixed");
  if (fixed) return confirmFix(fixed);
  const lines = mine.slice(0, 3).map((c) => tx().status(c));
  flowCard(lines.map((l) => `<p>${l}</p>`).join(""));
  for (const l of lines) await speak(l);
}
async function confirmFix(c) {
  flowCard(`<p>${tx().closeQ(c.id)}</p>${c.photo ? `<img src="${c.photo}" alt="after repair" style="max-width:100%;border-radius:12px"/>` : ""}${yesNoButtons()}`);
  const a = await Promise.race([ask(tx().closeQ(c.id)), btnAnswer()]);
  const all = load(); const x = all.find((k) => k.id === c.id);
  if (a === "yes") { x.status = "closed"; x.closedAt = Date.now(); save(all); render(); flowCard(`<p>✅ ${tx().closed}</p>`); await speak(tx().closed); }
  else if (a === "no") { x.status = "escalated"; save(all); render(); flowCard(`<p>⚠️ ${tx().reopened}</p>`); await speak(tx().reopened); }
}

// ---------- render ----------
function itemHtml(c, officer) {
  const due = c.deadline - Date.now(); const late = due < 0 && c.status !== "closed";
  return `<div class="item"><h4>${c.id} · ${catLabel(c.category)} ${c.demo ? '<span class="pill demo">Demo data</span>' : ""}</h4>
    <div><span class="pill ${c.urgency}">${c.urgency}</span><span class="pill">${statusText(c.status, lang)}</span>${c.supporters > 1 ? `<span class="pill">👥 ${c.supporters}</span>` : ""}${late ? '<span class="pill high">overdue</span>' : ""}</div>
    <p class="small">“${escapeHtml(c.transcript)}”<br/>${escapeHtml(c.ward)} · ${CATEGORIES[c.category]?.dept || ""}${c.landmark ? " · " + escapeHtml(c.landmark) : ""}</p>
    ${officer && !["closed", "fixed"].includes(c.status) ? `<div class="row"><button class="btn ghost" data-act="progress" data-id="${c.id}">Work started</button><label class="btn yes">Fixed + photo<input type="file" accept="image/*" capture="environment" data-act="fixed" data-id="${c.id}" hidden/></label></div>` : ""}</div>`;
}
function render() {
  const all = load();
  const mine = all.filter((c) => c.mine);
  $("#mine").innerHTML = mine.length ? mine.map((c) => itemHtml(c)).join("") : `<p class="small">${tx().none}</p>`;
  $("#officerList").innerHTML = all.map((c) => itemHtml(c, true)).join("");
  const rows = {};
  for (const c of all) { const d = CATEGORIES[c.category]?.dept || "Other"; rows[d] ??= { total: 0, closed: 0, onTime: 0 }; rows[d].total++; if (c.status === "closed") { rows[d].closed++; if ((c.closedAt || 0) <= c.deadline) rows[d].onTime++; } }
  $("#scoreTable").innerHTML = `<table><tr><th>Department</th><th>Total</th><th>Closed</th><th>On time</th></tr>${Object.entries(rows).map(([d, r]) => `<tr><td>${d}</td><td>${r.total}</td><td>${r.closed}</td><td>${r.closed ? Math.round((r.onTime / r.closed) * 100) + "%" : "-"}</td></tr>`).join("")}</table><p class="small">Includes clearly marked demo data.</p>`;
  $("#hint").textContent = tx().hint; $("#micLabel").textContent = tx().mic;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act='progress']"); if (!b) return;
  const all = load(); const c = all.find((k) => k.id === b.dataset.id); c.status = "progress"; save(all); render();
});
document.addEventListener("change", (e) => {
  const inp = e.target.closest("input[data-act='fixed']"); if (!inp || !inp.files[0]) return;
  const rd = new FileReader();
  rd.onload = () => { const img = new Image(); img.onload = () => { const cv = document.createElement("canvas"); const s = Math.min(1, 480 / img.width); cv.width = img.width * s; cv.height = img.height * s; cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); const all = load(); const c = all.find((k) => k.id === inp.dataset.id); c.status = "fixed"; c.photo = cv.toDataURL("image/jpeg", 0.6); save(all); render(); }; img.src = rd.result; };
  rd.readAsDataURL(inp.files[0]);
});
document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => { document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active")); t.classList.add("active"); document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden")); $("#" + t.dataset.view).classList.remove("hidden"); render(); }));
$("#lang").onchange = (e) => { lang = e.target.value; localStorage.setItem("awaaz.lang", lang); render(); };
$("#mic").onclick = () => startFlow();
$("#typedGo").onclick = () => { const v = $("#typed").value; $("#typed").value = ""; startFlow(v); };
if (!SR) $("#fallback").classList.remove("hidden");
$("#typeToggle").onclick = () => $("#fallback").classList.toggle("hidden");
speechSynthesis?.getVoices?.();
render();
