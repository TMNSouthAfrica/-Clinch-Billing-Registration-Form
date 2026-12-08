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
