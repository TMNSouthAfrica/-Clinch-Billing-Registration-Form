# Clinch – Account & Billing Registration Form

A branded landing page that replaces the monday.com WorkForm
"Account & Billing Registration Form", styled to the Clinch CI
(navy `#001F3F`, green `#00E676 → #00C757`, sky blue `#33B5FF`, Nunito + Outfit).

## What's in it

| File | Purpose |
| --- | --- |
| `index.html` | Landing page: intro ("Let's Get Started"), the form, and the thank-you screen |
| `styles.css` | Clinch brand styles, responsive down to mobile |
| `app.js` | Validation, progress bar, "same as main contact", draft autosave, submission |
| `config.js` | The submission endpoint (the Pabbly Connect webhook) |
| `assets/` | Clinch logo and favicon |

The fields match the monday form one for one (company name, VAT number, main contact,
accounts contact, billing address). Extras: SA phone numbers saved as `+27…`,
VAT number check (10 digits starting with 4, or N/A), a province dropdown,
a progress bar, drafts saved in the browser, and a spam honeypot.

## Where submissions go

On submit, the browser POSTs the answers as JSON to the Pabbly Connect webhook set in
`config.js`. Map the fields in Pabbly to your next steps (for example, creating an item on
the 💶Clinch Billing Registration Form monday board).

Example payload:

```json
{
  "companyName": "Acme Trading (Pty) Ltd",
  "vatNumber": "4123456789",
  "mainName": "Thandi Mokoena",
  "mainEmail": "thandi@acme.co.za",
  "mainPhone": "+27821234567",
  "accName": "Sipho Dlamini",
  "accEmail": "accounts@acme.co.za",
  "accPhone": "+27211234567",
  "street": "12 Long Street",
  "street2": "Unit 4",
  "city": "Cape Town",
  "province": "Western Cape",
  "postalCode": "8001",
  "fullAddress": "12 Long Street, Unit 4, Cape Town, Western Cape, 8001",
  "formName": "Clinch Account & Billing Registration",
  "submittedAt": "2026-12-08T10:11:00.803Z"
}
```

## Deploy

It's a static site with no build step and no secrets: upload the files to any host
(Vercel, Netlify, cPanel, GitHub Pages) and point a subdomain at it.

## Run locally

```bash
python3 -m http.server 8000
```

---

# Clinch – Platform Configuration Form (`/platform-configuration/`)

A second landing page that replaces the monday.com WorkForm "Clinch Platform Configuration Form".
The folder is self-contained (its own copy of `styles.css` and `assets/`, plus `platform.css`), so it
can be deployed on its own: in Vercel, set the project's **Root Directory** to `platform-configuration`.

| File | Purpose |
| --- | --- |
| `platform-configuration/index.html` | Intro, the form, and the thank-you screen |
| `platform-configuration/platform.css` | Extra styles: website field, WhatsApp choices, logo upload with circular preview |
| `platform-configuration/app.js` | Validation, progress bar, draft autosave, logo handling, submission |
| `platform-configuration/config.js` | The Pabbly Connect webhook for this form |

Questions (same order as the monday form): Company Name, Main Business Contact Name & Surname,
Email of Main Business Contact, Website Address, Sales display name, Sales contact number,
Support display name, Support contact number, "Are you currently using either of these two
numbers on WhatsApp?", Company Logo.

Checks: SA numbers saved as `+27…`, Support number must differ from the Sales number, website
gets `https://` added, logo must be PNG/JPG/WEBP under 10 MB (warns if not square or under 640 × 640).
Images over 1.5 MB (and all WEBP files) are scaled to at most 1024 px before sending.

Example payload (logo sent as base64 inside the JSON):

```json
{
  "companyName": "Acme Trading (Pty) Ltd",
  "contactName": "Thandi Mokoena",
  "contactEmail": "thandi@acme.co.za",
  "website": "https://www.acme.co.za",
  "salesDisplayName": "Acme Store",
  "salesNumber": "+27211234567",
  "supportDisplayName": "Acme Help",
  "supportNumber": "+27825551234",
  "whatsappUsage": "Sales number",
  "whatsappNotes": "On the WhatsApp Business app",
  "whatsappAnswer": "Sales number – On the WhatsApp Business app",
  "logoFileName": "logo.png",
  "logoMimeType": "image/png",
  "logoWidth": 800,
  "logoHeight": 600,
  "logoBase64": "iVBORw0KGgoAAAANSUhEUg…",
  "formName": "Clinch Platform Configuration",
  "submittedAt": "2026-12-08T11:03:06.893Z"
}
```

`whatsappUsage` is one of `Sales number`, `Support number`, `Both numbers`, `Neither number`, or empty.
In Pabbly, turn `logoBase64` into a file (e.g. with a Code/File step) before uploading it to monday.com.
