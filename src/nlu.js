// Rule-based understanding of a spoken civic complaint (Hindi, English, Hinglish).
// Runs fully in the browser, needs no API key.

export const CATEGORIES = {
  garbage: { hi: "कूड़ा / सफ़ाई", en: "Garbage / sanitation", dept: "Safai Vibhag (Sanitation)",
    words: ["kooda", "kuda", "kachra", "kachara", "garbage", "trash", "waste", "dustbin", "safai", "gandagi",
      "कूड़ा", "कुड़ा", "कचरा", "गंदगी", "सफाई", "सफ़ाई", "कूड़े", "कचरे"] },
  drain: { hi: "नाली / सीवर", en: "Drain / sewer", dept: "Sewerage & Drainage",
    words: ["naali", "nali", "nala", "naala", "drain", "sewer", "gutter", "overflow", "chamber", "badboo",
      "नाली", "नाला", "सीवर", "गटर", "ओवरफ्लो", "बदबू", "चैंबर"] },
  water: { hi: "पानी की सप्लाई / लीकेज", en: "Water supply / leak", dept: "Jal Vibhag (Water Works)",
    words: ["paani", "pani", "water", "pipe", "leak", "leakage", "supply", "nal ", "tanki", "jal",
      "पानी", "पाइप", "लीक", "सप्लाई", "नल", "टंकी", "जल"] },
  road: { hi: "सड़क / गड्ढा", en: "Road / pothole", dept: "PWD / Roads",
    words: ["sadak", "sadka", "road", "gaddha", "gadda", "gadhe", "pothole", "toot", "tooti", "footpath",
      "सड़क", "सडक", "गड्ढा", "गड्ढे", "गड्डा", "टूटी", "फुटपाथ"] },
  streetlight: { hi: "स्ट्रीट लाइट / बिजली", en: "Streetlight / electricity", dept: "Electrical (Street Lighting)",
    words: ["light", "batti", "streetlight", "street light", "andhera", "bijli", "khamba", "pole", "taar", "current",
      "लाइट", "बत्ती", "अंधेरा", "बिजली", "खंभा", "तार", "करंट"] },
};

const HIGH = ["accident", "current", "karant", "taar gira", "khatra", "danger", "bachcha", "bachche", "school",
  "hospital", "paani bhar", "bhar gaya", "flood", "aag", "fire", "girne", "khula chamber",
  "करंट", "खतरा", "बच्चा", "बच्चे", "स्कूल", "अस्पताल", "भर गया", "आग", "तार गिरा", "दुर्घटना"];
const MEDIUM = ["din se", "dino se", "hafte", "week", "days", "badboo", "smell", "bahut",
  "दिन से", "दिनों से", "हफ्ते", "बदबू", "बहुत"];

const LANDMARK_RE = /([\p{L}\p{M}\s\d]{2,60}?)\s+(ke paas|ke pass|ke peeche|ke piche|ke saamne|ke samne|ke bagal|ke baju|ke andar|wali gali|vali gali|near|behind|opposite|next to|in front of|के पास|के पीछे|के सामने|के बगल|वाली गली|के अंदर)/iu;

const YES = ["haan", "han", "ha", "haa", "ji", "jee", "yes", "yeah", "sahi", "theek", "thik", "ok", "okay", "bilkul",
  "हां", "हाँ", "जी", "सही", "ठीक", "बिल्कुल"];
const NO = ["na", "nahi", "nahin", "nai", "no", "galat", "wrong", "नहीं", "ना", "गलत", "नही"];

const norm = (s) => ` ${String(s || "").toLowerCase().replace(/[.,!?।"'()]/g, " ").replace(/\s+/g, " ").trim()} `;

export function understand(text) {
  const t = norm(text);
  let best = "other", bestScore = 0;
  for (const [key, c] of Object.entries(CATEGORIES)) {
    const score = c.words.reduce((n, w) => n + (t.includes(w.toLowerCase()) ? 1 : 0), 0);
    if (score > bestScore) { best = key; bestScore = score; }
  }
  let urgency = "low";
  if (HIGH.some((w) => t.includes(w.toLowerCase()))) urgency = "high";
  else if (MEDIUM.some((w) => t.includes(w.toLowerCase())) || /\b\d+\s*(din|days|दिन)/.test(t)) urgency = "medium";
  const m = String(text || "").match(LANDMARK_RE);
  const landmark = m ? `${m[1].trim()} ${m[2]}`.trim() : "";
  const confidence = bestScore >= 2 ? "high" : bestScore === 1 ? "medium" : "low";
  return { category: best, urgency, landmark, confidence, transcript: String(text || "").trim() };
}

export function yesNo(text) {
  const t = norm(text);
  const hasNo = NO.some((w) => t.includes(` ${w.toLowerCase()} `));
  const hasYes = YES.some((w) => t.includes(` ${w.toLowerCase()} `));
  if (hasNo && !hasYes) return "no";
  if (hasYes && !hasNo) return "yes";
  if (hasYes && hasNo) return t.indexOf(" nahi ") > -1 || t.indexOf(" नहीं ") > -1 ? "no" : "yes";
  return "unknown";
}

export function isStatusQuery(text) {
  const t = norm(text);
  return /(kya hua|status|kahan tak|kab tak|क्या हुआ|स्टेटस|कहां तक|कब तक|meri shikayat|मेरी शिकायत)/.test(t);
}

export function isMeToo(text) {
  const t = norm(text);
  return /(mere ghar ke paas bhi|mere yahan bhi|me too|hamare yahan bhi|मेरे घर के पास भी|मेरे यहां भी|हमारे यहां भी)/.test(t);
}

export const DEADLINE_HOURS = { high: 24, medium: 72, low: 168 };
