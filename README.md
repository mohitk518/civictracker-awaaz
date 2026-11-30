# CivicTracker Awaaz 🗣️ — report civic problems just by speaking

**Theme:** Public infrastructure and civic services · Scaler × Wispr Flow “India Runs on Voice” (Round 2)

People in small Indian cities face overflowing drains, uncollected garbage, dead streetlights and burst pipes every week, but complaint portals expect English forms, logins and exact addresses. **CivicTracker Awaaz** lets anyone file and follow up a complaint **by voice, in Hindi, English or Hinglish**, without typing a word.

- **Built on our earlier project** [CivicTracker](https://github.com/mohitk518/civictracker-s-m) (live: https://civictracker-s-m.vercel.app), which has routing, deadlines and photo-proof closure behind forms. For this hackathon we wrote a new, focused **voice-first** prototype where speaking is the main way in.

## The voice flow (works end to end)
1. Tap the big mic and speak: *“Mahakal gate ke peeche wali gali mein teen din se naali overflow ho rahi hai.”*
2. Awaaz detects the **issue type** (garbage, drain, water, road, streetlight), **urgency** and the **spoken landmark** (“… ke peeche / ke paas / wali gali”).
3. It **reads back a confirmation by voice** and listens for *haan / na* (many variants: ji, theek hai, galat…). “Na” lets you say it again.
4. If an open complaint of the same type exists within 150 m, it asks if you want to **join it** — neighbours’ voices raise urgency instead of creating duplicates.
5. It creates an ID like `UJN-4821`, assigns a ward + department and a **deadline** (24h high / 72h medium / 7 days low) and **speaks the receipt**.
6. Ask anytime: *“Meri shikayat ka kya hua?”* — hear the status.
7. **Officer view**: mark “work started”; marking **Fixed requires an after-repair photo**.
8. The complaint closes **only when the citizen confirms by voice**: “Haan, kaam ho gaya”. “Na” reopens and escalates.
9. **Department scorecard** shows on-time fixes.

If a browser has no speech recognition, a “Type instead” fallback is always available. Category buttons appear if the speech is unclear.

## Run it (no keys needed)
```bash
docker compose up --build
# open http://localhost:8080  (use Chrome for voice input)
```
Without Docker: `npm install && npm run dev`. Tests: `npm test`.

No `.env` is required. `.env.example` lists optional future backend variables only.

## Tech
- Vanilla JS + Vite, served by nginx in Docker.
- **Speech-to-text:** browser Web Speech API (`hi-IN`, `en-IN`), no key, no cost.
- **Understanding:** rule-based Hindi/English/Hinglish keyword + landmark extraction (`src/nlu.js`, unit-tested). An LLM step is on the roadmap.
- **Text-to-speech:** browser `speechSynthesis` in the user’s language.
- **Data:** stored in the browser (localStorage) for the prototype. **Demo data is clearly labelled.** Production plan: sync to the CivicTracker Supabase backend.

## Honest limits
- Speech recognition quality depends on the browser (best in Chrome); Web Speech API may send audio to the browser vendor’s service.
- Ward assignment uses three demo wards; real ward boundaries come from municipal GIS data.
- Prototype data is per-browser; there is no shared server yet.

## Team SANT
Mohit Katara · Brajesh Meena — UEC Ujjain
