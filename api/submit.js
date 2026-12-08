// Serverless endpoint (Vercel-style Node function): POST /api/submit
// Creates an item on the "💶Clinch Billing Registration Form" monday.com board.
//
// Required environment variable:
//   MONDAY_API_TOKEN  – a monday.com API token with write access to the board
// Optional:
//   MONDAY_BOARD_ID   – defaults to 18430646257
//   MONDAY_GROUP_ID   – defaults to "topics" (the "New Forms" group)
//   ALLOWED_ORIGIN    – restrict CORS to your landing-page domain

const BOARD_ID = process.env.MONDAY_BOARD_ID || "18430646257";
const GROUP_ID = process.env.MONDAY_GROUP_ID || "topics";

// monday column IDs on the board
const COL = {
  status: "color_mm5garjf",
  companyName: "short_text8esnfa4s",
  vatNumber: "short_text79ilt0la",
  mainName: "short_texte2bxsy01",
  mainEmail: "emailkmedday1",
  mainPhone: "phonevtkrene0",
  accName: "short_textzhnawys6",
  accEmail: "emailv7vewjj8",
  accPhone: "phone2xi525j2",
  street: "short_textgs8ndtla",
  street2: "short_text3phlf3mq",
  city: "short_text85y0qhlo",
  province: "short_textqhtvk8on",
  postalCode: "short_textuf1mxkqk",
};

const REQUIRED = [
  "companyName", "vatNumber", "mainName", "mainEmail", "mainPhone",
  "accName", "accEmail", "accPhone", "street", "city", "province", "postalCode",
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+27\d{9}$/;

function clean(v, max = 200) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== "object") return res.status(400).json({ ok: false, error: "Invalid JSON" });

  // Honeypot: silently accept bots without creating an item
  if (clean(body.website)) return res.status(200).json({ ok: true });

  const d = {};
  for (const k of Object.keys(COL)) d[k] = clean(body[k]);

  const missing = REQUIRED.filter((k) => !d[k]);
  if (missing.length) return res.status(400).json({ ok: false, error: "Missing: " + missing.join(", ") });
  if (!EMAIL_RE.test(d.mainEmail) || !EMAIL_RE.test(d.accEmail))
    return res.status(400).json({ ok: false, error: "Invalid email" });
  if (!PHONE_RE.test(d.mainPhone) || !PHONE_RE.test(d.accPhone))
    return res.status(400).json({ ok: false, error: "Invalid phone" });

  const token = process.env.MONDAY_API_TOKEN;
  if (!token) return res.status(500).json({ ok: false, error: "Server not configured" });

  const columnValues = {
    [COL.status]: { label: "New Item Received" },
    [COL.companyName]: d.companyName,
    [COL.vatNumber]: d.vatNumber,
    [COL.mainName]: d.mainName,
    [COL.mainEmail]: { email: d.mainEmail, text: d.mainEmail },
    [COL.mainPhone]: { phone: d.mainPhone, countryShortName: "ZA" },
    [COL.accName]: d.accName,
    [COL.accEmail]: { email: d.accEmail, text: d.accEmail },
    [COL.accPhone]: { phone: d.accPhone, countryShortName: "ZA" },
    [COL.street]: d.street,
    [COL.street2]: d.street2,
    [COL.city]: d.city,
    [COL.province]: d.province,
    [COL.postalCode]: d.postalCode,
  };

  const query = `mutation ($board: ID!, $group: String!, $name: String!, $cols: JSON!) {
    create_item(board_id: $board, group_id: $group, item_name: $name, column_values: $cols, create_labels_if_missing: true) { id }
  }`;

  try {
    const r = await fetch("https://api.monday.com/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: token, "API-Version": "2024-10" },
      body: JSON.stringify({
        query,
        variables: { board: BOARD_ID, group: GROUP_ID, name: d.companyName, cols: JSON.stringify(columnValues) },
      }),
    });
    const json = await r.json();
    if (!r.ok || json.errors || json.error_message) {
      console.error("monday error", JSON.stringify(json));
      return res.status(502).json({ ok: false, error: "Could not save registration" });
    }
    return res.status(200).json({ ok: true, id: json.data.create_item.id });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ ok: false, error: "Could not save registration" });
  }
};
