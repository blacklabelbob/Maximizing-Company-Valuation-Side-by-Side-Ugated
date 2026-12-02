(function () {
  "use strict";
  var M = window.ValuationModel;
  var CFG = window.VALUATION_CONFIG || {};
  var KEY = "valuation-gap-unlocked";
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    industry: M.DEFAULT_INDUSTRY, revenue: 5e6, grossMargin: 30, earningsMargin: 10,
    basis: "ebitda", scenario: "base",
    a: { owner: 30, engine: 15 }, b: { owner: 5, engine: 65 }
  };
  var unlocked = !CFG.gated;
  if (CFG.gated) { try { unlocked = localStorage.getItem(KEY) === "1"; } catch (e) {} }

  function parseMoney(t) {
    var s = String(t).toLowerCase().replace(/[$,\s]/g, "");
    var m = s.match(/^([0-9]*\.?[0-9]+)(k|m|mm|b)?$/);
    if (!m) return null;
    var n = parseFloat(m[1]);
    return n * ({ k: 1e3, m: 1e6, mm: 1e6, b: 1e9 }[m[2]] || 1);
  }
  function trim(n, d) { var s = n.toFixed(d); return s.indexOf(".") === -1 ? s : s.replace(/\.?0+$/, ""); }
  function short(n) {
    if (n >= 1e9) return "$" + trim(n / 1e9, 2) + "B";
    if (n >= 1e6) return "$" + trim(n / 1e6, 2) + "M";
    if (n >= 1e3) return "$" + trim(n / 1e3, 0) + "K";
    return "$" + Math.round(n);
  }
  function full(n) { return "$" + Math.round(Math.abs(n)).toLocaleString("en-US"); }
  function pct(v) { v = parseFloat(v); return isFinite(v) ? Math.max(0, Math.min(100, v)) : 0; }

  function card(side) {
    var up = side.toUpperCase(), color = side === "a" ? "red" : "green";
    function shared(label, key, cls, sfx, aria) {
      return '<div class="row"><span data-label="' + key + '">' + label + '</span><span class="val">' +
        '<input class="' + cls + '" data-shared="' + key + '" inputmode="decimal" aria-label="' + aria + ', company ' + up + '">' + sfx + '</span></div>';
    }
    function driver(label, key, hint) {
      return '<div class="driver"><div class="row"><span>' + label + '</span><span class="val ' + color + '">' +
        '<input type="number" min="0" max="100" step="1" data-side="' + side + '" data-key="' + key + '" aria-label="' + label + ', company ' + up + '">%</span></div>' +
        '<input type="range" min="0" max="100" step="1" data-side="' + side + '" data-key="' + key + '" aria-label="' + label + ' slider, company ' + up + '">' +
        '<small>' + hint + '</small></div>';
    }
    return '<h2>COMPANY ' + up + '</h2>' +
      shared("Revenue", "revenue", "money", "", "Revenue") +
      shared("Gross Margin", "grossMargin", "", "%", "Gross margin percent") +
      shared("EBITDA", "earningsMargin", "", "%", "Earnings percent of revenue") +
      '<div class="rule"></div>' +
      driver("Owner Dependency", "owner", "Share of sales that need the owner") +
      driver("Revenue Engine Quality", "engine", "Predictable, owner-independent demand") +
      '<div class="rule"></div>' +
      '<div class="row"><span>Multiple</span><span class="val' + (side === "b" ? " lockable" : "") + '" id="mult' + up + '"></span></div>' +
      '<div class="row total"><span>Valuation</span><span class="val' + (side === "b" ? " lockable" : "") + '" id="val' + up + '"></span></div>';
  }

  function syncInputs(skip) {
    document.querySelectorAll("[data-shared]").forEach(function (el) {
      if (el === skip) return;
      var k = el.dataset.shared;
      el.value = k === "revenue" ? short(state.revenue) : trim(state[k], 1);
    });
    document.querySelectorAll("[data-side]").forEach(function (el) {
      if (el === skip) return;
      el.value = state[el.dataset.side][el.dataset.key];
    });
  }

  function render() {
    var r = M.compute(state);
    var word = state.basis === "sde" ? "SDE" : "EBITDA";
    document.querySelectorAll('[data-label="earningsMargin"]').forEach(function (el) { el.textContent = word; });
    $("multA").textContent = r.a.multiple.toFixed(1) + "x";
    $("valA").textContent = short(r.a.valuation);
    // While locked, the real Company B figures and the gap are never written to the page.
    $("multB").textContent = unlocked ? r.b.multiple.toFixed(1) + "x" : "8.8x";
    $("valB").textContent = unlocked ? short(r.b.valuation) : "$8.88M";
    $("gapAmount").textContent = unlocked ? (r.gap >= 0 ? "+" : "-") + full(r.gap) : "+$888,888";
    $("gapSpread").textContent = unlocked
      ? "Company B's multiple is " + Math.abs(r.spread).toFixed(1) + "x " + (r.spread >= 0 ? "higher" : "lower") + " on the same " + short(r.earnings) + " of " + word
      : "Multiple and valuation for Company B are locked";
    var ind = r.industry;
    $("baseline").textContent = ind[6] && state.basis === "ebitda" ? ind[6].note : "Like-kind sales: " + ind[2].toFixed(2) + "x SDE on average, usually " + ind[3].toFixed(2) + "x to " + ind[4].toFixed(2) + "x" + (ind[5] === "E" ? " (range estimated)" : "") + ".";
    $("note").textContent = "Range used: " + r.range.low.toFixed(1) + "x to " + r.range.high.toFixed(1) + "x " + word + " (" + r.range.label + "). Revenue, gross margin and " + word + " are held equal, so the whole gap comes from the multiple. Debt is not included. Estimates only.";
    ["basis", "scenario"].forEach(function (id) {
      $(id).querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === state[id] ? "true" : "false"); });
    });
    document.body.classList.toggle("locked", !unlocked);
    $("unlockRow").hidden = unlocked;
    return r;
  }

  function init() {
    $("cardA").innerHTML = card("a");
    $("cardB").innerHTML = card("b");
    var sel = $("industry"), groups = {};
    M.INDUSTRIES.forEach(function (row, i) {
      if (!groups[row[0]]) { groups[row[0]] = document.createElement("optgroup"); groups[row[0]].label = row[0]; sel.appendChild(groups[row[0]]); }
      var o = document.createElement("option"); o.value = i; o.textContent = row[1]; groups[row[0]].appendChild(o);
    });
    sel.value = state.industry;
    sel.addEventListener("change", function () { state.industry = parseInt(sel.value, 10); render(); });

    document.querySelectorAll("[data-shared]").forEach(function (el) {
      el.addEventListener("input", function () {
        var k = el.dataset.shared, v = k === "revenue" ? parseMoney(el.value) : parseFloat(el.value);
        if (v === null || !isFinite(v) || v < 0) return;
        state[k] = k === "revenue" ? v : Math.min(100, v);
        syncInputs(el); render();
      });
      el.addEventListener("blur", function () { syncInputs(); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter") el.blur(); });
    });
    document.querySelectorAll("[data-side]").forEach(function (el) {
      el.addEventListener("input", function () {
        if (el.value === "") return;
        state[el.dataset.side][el.dataset.key] = pct(el.value);
        syncInputs(el); render();
      });
      el.addEventListener("blur", function () { syncInputs(); });
    });
    ["basis", "scenario"].forEach(function (id) {
      $(id).querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () { state[id] = b.dataset.v; render(); });
      });
    });
    syncInputs(); render();
    if (CFG.gated) initGate();
  }

  // ---- Gate (only used when config.js sets gated: true) ----
  var JUNK_DOMAINS = ["test.com", "example.com", "fake.com", "temp.com", "noreply.com", "mailinator.com", "guerrillamail.com", "throwaway.com", "yopmail.com"];
  var JUNK_PHONES = ["1234567890", "0987654321", "1231231234"];
  function validate(f) {
    var e = {};
    if (f.name.length < 2) e.Name = "Please enter your full name.";
    if (!f.role) e.Role = "Please enter your role.";
    if (!f.company) e.Company = "Please enter your company name.";
    var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email) && JUNK_DOMAINS.indexOf(f.email.split("@")[1].toLowerCase()) === -1;
    if (!okEmail) e.Email = "Please enter a valid business email address.";
    var d = f.phone.replace(/\D/g, "");
    if (d.length !== 10 || d[0] === "0" || d[0] === "1" || /^(\d)\1{9}$/.test(d) || JUNK_PHONES.indexOf(d) !== -1) e.Phone = "Please enter a valid 10-digit US phone number.";
    return e;
  }
  function initGate() {
    var gate = $("gate");
    function open() { gate.hidden = false; $("gName").focus(); }
    function close() { gate.hidden = true; }
    $("unlockBtn").addEventListener("click", open);
    $("gateClose").addEventListener("click", close);
    gate.addEventListener("click", function (e) { if (e.target === gate) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !gate.hidden) close(); });
    $("gateForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = { name: $("gName").value.trim(), role: $("gRole").value.trim(), company: $("gCompany").value.trim(), email: $("gEmail").value.trim(), phone: $("gPhone").value.trim() };
      var errs = validate(f);
      ["Name", "Role", "Company", "Email", "Phone"].forEach(function (k) {
        $("e" + k).textContent = errs[k] || "";
        $("g" + k).classList.toggle("error", !!errs[k]);
      });
      if (Object.keys(errs).length) return;
      var btn = $("gateSubmit"); btn.disabled = true; btn.textContent = "Calculating your gap...";
      var r = M.compute(state);
      var payload = Object.assign({}, f, {
        source: "valuation-side-by-side", submittedAt: new Date().toISOString(), inputs: state,
        results: { basis: r.basis, earnings: r.earnings, multipleA: r.a.multiple, multipleB: r.b.multiple, valuationA: r.a.valuation, valuationB: r.b.valuation, gap: r.gap }
      });
      var send = CFG.leadEndpoint
        ? fetch(CFG.leadEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(function () {})
        : Promise.resolve();
      var wait = new Promise(function (res) { setTimeout(res, 900); });
      Promise.all([send, wait]).then(function () {
        unlocked = true;
        try { localStorage.setItem(KEY, "1"); } catch (e) {}
        close(); render();
        $("gapBox").scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  init();
})();
