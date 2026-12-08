(function () {
  "use strict";

  var DRAFT_KEY = "clinch-platform-draft-v1";
  var MAX_FILE_BYTES = 10 * 1024 * 1024;   // largest file a user may pick
  var MAX_SEND_BYTES = 1.5 * 1024 * 1024;  // larger images are scaled down before sending
  var MAX_SEND_SIDE = 1024;                // ...to at most this many pixels per side

  var form = document.getElementById("platformForm");
  var submitBtn = document.getElementById("submitBtn");
  var formMsg = document.getElementById("formMsg");
  var config = window.CLINCH_PLATFORM_CONFIG || { endpoint: "" };

  document.getElementById("year").textContent = new Date().getFullYear();

  var topbar = document.querySelector(".topbar");
  window.addEventListener("scroll", function () {
    topbar.classList.toggle("is-scrolled", window.scrollY > 8);
  }, { passive: true });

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
  function normaliseUrl(raw) {
    var v = String(raw || "").trim();
    if (!v) return null;
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try {
      var u = new URL(v);
      if (!/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname)) return null;
      return u.href.replace(/\/$/, "");
    } catch (e) { return null; }
  }
  function formatBytes(n) { return n < 1024 * 1024 ? Math.round(n / 1024) + " KB" : (n / 1024 / 1024).toFixed(1) + " MB"; }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function val(id) { return (document.getElementById(id).value || "").trim(); }

  /* ---------- Logo ---------- */
  var logo = null; // { name, type, size, width, height, dataUrl }
  var logoInput = document.getElementById("logo");
  var drop = document.getElementById("drop");
  var logoWarn = document.getElementById("logoWarn");

  function readAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(file);
    });
  }
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Could not read image")); };
      img.src = src;
    });
  }
  // Scale big images down so the webhook payload stays small. PNG/WEBP keep transparency as PNG.
  function shrink(img, type) {
    var scale = Math.min(1, MAX_SEND_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");
    var outType = type === "image/jpeg" ? "image/jpeg" : "image/png";
    if (outType === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: c.toDataURL(outType, 0.9), type: outType, width: w, height: h };
  }

  function handleFile(file) {
    logo = null;
    logoWarn.textContent = "";
    if (!file) { renderLogo(); validate("logo", true); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      renderLogo(); setError("logo", "Please upload a PNG, JPG or WEBP image."); return;
    }
    if (file.size > MAX_FILE_BYTES) {
      renderLogo(); setError("logo", "That file is " + formatBytes(file.size) + ". Please upload an image under 10 MB."); return;
    }
    readAsDataUrl(file).then(function (dataUrl) {
      return loadImage(dataUrl).then(function (img) {
        var out = { name: file.name, type: file.type, size: file.size, width: img.naturalWidth, height: img.naturalHeight, dataUrl: dataUrl };
        if (file.size > MAX_SEND_BYTES || file.type === "image/webp") {
          var s = shrink(img, file.type);
          out.dataUrl = s.dataUrl; out.type = s.type; out.width = s.width; out.height = s.height;
          out.name = file.name.replace(/\.[^.]+$/, "") + (s.type === "image/png" ? ".png" : ".jpg");
        }
        logo = out;
        var warns = [];
        if (Math.abs(img.naturalWidth - img.naturalHeight) > Math.max(img.naturalWidth, img.naturalHeight) * 0.05) warns.push("Your logo isn't square, so its edges will be cropped in the circle. A square 640 × 640 image works best.");
        else if (Math.min(img.naturalWidth, img.naturalHeight) < 640) warns.push("Your logo is smaller than the recommended 640 × 640 pixels and may look blurry.");
        logoWarn.textContent = warns.join(" ");
        renderLogo(img.naturalWidth + " × " + img.naturalHeight + " px · " + formatBytes(file.size));
        validate("logo", true);
        updateProgress();
      });
    }).catch(function () {
      renderLogo(); setError("logo", "We couldn't read that image. Please try another file.");
    });
  }

  function renderLogo(info) {
    var empty = drop.querySelector(".drop__empty");
    var filled = drop.querySelector(".drop__filled");
    if (logo) {
      document.getElementById("logoPreview").src = logo.dataUrl;
      document.getElementById("logoName").textContent = logo.name;
      document.getElementById("logoInfo").textContent = info || "";
      empty.hidden = true; filled.hidden = false;
    } else {
      empty.hidden = false; filled.hidden = true;
      logoInput.value = "";
    }
    updateProgress();
  }

  logoInput.addEventListener("change", function () { handleFile(logoInput.files[0]); });
  ["dragenter", "dragover"].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("is-over"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("is-over"); });
  });
  drop.addEventListener("drop", function (e) {
    var f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) handleFile(f);
  });

  /* ---------- Validation ---------- */
  var rules = {
    companyName: function (v) { return v.length >= 2 || "Please enter your company name."; },
    contactName: function (v) { return /\S+\s+\S+/.test(v) || "Please enter both a name and surname."; },
    contactEmail: function (v) { return EMAIL_RE.test(v) || "Please enter a valid email address."; },
    website: function (v) { return !!normaliseUrl(v) || "Please enter your website address, e.g. www.yourbusiness.co.za."; },
    salesDisplayName: function (v) { return v.length >= 2 || "Please enter the display name for your Sales platform."; },
    salesNumber: function (v) { return !!normalisePhone(v) || "Please enter a valid SA number, e.g. 021 123 4567."; },
    supportDisplayName: function (v) { return v.length >= 2 || "Please enter the display name for your Support platform."; },
    supportNumber: function (v) {
      var n = normalisePhone(v);
      if (!n) return "Please enter a valid SA number, e.g. 021 765 4321.";
      return n !== normalisePhone(val("salesNumber")) || "Your Support number must be different from your Sales number.";
    },
    logo: function () { return !!logo || "Please upload your company logo."; }
  };
  var requiredIds = Object.keys(rules);

  function fieldOf(id) { return document.getElementById(id).closest(".field"); }
  function setError(id, msg) {
    var field = fieldOf(id);
    field.classList.toggle("is-invalid", !!msg);
    field.classList.toggle("is-valid", !msg);
    field.querySelector(".error").textContent = msg || "";
    document.getElementById(id).setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function validate(id, show) {
    var res = rules[id](id === "logo" ? "" : val(id));
    var ok = res === true;
    if (show) setError(id, ok ? "" : res);
    else if (ok && fieldOf(id).classList.contains("is-invalid")) setError(id, "");
    return ok;
  }

  /* ---------- Progress ---------- */
  var fill = document.getElementById("progressFill");
  var pct = document.getElementById("progressPct");
  function updateProgress() {
    var done = requiredIds.filter(function (id) { return rules[id](id === "logo" ? "" : val(id)) === true; }).length;
    var p = Math.round((done / requiredIds.length) * 100);
    fill.style.width = p + "%";
    pct.textContent = p;
  }

  /* ---------- Draft autosave (text answers only) ---------- */
  function saveDraft() {
    try {
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "companyUrl" && k !== "logo") data[k] = v; });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) { /* storage unavailable */ }
  }
  function loadDraft() {
    try {
      var data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data) return;
      Object.keys(data).forEach(function (k) {
        if (typeof data[k] !== "string") return;
        if (k === "whatsappUsage") {
          var r = form.querySelector('input[name="whatsappUsage"][value="' + data[k].replace(/"/g, "") + '"]');
          if (r) r.checked = true;
          return;
        }
        var el = form.elements[k];
        if (el && el.type !== "file") el.value = data[k];
      });
    } catch (e) { /* ignore */ }
  }

  /* ---------- Live validation ---------- */
  requiredIds.forEach(function (id) {
    if (id === "logo") return;
    var el = document.getElementById(id);
    el.addEventListener("blur", function () { if (val(id)) validate(id, true); });
    el.addEventListener("input", function () { validate(id, false); });
  });
  // Re-check the Support number when the Sales number changes (they must differ).
  document.getElementById("salesNumber").addEventListener("input", function () {
    if (val("supportNumber")) validate("supportNumber", true);
  });
  form.addEventListener("input", function (e) {
    if (e.target === logoInput) return;
    formMsg.textContent = ""; updateProgress(); saveDraft();
  });
  form.addEventListener("change", function (e) {
    if (e.target === logoInput) return;
    updateProgress(); saveDraft();
  });

  /* ---------- Submit ---------- */
  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle("is-loading", on);
    submitBtn.querySelector(".btn__text").textContent = on ? "Submitting…" : "Submit configuration";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    formMsg.textContent = "";

    var firstBad = null;
    requiredIds.forEach(function (id) {
      if (!validate(id, true) && !firstBad) firstBad = id === "logo" ? drop : document.getElementById(id);
    });
    if (firstBad) {
      formMsg.textContent = "Please fix the highlighted fields before submitting.";
      firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      (firstBad === drop ? logoInput : firstBad).focus({ preventScroll: true });
      return;
    }

    var usageEl = form.querySelector('input[name="whatsappUsage"]:checked');
    var usage = usageEl ? usageEl.value : "";
    var notes = val("whatsappNotes");
    var comma = logo.dataUrl.indexOf(",");

    var payload = {
      companyName: val("companyName"),
      contactName: val("contactName"),
      contactEmail: val("contactEmail").toLowerCase(),
      website: normaliseUrl(val("website")),
      salesDisplayName: val("salesDisplayName"),
      salesNumber: normalisePhone(val("salesNumber")),
      supportDisplayName: val("supportDisplayName"),
      supportNumber: normalisePhone(val("supportNumber")),
      whatsappUsage: usage,
      whatsappNotes: notes,
      whatsappAnswer: [usage, notes].filter(Boolean).join(" – "),
      logoFileName: logo.name,
      logoMimeType: logo.type,
      logoWidth: logo.width,
      logoHeight: logo.height,
      logoBase64: logo.dataUrl.slice(comma + 1),
      formName: "Clinch Platform Configuration",
      submittedAt: new Date().toISOString()
    };

    // Honeypot: bots fill the hidden field. Show success but send nothing.
    if (val("companyUrl")) { showSuccess(payload); return; }

    setLoading(true);
    fetch(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (!res.ok || body.ok === false || body.status === "error") throw new Error(body.error || body.message || "Request failed (" + res.status + ")");
          return body;
        });
      })
      .then(function () { showSuccess(payload); })
      .catch(function (err) {
        console.error("Clinch form: submission to " + config.endpoint + " failed:", err);
        formMsg.textContent = "Sorry, we couldn't submit your configuration. Please try again in a moment.";
      })
      .finally(function () { setLoading(false); });
  });

  function showSuccess(p) {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    document.getElementById("successName").textContent = p.contactName.split(/\s+/)[0];
    document.getElementById("successEmail").textContent = p.contactEmail;

    var rows = [
      ["Company", p.companyName],
      ["Main contact", p.contactName],
      ["Website", p.website],
      ["Sales platform", p.salesDisplayName + " · " + prettyPhone(p.salesNumber)],
      ["Support platform", p.supportDisplayName + " · " + prettyPhone(p.supportNumber)],
      ["On WhatsApp", p.whatsappAnswer || "Not specified"]
    ];
    var dl = document.createElement("dl");
    var logoRow = document.createElement("div");
    logoRow.className = "summary__logo";
    var img = document.createElement("img");
    img.src = logo.dataUrl; img.alt = "Your logo";
    logoRow.appendChild(img); dl.appendChild(logoRow);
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
  requiredIds.forEach(function (id) { if (id !== "logo" && val(id)) validate(id, true); });
  updateProgress();
})();
