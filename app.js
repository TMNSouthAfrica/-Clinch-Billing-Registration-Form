(function () {
  "use strict";

  var DRAFT_KEY = "clinch-billing-draft-v1";
  var form = document.getElementById("billingForm");
  var submitBtn = document.getElementById("submitBtn");
  var formMsg = document.getElementById("formMsg");
  var sameAsMain = document.getElementById("sameAsMain");
  var config = window.CLINCH_FORM_CONFIG || { endpoint: "/api/submit" };

  document.getElementById("year").textContent = new Date().getFullYear();

  // Sticky header border on scroll
  var topbar = document.querySelector(".topbar");
  window.addEventListener("scroll", function () {
    topbar.classList.toggle("is-scrolled", window.scrollY > 8);
  }, { passive: true });

  // Start button focuses the first field after scrolling
  document.getElementById("startBtn").addEventListener("click", function () {
    setTimeout(function () { document.getElementById("companyName").focus({ preventScroll: true }); }, 450);
  });

  /* ---------- Helpers ---------- */
  function normalisePhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (d.indexOf("27") === 0 && d.length === 11) d = d.slice(2);
    if (d.charAt(0) === "0") d = d.slice(1);
    return d.length === 9 ? "+27" + d : null;
  }
  function prettyPhone(e164) {
    var d = e164.slice(3);
    return "+27 " + d.slice(0, 2) + " " + d.slice(2, 5) + " " + d.slice(5);
  }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var rules = {
    companyName: function (v) { return v.length >= 2 || "Please enter the company name for your invoice."; },
    vatNumber: function (v) {
      if (!v) return "Please enter your VAT number, or N/A if not VAT registered.";
      if (/^(n\/?a|none|not applicable)$/i.test(v)) return true;
      var d = v.replace(/\s/g, "");
      return /^4\d{9}$/.test(d) || "SA VAT numbers are 10 digits starting with 4 (or type N/A).";
    },
    mainName: function (v) { return /\S+\s+\S+/.test(v) || "Please enter both a name and surname."; },
    mainEmail: function (v) { return EMAIL_RE.test(v) || "Please enter a valid email address."; },
    mainPhone: function (v) { return !!normalisePhone(v) || "Please enter a valid SA mobile number, e.g. 082 123 4567."; },
    accName: function (v) { return /\S+\s+\S+/.test(v) || "Please enter both a name and surname."; },
    accEmail: function (v) { return EMAIL_RE.test(v) || "Please enter a valid email address."; },
    accPhone: function (v) { return !!normalisePhone(v) || "Please enter a valid SA phone number, e.g. 021 123 4567."; },
    street: function (v) { return v.length >= 3 || "Please enter your street address."; },
    city: function (v) { return v.length >= 2 || "Please enter your city."; },
    province: function (v) { return !!v || "Please select your province."; },
    postalCode: function (v) { return /^\d{4}$/.test(v) || "Postal codes are 4 digits."; }
  };
  var requiredIds = Object.keys(rules);

  function val(id) { return (document.getElementById(id).value || "").trim(); }
  function fieldOf(el) { return el.closest(".field"); }

  function validate(id, show) {
    var el = document.getElementById(id);
    var res = rules[id](val(id));
    var ok = res === true;
    var field = fieldOf(el);
    if (show) {
      field.classList.toggle("is-invalid", !ok);
      field.classList.toggle("is-valid", ok);
      field.querySelector(".error").textContent = ok ? "" : res;
      el.setAttribute("aria-invalid", ok ? "false" : "true");
    } else if (ok && field.classList.contains("is-invalid")) {
      field.classList.remove("is-invalid");
      field.classList.add("is-valid");
      field.querySelector(".error").textContent = "";
      el.setAttribute("aria-invalid", "false");
    }
    return ok;
  }

  /* ---------- Progress ---------- */
  var fill = document.getElementById("progressFill");
  var pct = document.getElementById("progressPct");
  function updateProgress() {
    var done = requiredIds.filter(function (id) { return rules[id](val(id)) === true; }).length;
    var p = Math.round((done / requiredIds.length) * 100);
    fill.style.width = p + "%";
    pct.textContent = p;
  }

  /* ---------- Same as main contact ---------- */
  var pairs = [["mainName", "accName"], ["mainEmail", "accEmail"], ["mainPhone", "accPhone"]];
  function syncAccounts() {
    if (!sameAsMain.checked) return;
    pairs.forEach(function (p) {
      document.getElementById(p[1]).value = document.getElementById(p[0]).value;
      if (val(p[1])) validate(p[1], true);
    });
  }
  sameAsMain.addEventListener("change", function () {
    pairs.forEach(function (p) { document.getElementById(p[1]).readOnly = sameAsMain.checked; });
    if (sameAsMain.checked) syncAccounts();
    updateProgress();
    saveDraft();
  });

  /* ---------- Draft autosave ---------- */
  function saveDraft() {
    try {
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "website") data[k] = v; });
      data._same = sameAsMain.checked;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) { /* storage unavailable */ }
  }
  function loadDraft() {
    try {
      var data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data) return;
      Object.keys(data).forEach(function (k) {
        var el = form.elements[k];
        if (el && typeof data[k] === "string") el.value = data[k];
      });
      if (data._same) { sameAsMain.checked = true; sameAsMain.dispatchEvent(new Event("change")); }
    } catch (e) { /* ignore */ }
  }

  /* ---------- Live validation ---------- */
  requiredIds.forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener("blur", function () { if (val(id)) validate(id, true); });
    el.addEventListener("input", function () { validate(id, false); });
    el.addEventListener("change", function () { validate(id, true); });
  });
  form.addEventListener("input", function () { formMsg.textContent = ""; syncAccounts(); updateProgress(); saveDraft(); });
  form.addEventListener("change", function () { updateProgress(); saveDraft(); });

  /* ---------- Submit ---------- */
  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle("is-loading", on);
    submitBtn.querySelector(".btn__text").textContent = on ? "Submitting…" : "Submit registration";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    formMsg.textContent = "";

    var firstBad = null;
    requiredIds.forEach(function (id) {
      if (!validate(id, true) && !firstBad) firstBad = document.getElementById(id);
    });
    if (firstBad) {
      formMsg.textContent = "Please fix the highlighted fields before submitting.";
      firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      firstBad.focus({ preventScroll: true });
      return;
    }

    var payload = {
      companyName: val("companyName"),
      vatNumber: val("vatNumber").replace(/\s/g, ""),
      mainName: val("mainName"),
      mainEmail: val("mainEmail").toLowerCase(),
      mainPhone: normalisePhone(val("mainPhone")),
      accName: val("accName"),
      accEmail: val("accEmail").toLowerCase(),
      accPhone: normalisePhone(val("accPhone")),
      street: val("street"),
      street2: val("street2"),
      city: val("city"),
      province: val("province"),
      postalCode: val("postalCode"),
      fullAddress: [val("street"), val("street2"), val("city"), val("province"), val("postalCode")].filter(Boolean).join(", "),
      formName: "Clinch Account & Billing Registration",
      submittedAt: new Date().toISOString()
    };

    // Honeypot: bots fill the hidden field. Show success but send nothing.
    if (val("website")) { showSuccess(payload); return; }

    setLoading(true);
    fetch(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (!res.ok || body.ok === false) throw new Error(body.error || "Request failed (" + res.status + ")");
          return body;
        });
      })
      .then(function () { showSuccess(payload); })
      .catch(function (err) {
        console.error("Clinch form: submission to " + config.endpoint + " failed:", err);
        formMsg.textContent = "Sorry, we couldn't submit your registration. Please try again in a moment.";
      })
      .finally(function () { setLoading(false); });
  });

  function showSuccess(p) {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    document.getElementById("successName").textContent = p.mainName.split(/\s+/)[0];
    document.getElementById("successEmail").textContent = p.accEmail;

    var rows = [
      ["Invoice name", p.companyName],
      ["VAT number", p.vatNumber],
      ["Main contact", p.mainName + " · " + prettyPhone(p.mainPhone)],
      ["Accounts contact", p.accName + " · " + prettyPhone(p.accPhone)],
      ["Billing address", [p.street, p.street2, p.city, p.province, p.postalCode].filter(Boolean).join(", ")]
    ];
    var dl = document.createElement("dl");
    rows.forEach(function (r) {
      var div = document.createElement("div");
      var dt = document.createElement("dt"); dt.textContent = r[0];
      var dd = document.createElement("dd"); dd.textContent = r[1];
      div.appendChild(dt); div.appendChild(dd); dl.appendChild(div);
    });
    var summary = document.getElementById("summary");
    summary.innerHTML = "";
    summary.appendChild(dl);

    form.hidden = true;
    document.querySelector(".progress").hidden = true;
    var s = document.getElementById("success");
    s.hidden = false;
    s.scrollIntoView({ behavior: "smooth", block: "start" });
    s.focus({ preventScroll: true });
  }

  loadDraft();
  requiredIds.forEach(function (id) { if (val(id)) validate(id, true); });
  updateProgress();
})();
