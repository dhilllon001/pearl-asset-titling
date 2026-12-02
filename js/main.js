(function () {
  "use strict";

  var CONTACT_EMAIL = "info@pearlassettitling.com";
  var ANNUAL_RATE = 0.095;
  var RESIDUAL_BY_TERM = { 24: 0.45, 36: 0.35, 48: 0.25, 60: 0.15 };

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  /* Nav */
  var nav = $(".nav");
  var toggle = $(".nav__toggle");
  var onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 8); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var setMenu = function (open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  $$(".nav__links a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  var navLinks = $$('.nav__links a[href^="#"]:not(.btn)');
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* Reveal + count-up */
  var countUp = function (el) {
    var target = Number(el.dataset.count);
    var suffix = el.dataset.suffix || "";
    var start = performance.now();
    var tick = function (now) {
      var p = Math.min((now - start) / 1200, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        $$("[data-count]", entry.target).forEach(countUp);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Fleet carousel */
  var track = $(".fleet__track");
  var prev = $('.round-btn[data-dir="-1"]');
  var next = $('.round-btn[data-dir="1"]');
  var updateArrows = function () {
    var max = track.scrollWidth - track.clientWidth - 2;
    $(".fleet__controls").style.visibility = max > 0 ? "visible" : "hidden";
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max;
  };
  $$(".round-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = $(".unit", track);
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var step = card ? card.getBoundingClientRect().width + gap : track.clientWidth;
      track.scrollBy({ left: step * Number(btn.dataset.dir), behavior: "smooth" });
    });
  });
  track.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  updateArrows();

  /* FAQ */
  $$(".faq__item").forEach(function (item) {
    var q = $(".faq__q", item);
    q.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      item.classList.toggle("is-open", open);
      q.setAttribute("aria-expanded", String(open));
    });
  });

  /* Estimator */
  var state = { equipment: "Sleeper tractor", term: 48 };
  var valueInput = $("#est-value");
  var downInput = $("#est-down");
  var qtyInput = $("#est-qty");

  var paintRange = function (input) {
    var pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  };

  var calculate = function () {
    var value = Number(valueInput.value);
    var downPct = Number(downInput.value) / 100;
    var qty = Number(qtyInput.value);
    var n = state.term;
    var r = ANNUAL_RATE / 12;
    var down = value * downPct;
    var financed = value - down;
    var residual = value * RESIDUAL_BY_TERM[n];
    var monthly = ((financed - residual / Math.pow(1 + r, n)) * r) / (1 - Math.pow(1 + r, -n));
    monthly = Math.max(monthly, 0);

    $("#out-value").textContent = money.format(value);
    $("#out-down").textContent = Math.round(downPct * 100) + "%";
    $("#out-qty").textContent = qty;
    $("#res-monthly").textContent = money.format(monthly);
    $("#res-per").textContent = qty > 1 ? "per unit · " + state.term + " months" : state.term + " months";
    $("#res-down").textContent = money.format(down);
    $("#res-residual").textContent = money.format(residual);
    $("#res-fleet").textContent = money.format(monthly * qty);
    [valueInput, downInput, qtyInput].forEach(paintRange);

    state.summary = qty + " × " + state.equipment + ", " + n + "-month term, " + money.format(value) +
      " value, " + Math.round(downPct * 100) + "% down. Estimated " + money.format(monthly) + "/mo per unit.";
  };

  $$(".segmented").forEach(function (group) {
    group.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      $$("button", group).forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      if (group.dataset.name === "equipment") {
        state.equipment = btn.dataset.value;
        valueInput.value = btn.dataset.price;
      } else {
        state.term = Number(btn.dataset.value);
      }
      calculate();
    });
  });
  [valueInput, downInput, qtyInput].forEach(function (input) { input.addEventListener("input", calculate); });
  calculate();

  /* Prefill the quote form from CTAs */
  var form = $("#quote-form");
  var selectOption = function (select, text) {
    var match = $$("option", select).find(function (o) { return o.textContent.toLowerCase() === text.toLowerCase(); });
    if (match) select.value = match.value;
  };
  var equipmentMap = {
    "Sleeper tractor": "Class 8 tractor", "Day cab tractor": "Class 8 tractor",
    "53' dry van": "53' dry van", "Reefer trailer": "Reefer trailer", "Flatbed trailer": "Flatbed trailer"
  };
  $$("[data-equipment]").forEach(function (a) {
    a.addEventListener("click", function () { selectOption($("#f-equipment"), a.dataset.equipment); });
  });
  $$("[data-program]").forEach(function (a) {
    a.addEventListener("click", function () { selectOption($("#f-program"), a.dataset.program); });
  });
  $("#res-cta").addEventListener("click", function () {
    selectOption($("#f-equipment"), equipmentMap[state.equipment] || "Class 8 tractor");
    $("#f-units").value = qtyInput.value;
    var msg = $("#f-msg");
    if (!msg.value.trim()) msg.value = "Estimator: " + state.summary;
  });

  /* Quote form */
  var validators = {
    "f-name": function (v) { return v.trim().length > 1; },
    "f-email": function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
    "f-phone": function (v) { return v.replace(/\D/g, "").length >= 10; }
  };
  var validateField = function (id) {
    var input = document.getElementById(id);
    var ok = validators[id](input.value);
    input.closest(".input").classList.toggle("is-invalid", !ok);
    return ok;
  };
  Object.keys(validators).forEach(function (id) {
    var input = document.getElementById(id);
    input.addEventListener("blur", function () { if (input.value) validateField(id); });
    input.addEventListener("input", function () {
      if (input.closest(".input").classList.contains("is-invalid")) validateField(id);
    });
  });
  $("#f-phone").addEventListener("input", function (e) {
    var d = e.target.value.replace(/\D/g, "").slice(0, 11);
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    var out = d;
    if (d.length > 6) out = "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
    else if (d.length > 3) out = "(" + d.slice(0, 3) + ") " + d.slice(3);
    e.target.value = out;
  });

  var status = $("#form-status");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var valid = Object.keys(validators).map(validateField).every(Boolean);
    var consent = $("#f-consent").checked;
    if (!valid) { status.textContent = "Please fix the highlighted fields."; status.style.color = "#EF4444"; return; }
    if (!consent) { status.textContent = "Please agree to be contacted."; status.style.color = "#EF4444"; return; }
    status.textContent = "";

    var data = new FormData(form);
    var lines = [
      "Name: " + data.get("name"),
      "Company: " + (data.get("company") || "-"),
      "Email: " + data.get("email"),
      "Phone: " + data.get("phone"),
      "Equipment: " + data.get("equipment"),
      "Program: " + data.get("program"),
      "Units: " + (data.get("units") || "-"),
      "USDOT: " + (data.get("dot") || "-"),
      "",
      data.get("message") || ""
    ];
    var subject = "Quote request - " + data.get("equipment") + " - " + (data.get("company") || data.get("name"));
    window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
    form.classList.add("is-sent");
  });
  $("#form-reset").addEventListener("click", function () {
    form.reset();
    form.classList.remove("is-sent");
  });

  /* Office hours badge (Eastern Time) */
  try {
    var parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hour12: false }).formatToParts(new Date());
    var day = parts.find(function (p) { return p.type === "weekday"; }).value;
    var hour = Number(parts.find(function (p) { return p.type === "hour"; }).value) % 24;
    var weekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].indexOf(day) > -1;
    var open = (weekday && hour >= 8 && hour < 18) || (day === "Sat" && hour >= 9 && hour < 13);
    if (open) $("#open-now").hidden = false;
  } catch (err) { /* badge is optional */ }

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
