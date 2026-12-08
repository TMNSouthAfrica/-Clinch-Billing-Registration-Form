// Where the form sends submissions.
// Default: the bundled serverless function at /api/submit, which creates an item
// on the "💶Clinch Billing Registration Form" monday.com board.
// You can point this at any webhook (Make, Zapier, Pabbly, n8n…) that accepts JSON.
window.CLINCH_FORM_CONFIG = {
  endpoint: "/api/submit"
};
