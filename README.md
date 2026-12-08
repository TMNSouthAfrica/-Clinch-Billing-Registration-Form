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
| `config.js` | The submission endpoint (defaults to `/api/submit`) |
| `api/submit.js` | Serverless function that creates an item on the monday board |
| `assets/` | Clinch logo and favicon |

The fields match the monday form one for one (company name, VAT number, main contact,
accounts contact, billing address). Extras: SA phone numbers saved as `+27…`,
VAT number check (10 digits starting with 4, or N/A), a province dropdown,
a progress bar, drafts saved in the browser, and a spam honeypot.

## Where submissions go

`api/submit.js` creates a new item on the **💶Clinch Billing Registration Form** board
(ID `18430646257`) in the **New Forms** group with Status **New Item Received**,
filling the same columns the monday form fills today.

## Deploy (Vercel)

1. Import this repo into Vercel (no build step, framework preset "Other").
2. Add the environment variable `MONDAY_API_TOKEN` (monday → Profile → Developers → API token).
   Optional: `ALLOWED_ORIGIN` (e.g. `https://register.clinchsa.co.za`), `MONDAY_BOARD_ID`, `MONDAY_GROUP_ID`.
3. Deploy, then point a subdomain at it.

To host the page anywhere else (Netlify, cPanel, etc.), upload the static files and set
`endpoint` in `config.js` to a webhook (Make, Zapier, Pabbly, n8n) that accepts JSON.

## Run locally

```bash
python3 -m http.server 8000
```
